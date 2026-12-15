package org.acjm.media;

import jakarta.persistence.criteria.Predicate;
import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.acjm.common.PageResponse;
import org.acjm.common.Pages;
import org.acjm.config.AcjmProperties;
import org.acjm.security.CurrentUser;
import org.acjm.user.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class MediaService {

    private static final Set<String> VIDEO_HOSTS = Set.of("www.youtube.com", "youtube.com", "youtu.be", "m.youtube.com",
            "vimeo.com", "player.vimeo.com", "www.facebook.com", "facebook.com");

    private final MediaRepository repository;
    private final StorageService storage;
    private final UserRepository users;
    private final AuditService audit;
    private final AcjmProperties props;

    public MediaService(MediaRepository repository, StorageService storage, UserRepository users, AuditService audit, AcjmProperties props) {
        this.repository = repository;
        this.storage = storage;
        this.users = users;
        this.audit = audit;
        this.props = props;
    }

    public record MediaUpdate(String altText, String caption, Boolean inGallery) {}

    @Transactional(readOnly = true)
    public PageResponse<MediaDto> list(String q, MediaType type, Boolean gallery, int page, int size) {
        Specification<Media> spec = (root, query, cb) -> {
            var p = new ArrayList<Predicate>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(cb.coalesce(root.get("originalName"), "")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("caption"), "")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("altText"), "")), like)));
            }
            if (type != null) p.add(cb.equal(root.get("mediaType"), type));
            if (gallery != null) p.add(cb.equal(root.get("inGallery"), gallery));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), MediaDto::of);
    }

    @Transactional
    public MediaDto upload(MultipartFile file, String altText, String caption, boolean inGallery) {
        if (file == null || file.isEmpty()) throw ApiException.field("file", "Fichier manquant");
        try (InputStream raw = file.getInputStream(); BufferedInputStream in = new BufferedInputStream(raw)) {
            in.mark(16);
            byte[] header = in.readNBytes(16);
            in.reset();
            FileSignatures.Kind kind = FileSignatures.detect(header)
                    .orElseThrow(() -> ApiException.field("file", "Format non autorisé (JPEG, PNG, WebP, GIF, MP4 ou PDF)"));
            long max = kind.mediaType() == MediaType.VIDEO ? props.storage().maxVideoBytes() : props.storage().maxImageBytes();
            if (file.getSize() > max) {
                throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                        "Fichier trop volumineux (max " + (max / 1024 / 1024) + " Mo)");
            }
            if (kind.mediaType() == MediaType.IMAGE && (altText == null || altText.isBlank())) {
                throw ApiException.field("altText", "Le texte alternatif est obligatoire pour les images (accessibilité)");
            }
            String fileName = UUID.randomUUID() + "." + kind.extension();
            storage.store(fileName, in);

            Media m = new Media();
            m.setFileName(fileName);
            m.setOriginalName(cleanName(file.getOriginalFilename()));
            m.setContentType(kind.contentType());
            m.setSizeBytes(file.getSize());
            m.setMediaType(kind.mediaType());
            m.setAltText(trim(altText, 255));
            m.setCaption(trim(caption, 500));
            m.setInGallery(inGallery && kind.mediaType() != MediaType.DOCUMENT);
            CurrentUser.get().flatMap(u -> users.findById(u.id())).ifPresent(m::setUploadedBy);
            repository.save(m);
            audit.log("MEDIA_UPLOADED", "Media", m.getId(), "name=" + m.getOriginalName() + ", size=" + m.getSizeBytes());
            return MediaDto.of(m);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_FAILED", "Échec de l'enregistrement du fichier");
        }
    }

    @Transactional
    public MediaDto addExternalVideo(String url, String caption, String altText, boolean inGallery) {
        URI uri;
        try {
            uri = URI.create(url.trim());
        } catch (IllegalArgumentException e) {
            throw ApiException.field("url", "Lien invalide");
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || !VIDEO_HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT))) {
            throw ApiException.field("url", "Seuls les liens HTTPS YouTube, Vimeo ou Facebook sont acceptés");
        }
        Media m = new Media();
        m.setExternalUrl(uri.toString());
        m.setMediaType(MediaType.VIDEO);
        m.setCaption(trim(caption, 500));
        m.setAltText(trim(altText, 255));
        m.setInGallery(inGallery);
        CurrentUser.get().flatMap(u -> users.findById(u.id())).ifPresent(m::setUploadedBy);
        repository.save(m);
        audit.log("MEDIA_LINKED", "Media", m.getId(), "url=" + uri.getHost());
        return MediaDto.of(m);
    }

    @Transactional
    public MediaDto update(UUID id, MediaUpdate req) {
        Media m = find(id);
        if (req.altText() != null) m.setAltText(trim(req.altText(), 255));
        if (req.caption() != null) m.setCaption(trim(req.caption(), 500));
        if (req.inGallery() != null) m.setInGallery(req.inGallery() && m.getMediaType() != MediaType.DOCUMENT);
        audit.log("MEDIA_UPDATED", "Media", id, null);
        return MediaDto.of(m);
    }

    @Transactional
    public void delete(UUID id) {
        Media m = find(id);
        repository.delete(m);
        repository.flush();
        if (m.getFileName() != null) storage.delete(m.getFileName());
        audit.log("MEDIA_DELETED", "Media", id, "name=" + m.getOriginalName());
    }

    public Media find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Média"));
    }

    private static String cleanName(String name) {
        if (name == null) return null;
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1);
        return trim(base.replaceAll("[\\p{Cntrl}]", ""), 255);
    }

    private static String trim(String s, int max) {
        if (s == null) return null;
        String t = s.trim();
        if (t.isEmpty()) return null;
        return t.length() > max ? t.substring(0, max) : t;
    }
}
