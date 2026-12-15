package org.acjm.media;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.acjm.common.ApiException;
import org.acjm.common.PageResponse;
import org.acjm.common.Pages;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Sort;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import java.nio.charset.StandardCharsets;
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
        // Les documents (PDF) sont téléchargés plutôt qu'ouverts dans le domaine de l'API ; les images et
        // vidéos restent affichables mais dans un contexte « sandbox » sans exécution de script.
        String disposition = media.getMediaType() == MediaType.DOCUMENT
                ? ContentDisposition.attachment().filename(safeDownloadName(media), StandardCharsets.UTF_8).build().toString()
                : "inline";
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
                .header("Content-Type", media.getContentType())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox")
                .header("Cross-Origin-Resource-Policy", "cross-origin")
                .header("Content-Disposition", disposition)
                .body(resource);
    }

    private static String safeDownloadName(Media media) {
        String original = media.getOriginalName() == null ? "" : media.getOriginalName().replaceAll("[^\\p{L}\\p{N}._ -]", "_");
        return original.isBlank() ? fileNameOf(media) : original;
    }

    private static String fileNameOf(Media media) {
        return media.getFileName();
    }
}
