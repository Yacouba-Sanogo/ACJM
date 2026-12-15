package org.acjm.media;

import java.time.OffsetDateTime;
import java.util.UUID;

public record MediaDto(UUID id, String url, MediaType mediaType, String contentType, Long sizeBytes,
                       String originalName, String altText, String caption, boolean inGallery, OffsetDateTime createdAt) {
    public static MediaDto of(Media m) {
        if (m == null) return null;
        return new MediaDto(m.getId(), m.getUrl(), m.getMediaType(), m.getContentType(), m.getSizeBytes(),
                m.getOriginalName(), m.getAltText(), m.getCaption(), m.isInGallery(), m.getCreatedAt());
    }

    /** Vue publique : sans métadonnées internes. */
    public record Public(UUID id, String url, MediaType mediaType, String altText, String caption) {
        public static Public of(Media m) {
            if (m == null) return null;
            return new Public(m.getId(), m.getUrl(), m.getMediaType(), m.getAltText(), m.getCaption());
        }
    }
}
