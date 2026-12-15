package org.acjm.media;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.acjm.common.ApiException;
import org.acjm.common.PageResponse;
import org.acjm.common.Pages;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Sort;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Public — Galerie et médias")
public class MediaPublicController {

    private final MediaRepository repository;
    private final StorageService storage;

    public MediaPublicController(MediaRepository repository, StorageService storage) {
        this.repository = repository;
        this.storage = storage;
    }

    @GetMapping("/gallery")
    public PageResponse<MediaDto.Public> gallery(@RequestParam(required = false) MediaType type,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "24") int size) {
        var pageable = Pages.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = type == null ? repository.findByInGalleryTrue(pageable) : repository.findByInGalleryTrueAndMediaType(type, pageable);
        return PageResponse.of(result, MediaDto.Public::of);
    }

    @GetMapping("/media/files/{fileName:.+}")
    public ResponseEntity<Resource> file(@PathVariable String fileName) {
        var media = repository.findByFileName(fileName).orElseThrow(() -> ApiException.notFound("Fichier"));
        Resource resource = storage.load(fileName).orElseThrow(() -> ApiException.notFound("Fichier"));
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("Content-Type", media.getContentType())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Disposition", "inline")
                .body(resource);
    }
}
