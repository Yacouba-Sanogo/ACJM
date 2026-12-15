package org.acjm.content;

import org.acjm.common.ContentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectRepository extends JpaRepository<Project, UUID>, JpaSpecificationExecutor<Project> {
    Optional<Project> findBySlug(String slug);
    Optional<Project> findBySlugAndStatus(String slug, ContentStatus status);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, UUID id);
    long countByStatus(ContentStatus status);
    List<Project> findByStatus(ContentStatus status);
}
