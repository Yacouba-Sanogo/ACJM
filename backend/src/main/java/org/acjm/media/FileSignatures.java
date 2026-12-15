package org.acjm.media;

import java.util.Arrays;
import java.util.Map;
import java.util.Optional;

/** Vérifie le type réel d'un fichier via sa signature binaire (pas seulement l'extension). */
final class FileSignatures {

    record Kind(String contentType, String extension, MediaType mediaType) {}

    private static final Map<String, Kind> KINDS = Map.of(
            "jpg", new Kind("image/jpeg", "jpg", MediaType.IMAGE),
            "png", new Kind("image/png", "png", MediaType.IMAGE),
            "gif", new Kind("image/gif", "gif", MediaType.IMAGE),
            "webp", new Kind("image/webp", "webp", MediaType.IMAGE),
            "mp4", new Kind("video/mp4", "mp4", MediaType.VIDEO),
            "pdf", new Kind("application/pdf", "pdf", MediaType.DOCUMENT));

    private FileSignatures() {}

    static Optional<Kind> detect(byte[] h) {
        if (h.length >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return Optional.of(KINDS.get("jpg"));
        if (h.length >= 8 && Arrays.equals(Arrays.copyOf(h, 8), new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})) return Optional.of(KINDS.get("png"));
        if (h.length >= 6 && h[0] == 'G' && h[1] == 'I' && h[2] == 'F' && h[3] == '8') return Optional.of(KINDS.get("gif"));
        if (h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F' && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') return Optional.of(KINDS.get("webp"));
        if (h.length >= 12 && h[4] == 'f' && h[5] == 't' && h[6] == 'y' && h[7] == 'p') return Optional.of(KINDS.get("mp4"));
        if (h.length >= 5 && h[0] == '%' && h[1] == 'P' && h[2] == 'D' && h[3] == 'F' && h[4] == '-') return Optional.of(KINDS.get("pdf"));
        return Optional.empty();
    }
}
