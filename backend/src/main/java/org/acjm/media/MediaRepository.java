package org.acjm.media;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;
import java.util.UUID;

public interface MediaRepository extends JpaRepository<Media, UUID>, JpaSpecificationExecutor<Media> {
    Page<Media> findByInGalleryTrue(Pageable pageable);
    Page<Media> findByInGalleryTrueAndMediaType(MediaType type, Pageable pageable);
    Optional<Media> findByFileName(String fileName);
}
