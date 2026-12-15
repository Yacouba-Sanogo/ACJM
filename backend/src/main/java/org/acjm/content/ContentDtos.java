package org.acjm.content;

import jakarta.validation.constraints.*;
import org.acjm.common.ContentStatus;
import org.acjm.media.Media;
import org.acjm.media.MediaDto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class ContentDtos {
    private ContentDtos() {}

    static final String SLUG_REGEX = "^$|^[a-z0-9]+(?:-[a-z0-9]+)*$";
    static final String SLUG_MSG = "Le slug ne peut contenir que des minuscules, chiffres et tirets";

    static List<MediaDto> adminMedia(List<Media> list) { return list.stream().filter(java.util.Objects::nonNull).map(MediaDto::of).toList(); }
    static List<MediaDto.Public> publicMedia(List<Media> list) { return list.stream().filter(java.util.Objects::nonNull).map(MediaDto.Public::of).toList(); }
    static String authorName(PublishableContent c) { return c.getAuthor() == null ? null : c.getAuthor().getFullName(); }

    // ---------- Catégories ----------
    public record CategoryDto(UUID id, String name, String slug, String description) {
        public static CategoryDto of(Category c) {
            return c == null ? null : new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription());
        }
    }

    public record CategoryRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 100) String name,
            @Size(max = 120) @Pattern(regexp = SLUG_REGEX, message = SLUG_MSG) String slug,
            @Size(max = 500) String description) {}

    // ---------- Articles ----------
    public record ArticleRequest(
            @NotBlank(message = "Le titre est obligatoire") @Size(max = 200) String title,
            @Size(max = 220) @Pattern(regexp = SLUG_REGEX, message = SLUG_MSG) String slug,
            @Size(max = 500, message = "Le résumé est limité à 500 caractères") String summary,
            String body,
            UUID categoryId,
            UUID coverMediaId,
            List<UUID> mediaIds,
            ContentStatus status,
            @Size(max = 200) String seoTitle,
            @Size(max = 300) String seoDescription) {}

    public record ArticleAdminDto(UUID id, String title, String slug, String summary, String body, ContentStatus status,
                                  CategoryDto category, MediaDto coverMedia, List<MediaDto> media,
                                  String seoTitle, String seoDescription, String authorName,
                                  OffsetDateTime publishedAt, OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        public static ArticleAdminDto of(Article a) {
            return new ArticleAdminDto(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), a.getBody(), a.getStatus(),
                    CategoryDto.of(a.getCategory()), MediaDto.of(a.getCoverMedia()), adminMedia(a.getMedia()),
                    a.getSeoTitle(), a.getSeoDescription(), ContentDtos.authorName(a), a.getPublishedAt(), a.getCreatedAt(), a.getUpdatedAt());
        }
    }

    public record ArticleCard(UUID id, String title, String slug, String summary, CategoryDto category,
                              MediaDto.Public coverMedia, OffsetDateTime publishedAt) {
        public static ArticleCard of(Article a) {
            return new ArticleCard(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), CategoryDto.of(a.getCategory()),
                    MediaDto.Public.of(a.getCoverMedia()), a.getPublishedAt());
        }
    }

    public record ArticleDetail(UUID id, String title, String slug, String summary, String body, CategoryDto category,
                                MediaDto.Public coverMedia, List<MediaDto.Public> media, String seoTitle,
                                String seoDescription, String authorName, OffsetDateTime publishedAt) {
        public static ArticleDetail of(Article a) {
            return new ArticleDetail(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), a.getBody(),
                    CategoryDto.of(a.getCategory()), MediaDto.Public.of(a.getCoverMedia()), publicMedia(a.getMedia()),
                    a.getSeoTitle(), a.getSeoDescription(), ContentDtos.authorName(a), a.getPublishedAt());
        }
    }

    // ---------- Projets ----------
    public record ProjectRequest(
            @NotBlank(message = "Le titre est obligatoire") @Size(max = 200) String title,
            @Size(max = 220) @Pattern(regexp = SLUG_REGEX, message = SLUG_MSG) String slug,
            @Size(max = 500, message = "Le résumé est limité à 500 caractères") String summary,
            String description,
            String objectives,
            String results,
            @Size(max = 200) String location,
            LocalDate startDate,
            LocalDate endDate,
            ProjectPhase phase,
            boolean featured,
            UUID coverMediaId,
            List<UUID> mediaIds,
            ContentStatus status,
            @Size(max = 200) String seoTitle,
            @Size(max = 300) String seoDescription) {}

    public record ProjectAdminDto(UUID id, String title, String slug, String summary, String description, String objectives,
                                  String results, String location, LocalDate startDate, LocalDate endDate, ProjectPhase phase,
                                  boolean featured, ContentStatus status, MediaDto coverMedia, List<MediaDto> media,
                                  String seoTitle, String seoDescription, String authorName,
                                  OffsetDateTime publishedAt, OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        public static ProjectAdminDto of(Project p) {
            return new ProjectAdminDto(p.getId(), p.getTitle(), p.getSlug(), p.getSummary(), p.getDescription(),
                    p.getObjectives(), p.getResults(), p.getLocation(), p.getStartDate(), p.getEndDate(), p.getPhase(),
                    p.isFeatured(), p.getStatus(), MediaDto.of(p.getCoverMedia()), adminMedia(p.getMedia()),
                    p.getSeoTitle(), p.getSeoDescription(), ContentDtos.authorName(p), p.getPublishedAt(), p.getCreatedAt(), p.getUpdatedAt());
        }
    }

    public record ProjectCard(UUID id, String title, String slug, String summary, String location, LocalDate startDate,
                              LocalDate endDate, ProjectPhase phase, boolean featured, MediaDto.Public coverMedia) {
        public static ProjectCard of(Project p) {
            return new ProjectCard(p.getId(), p.getTitle(), p.getSlug(), p.getSummary(), p.getLocation(), p.getStartDate(),
                    p.getEndDate(), p.getPhase(), p.isFeatured(), MediaDto.Public.of(p.getCoverMedia()));
        }
    }

    public record ProjectDetail(UUID id, String title, String slug, String summary, String description, String objectives,
                                String results, String location, LocalDate startDate, LocalDate endDate, ProjectPhase phase,
                                MediaDto.Public coverMedia, List<MediaDto.Public> media, String seoTitle,
                                String seoDescription, OffsetDateTime publishedAt, List<ActivityCard> activities) {
        public static ProjectDetail of(Project p, List<ActivityCard> activities) {
            return new ProjectDetail(p.getId(), p.getTitle(), p.getSlug(), p.getSummary(), p.getDescription(),
                    p.getObjectives(), p.getResults(), p.getLocation(), p.getStartDate(), p.getEndDate(), p.getPhase(),
                    MediaDto.Public.of(p.getCoverMedia()), publicMedia(p.getMedia()), p.getSeoTitle(), p.getSeoDescription(),
                    p.getPublishedAt(), activities);
        }
    }

    public record ProjectRef(UUID id, String title, String slug) {
        public static ProjectRef of(Project p) {
            return p == null ? null : new ProjectRef(p.getId(), p.getTitle(), p.getSlug());
        }
    }

    // ---------- Activités ----------
    public record ActivityRequest(
            @NotBlank(message = "Le titre est obligatoire") @Size(max = 200) String title,
            @Size(max = 220) @Pattern(regexp = SLUG_REGEX, message = SLUG_MSG) String slug,
            @Size(max = 500, message = "Le résumé est limité à 500 caractères") String summary,
            String description,
            @NotNull(message = "La date est obligatoire") LocalDate eventDate,
            @Size(max = 20) String eventTime,
            @Size(max = 200) String location,
            UUID projectId,
            UUID coverMediaId,
            List<UUID> mediaIds,
            ContentStatus status) {}

    public record ActivityAdminDto(UUID id, String title, String slug, String summary, String description, LocalDate eventDate,
                                   String eventTime, String location, ProjectRef project, ContentStatus status,
                                   MediaDto coverMedia, List<MediaDto> media, String authorName,
                                   OffsetDateTime publishedAt, OffsetDateTime createdAt, OffsetDateTime updatedAt) {
        public static ActivityAdminDto of(Activity a) {
            return new ActivityAdminDto(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), a.getDescription(),
                    a.getEventDate(), a.getEventTime(), a.getLocation(), ProjectRef.of(a.getProject()), a.getStatus(),
                    MediaDto.of(a.getCoverMedia()), adminMedia(a.getMedia()), ContentDtos.authorName(a), a.getPublishedAt(),
                    a.getCreatedAt(), a.getUpdatedAt());
        }
    }

    public record ActivityCard(UUID id, String title, String slug, String summary, LocalDate eventDate, String eventTime,
                               String location, ProjectRef project, MediaDto.Public coverMedia) {
        public static ActivityCard of(Activity a) {
            return new ActivityCard(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), a.getEventDate(), a.getEventTime(),
                    a.getLocation(), a.getProject() != null && a.getProject().isPublished() ? ProjectRef.of(a.getProject()) : null,
                    MediaDto.Public.of(a.getCoverMedia()));
        }
    }

    public record ActivityDetail(UUID id, String title, String slug, String summary, String description, LocalDate eventDate,
                                 String eventTime, String location, ProjectRef project, MediaDto.Public coverMedia,
                                 List<MediaDto.Public> media, OffsetDateTime publishedAt) {
        public static ActivityDetail of(Activity a) {
            return new ActivityDetail(a.getId(), a.getTitle(), a.getSlug(), a.getSummary(), a.getDescription(),
                    a.getEventDate(), a.getEventTime(), a.getLocation(),
                    a.getProject() != null && a.getProject().isPublished() ? ProjectRef.of(a.getProject()) : null,
                    MediaDto.Public.of(a.getCoverMedia()), publicMedia(a.getMedia()), a.getPublishedAt());
        }
    }

    // ---------- Missions ----------
    public record MissionRequest(
            @NotBlank(message = "Le titre est obligatoire") @Size(max = 150) String title,
            @Size(max = 300) String summary,
            String description,
            @Size(max = 40) String icon,
            int displayOrder,
            boolean active) {}

    public record MissionDto(UUID id, String title, String summary, String description, String icon, int displayOrder, boolean active) {
        public static MissionDto of(Mission m) {
            return new MissionDto(m.getId(), m.getTitle(), m.getSummary(), m.getDescription(), m.getIcon(), m.getDisplayOrder(), m.isActive());
        }
    }

    // ---------- Partenaires ----------
    public record PartnerRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150) String name,
            @Size(max = 1000) String description,
            UUID logoMediaId,
            @Size(max = 300) @Pattern(regexp = "^$|^https?://.+", message = "L'URL doit commencer par http:// ou https://") String websiteUrl,
            boolean active,
            int displayOrder) {}

    public record PartnerDto(UUID id, String name, String description, MediaDto.Public logo, String websiteUrl,
                             boolean active, int displayOrder) {
        public static PartnerDto of(Partner p) {
            return new PartnerDto(p.getId(), p.getName(), p.getDescription(), MediaDto.Public.of(p.getLogo()),
                    p.getWebsiteUrl(), p.isActive(), p.getDisplayOrder());
        }
    }
}
