package org.acjm.membership;

import jakarta.persistence.criteria.Predicate;
import jakarta.validation.constraints.*;
import org.acjm.audit.AuditService;
import org.acjm.common.*;
import org.acjm.security.CurrentUser;
import org.acjm.user.User;
import org.acjm.user.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;

@Service
public class MembershipService {

    private static final Set<MembershipStatus> ACTIVE = EnumSet.of(MembershipStatus.PENDING, MembershipStatus.COMPLEMENT_REQUIRED);

    private final MembershipRequestRepository repository;
    private final UserRepository users;
    private final AuditService audit;

    public MembershipService(MembershipRequestRepository repository, UserRepository users, AuditService audit) {
        this.repository = repository;
        this.users = users;
        this.audit = audit;
    }

    public record MembershipForm(
            @NotBlank(message = "Le nom complet est obligatoire") @Size(max = 150) String fullName,
            @NotBlank(message = "L'e-mail est obligatoire") @Email(message = "Format d'e-mail incorrect") @Size(max = 190) String email,
            @NotBlank(message = "Le téléphone est obligatoire") @Pattern(regexp = "^[0-9+()\\s.-]{6,40}$", message = "Numéro de téléphone invalide") String phone,
            @NotBlank(message = "La localité est obligatoire") @Size(max = 150) String location,
            @Size(max = 150) String occupation,
            @NotBlank(message = "La motivation est obligatoire") @Size(min = 20, max = 3000, message = "La motivation doit contenir entre 20 et 3000 caractères") String motivation,
            @AssertTrue(message = "Vous devez accepter la notice de confidentialité") boolean consent,
            String website) {}

    public record Receipt(String reference, String message) {}

    public record EventDto(MembershipStatus fromStatus, MembershipStatus toStatus, String note, String actorName, OffsetDateTime createdAt) {}

    public record MembershipDto(UUID id, String reference, String fullName, String email, String phone, String location,
                                String occupation, String motivation, MembershipStatus status, String internalNote,
                                String reviewedBy, OffsetDateTime reviewedAt, OffsetDateTime submittedAt,
                                OffsetDateTime consentAt, List<EventDto> history) {
        static MembershipDto of(MembershipRequest r, boolean withHistory) {
            return new MembershipDto(r.getId(), r.getReference(), r.getFullName(), r.getEmail(), r.getPhone(), r.getLocation(),
                    r.getOccupation(), r.getMotivation(), r.getStatus(), r.getInternalNote(),
                    r.getReviewedBy() == null ? null : r.getReviewedBy().getFullName(), r.getReviewedAt(), r.getSubmittedAt(),
                    r.getConsentAt(),
                    withHistory ? r.getEvents().stream().map(e -> new EventDto(e.getFromStatus(), e.getToStatus(), e.getNote(),
                            e.getActorName(), e.getCreatedAt())).toList() : List.of());
        }
    }

    public record Decision(@NotNull(message = "La décision est obligatoire") MembershipStatus status,
                           @Size(max = 5000) String internalNote) {}

    @Transactional
    public Receipt submit(MembershipForm form) {
        String email = form.email().trim().toLowerCase(Locale.ROOT);
        if (repository.existsByEmailIgnoreCaseAndStatusIn(email, ACTIVE)) {
            throw ApiException.conflict("DUPLICATE_REQUEST",
                    "Une demande d'adhésion est déjà en cours pour cet e-mail. Pour toute question, contactez l'association via la page Contact.");
        }
        MembershipRequest r = new MembershipRequest();
        r.setReference(References.generate("ADH"));
        r.setFullName(form.fullName().trim());
        r.setEmail(email);
        r.setPhone(form.phone().trim());
        r.setLocation(form.location().trim());
        r.setOccupation(form.occupation() == null || form.occupation().isBlank() ? null : form.occupation().trim());
        r.setMotivation(form.motivation().trim());
        OffsetDateTime now = OffsetDateTime.now();
        r.setConsentAt(now);
        r.setSubmittedAt(now);
        r.setStatus(MembershipStatus.PENDING);
        r.getEvents().add(new MembershipRequestEvent(r, null, MembershipStatus.PENDING, "Demande soumise en ligne", null));
        repository.save(r);
        return receipt(r.getReference());
    }

    public static Receipt receipt(String reference) {
        return new Receipt(reference, "Votre demande d'adhésion a bien été enregistrée. Elle sera examinée par le bureau de l'association.");
    }

    @Transactional(readOnly = true)
    public PageResponse<MembershipDto> list(String q, MembershipStatus status, int page, int size) {
        Specification<MembershipRequest> spec = (root, query, cb) -> {
            var p = new ArrayList<Predicate>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("fullName")), like), cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("reference")), like), cb.like(cb.lower(root.get("location")), like)));
            }
            if (status != null) p.add(cb.equal(root.get("status"), status));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "submittedAt"))),
                r -> MembershipDto.of(r, false));
    }

    @Transactional(readOnly = true)
    public MembershipDto get(UUID id) {
        return MembershipDto.of(find(id), true);
    }

    @Transactional
    public MembershipDto decide(UUID id, Decision d) {
        MembershipRequest r = find(id);
        if (d.status() == MembershipStatus.PENDING) {
            throw ApiException.field("status", "Décision invalide");
        }
        MembershipStatus previous = r.getStatus();
        User actor = CurrentUser.get().flatMap(u -> users.findById(u.id())).orElse(null);
        r.setStatus(d.status());
        if (d.internalNote() != null && !d.internalNote().isBlank()) r.setInternalNote(d.internalNote().trim());
        r.setReviewedBy(actor);
        r.setReviewedAt(OffsetDateTime.now());
        r.getEvents().add(new MembershipRequestEvent(r, previous, d.status(),
                d.internalNote() == null || d.internalNote().isBlank() ? null : d.internalNote().trim(), actor));
        audit.log("MEMBERSHIP_DECISION", "MembershipRequest", id, previous + " -> " + d.status());
        return MembershipDto.of(r, true);
    }

    @Transactional
    public void delete(UUID id) {
        MembershipRequest r = find(id);
        repository.delete(r);
        audit.log("MEMBERSHIP_DELETED", "MembershipRequest", id, "ref=" + r.getReference());
    }

    private MembershipRequest find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Demande d'adhésion"));
    }
}
