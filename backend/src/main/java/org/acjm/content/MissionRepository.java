package org.acjm.content;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface MissionRepository extends JpaRepository<Mission, UUID> {
    List<Mission> findByActiveTrueOrderByDisplayOrderAsc();
    List<Mission> findAllByOrderByDisplayOrderAsc();
}
