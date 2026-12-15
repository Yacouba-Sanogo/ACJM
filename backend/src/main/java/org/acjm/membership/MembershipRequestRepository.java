package org.acjm.membership;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Collection;
import java.util.UUID;

public interface MembershipRequestRepository extends JpaRepository<MembershipRequest, UUID>, JpaSpecificationExecutor<MembershipRequest> {
    boolean existsByEmailIgnoreCaseAndStatusIn(String email, Collection<MembershipStatus> statuses);
    long countByStatus(MembershipStatus status);
}
