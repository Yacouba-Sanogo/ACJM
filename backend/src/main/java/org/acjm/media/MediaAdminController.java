package org.acjm.media;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import org.acjm.common.PageResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/media")
@Tag(name = "Admin — Médias")
public class MediaAdminController {

    private final MediaService service;

    public MediaAdminController(MediaService service) {
        this.service = service;
    }

    public record ExternalVideoRequest(@NotBlank String url, String caption, String altText, boolean inGallery) {}

    @GetMapping
    public PageResponse<MediaDto> list(@RequestParam(required = false) String q,
                                       @RequestParam(required = false) MediaType type,
                                       @RequestParam(required = false) Boolean gallery,
                                       @RequestParam(defaultValue = "0") int page,
                                       @RequestParam(defaultValue = "24") int size) {
        return service.list(q, type, gallery, page, size);
    }

    @PostMapping(consumes = "multipart/form-data")
    @ResponseStatus(HttpStatus.CREATED)
    public MediaDto upload(@RequestPart("file") MultipartFile file,
                           @RequestParam(required = false) String altText,
                           @RequestParam(required = false) String caption,
                           @RequestParam(defaultValue = "false") boolean inGallery) {
        return service.upload(file, altText, caption, inGallery);
    }

    @PostMapping("/external")
    @ResponseStatus(HttpStatus.CREATED)
    public MediaDto external(@RequestBody @jakarta.validation.Valid ExternalVideoRequest req) {
        return service.addExternalVideo(req.url(), req.caption(), req.altText(), req.inGallery());
    }

    @PatchMapping("/{id}")
    public MediaDto update(@PathVariable UUID id, @RequestBody MediaService.MediaUpdate req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
