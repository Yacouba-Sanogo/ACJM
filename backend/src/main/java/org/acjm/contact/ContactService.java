package org.acjm.contact;

import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.*;
import org.acjm.audit.AuditService;
import org.acjm.common.*;
import org.acjm.security.CurrentUser;
import org.acjm.user.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Locale;
import java.util.UUID;

@Service
public class ContactService {

    private final ContactMessageRepository repository;
    private final UserRepository users;
    private final AuditService audit;

    public ContactService(ContactMessageRepository repository, UserRepository users, AuditService audit) {
        this.repository = repository;
        this.users = users;
        this.audit = audit;
    }

    public record ContactRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150, message = "150 caractères maximum") String name,
            @NotBlank(message = "L'e-mail est obligatoire") @Email(message = "Format d'e-mail incorrect") @Size(max = 190) String email,
            @Size(max = 40) @Pattern(regexp = "^$|^[0-9+()\\s.-]{6,40}$", message = "Numéro de téléphone invalide") String phone,
            @NotBlank(message = "Le sujet est obligatoire") @Size(max = 200, message = "200 caractères maximum") String subject,
            @NotBlank(message = "Le message est obligatoire") @Size(min = 10, max = 5000, message = "Le message doit contenir entre 10 et 5000 caractères") String message,
            /** Champ piège invisible pour les humains (honeypot). */ String website) {}

    public record ContactReceipt(String reference, String message) {}

    public record ContactMessageDto(UUID id, String reference, String name, String email, String phone, String subject,
                                    String message, MessageStatus status, String internalNote, String processedBy,
                                    OffsetDateTime processedAt, OffsetDateTime createdAt) {
        static ContactMessageDto of(ContactMessage m) {
            return new ContactMessageDto(m.getId(), m.getReference(), m.getName(), m.getEmail(), m.getPhone(), m.getSubject(),
                    m.getMessage(), m.getStatus(), m.getInternalNote(),
                    m.getProcessedBy() == null ? null : m.getProcessedBy().getFullName(), m.getProcessedAt(), m.getCreatedAt());
        }
    }

    public record StatusUpdate(@NotNull MessageStatus status, @Size(max = 5000) String internalNote) {}

    @Transactional
    public ContactReceipt submit(ContactRequest req) {
        ContactMessage m = new ContactMessage();
        m.setReference(References.generate("MSG"));
        m.setName(req.name().trim());
        m.setEmail(req.email().trim().toLowerCase(Locale.ROOT));
        m.setPhone(blankToNull(req.phone()));
        m.setSubject(req.subject().trim());
        m.setMessage(req.message().trim());
        repository.save(m);
        return new ContactReceipt(m.getReference(), "Votre message a bien été reçu. Nous vous répondrons dans les meilleurs délais.");
    }

    public static ContactReceipt fakeReceipt() {
        return new ContactReceipt(References.generate("MSG"), "Votre message a bien été reçu. Nous vous répondrons dans les meilleurs délais.");
    }

    @Transactional(readOnly = true)
    public PageResponse<ContactMessageDto> list(String q, MessageStatus status, int page, int size) {
        Specification<ContactMessage> spec = (root, query, cb) -> {
            var p = new ArrayList<Predicate>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("name")), like), cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("subject")), like), cb.like(cb.lower(root.get("reference")), like)));
            }
            if (status != null) p.add(cb.equal(root.get("status"), status));
            else p.add(cb.notEqual(root.get("status"), MessageStatus.ARCHIVED));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), ContactMessageDto::of);
    }

    @Transactional(readOnly = true)
    public ContactMessageDto get(UUID id) {
        return ContactMessageDto.of(find(id));
    }

    @Transactional
    public ContactMessageDto updateStatus(UUID id, StatusUpdate req) {
        ContactMessage m = find(id);
        MessageStatus previous = m.getStatus();
        m.setStatus(req.status());
        if (req.internalNote() != null) m.setInternalNote(blankToNull(req.internalNote()));
        if (req.status() == MessageStatus.PROCESSED || req.status() == MessageStatus.IN_PROGRESS) {
            CurrentUser.get().flatMap(u -> users.findById(u.id())).ifPresent(m::setProcessedBy);
            m.setProcessedAt(OffsetDateTime.now());
        }
        audit.log("CONTACT_STATUS", "ContactMessage", id, previous + " -> " + req.status());
        return ContactMessageDto.of(m);
    }

    @Transactional
    public void delete(UUID id) {
        ContactMessage m = find(id);
        repository.delete(m);
        audit.log("CONTACT_DELETED", "ContactMessage", id, "ref=" + m.getReference());
    }

    private ContactMessage find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Message"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
