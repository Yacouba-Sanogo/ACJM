package org.acjm.content;

import org.acjm.common.ContentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ActivityRepository extends JpaRepository<Activity, UUID>, JpaSpecificationExecutor<Activity> {
    Optional<Activity> findBySlug(String slug);
    Optional<Activity> findBySlugAndStatus(String slug, ContentStatus status);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, UUID id);
    long countByStatus(ContentStatus status);
    List<Activity> findByStatus(ContentStatus status);
}
