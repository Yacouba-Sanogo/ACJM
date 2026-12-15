package org.acjm.privacy;

import org.acjm.audit.AuditService;
import org.acjm.contact.ContactMessageRepository;
import org.acjm.contact.MessageStatus;
import org.acjm.membership.MembershipRequestRepository;
import org.acjm.membership.MembershipStatus;
import org.acjm.settings.SiteSettingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Minimisation des données personnelles : les messages de contact traités ou archivés et les demandes
 * d'adhésion refusées sont supprimés automatiquement après la durée de conservation réglée dans
 * le back-office (paramètre {@code privacy.retentionMonths}, 24 mois par défaut).
 */
@Service
public class RetentionService {

    private static final Logger log = LoggerFactory.getLogger(RetentionService.class);
    static final String SETTING = "privacy.retentionMonths";

    private final ContactMessageRepository messages;
    private final MembershipRequestRepository memberships;
    private final SiteSettingRepository settings;
    private final AuditService audit;

    public RetentionService(ContactMessageRepository messages, MembershipRequestRepository memberships,
                            SiteSettingRepository settings, AuditService audit) {
        this.messages = messages;
        this.memberships = memberships;
        this.settings = settings;
        this.audit = audit;
    }

    /** Chaque nuit à 3 h 15 (UTC). */
    @Scheduled(cron = "0 15 3 * * *", zone = "UTC")
    public void scheduledPurge() {
        try {
            purge();
        } catch (RuntimeException e) {
            log.error("Échec de la purge des données personnelles", e);
        }
    }

    @Transactional
    public int purge() {
        int months = retentionMonths();
        if (months <= 0) return 0;
        OffsetDateTime limit = OffsetDateTime.now().minusMonths(months);
        var oldMessages = messages.findByStatusInAndUpdatedAtBefore(List.of(MessageStatus.PROCESSED, MessageStatus.ARCHIVED), limit);
        var oldRequests = memberships.findByStatusInAndUpdatedAtBefore(List.of(MembershipStatus.REJECTED), limit);
        messages.deleteAll(oldMessages);
        memberships.deleteAll(oldRequests);
        int total = oldMessages.size() + oldRequests.size();
        if (total > 0) {
            audit.logAs(null, "système", "PERSONAL_DATA_PURGED",
                    "messages=" + oldMessages.size() + ", adhésions refusées=" + oldRequests.size() + ", conservation=" + months + " mois");
            log.info("Purge RGPD : {} message(s) et {} demande(s) supprimés", oldMessages.size(), oldRequests.size());
        }
        return total;
    }

    private int retentionMonths() {
        return settings.findById(SETTING).map(s -> {
            try {
                return Integer.parseInt(s.getValue().trim());
            } catch (RuntimeException e) {
                return 24;
            }
        }).orElse(24);
    }
}
