package org.acjm.audit;

import org.acjm.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Journalisation des opérations sensibles (ENF-10) — jamais de mot de passe ni de jeton. */
@Service
public class AuditService {

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void log(String action, String entityType, Object entityId, String metadata) {
        var user = CurrentUser.get();
        repository.save(new AuditLog(
                user.map(u -> u.id()).orElse(null),
                user.map(u -> u.email()).orElse(null),
                action, entityType, entityId == null ? null : entityId.toString(),
                metadata == null ? null : truncate(metadata)));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logAs(UUID userId, String email, String action, String metadata) {
        repository.save(new AuditLog(userId, email, action, "User", userId == null ? null : userId.toString(), metadata));
    }

    private static String truncate(String s) {
        return s.length() > 2000 ? s.substring(0, 2000) : s;
    }
}
