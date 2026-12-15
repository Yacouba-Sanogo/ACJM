package org.acjm.content;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PartnerRepository extends JpaRepository<Partner, UUID> {
    List<Partner> findByActiveTrueOrderByDisplayOrderAscNameAsc();
    List<Partner> findAllByOrderByDisplayOrderAscNameAsc();
    long countByActiveTrue();
}
