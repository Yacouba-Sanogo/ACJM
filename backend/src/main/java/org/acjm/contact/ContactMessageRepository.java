package org.acjm.contact;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.UUID;

import java.time.OffsetDateTime;
import java.util.List;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, UUID>, JpaSpecificationExecutor<ContactMessage> {
    long countByStatus(MessageStatus status);
    List<ContactMessage> findByStatusInAndUpdatedAtBefore(java.util.Collection<MessageStatus> statuses, OffsetDateTime limit);
}
