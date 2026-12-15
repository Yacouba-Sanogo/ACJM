package org.acjm.membership;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Collection;
import java.util.UUID;

import java.time.OffsetDateTime;
import java.util.List;

public interface MembershipRequestRepository extends JpaRepository<MembershipRequest, UUID>, JpaSpecificationExecutor<MembershipRequest> {
    boolean existsByEmailIgnoreCaseAndStatusIn(String email, Collection<MembershipStatus> statuses);
    long countByStatus(MembershipStatus status);
    List<MembershipRequest> findByStatusInAndUpdatedAtBefore(java.util.Collection<MembershipStatus> statuses, OffsetDateTime limit);
}
