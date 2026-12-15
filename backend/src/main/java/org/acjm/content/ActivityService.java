package org.acjm.content;

import org.acjm.audit.AuditService;
import org.acjm.common.*;
import org.acjm.content.ContentDtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

@Service
public class ActivityService {

    private final ActivityRepository repository;
    private final ProjectRepository projects;
    private final ContentSupport support;
    private final AuditService audit;

    public ActivityService(ActivityRepository repository, ProjectRepository projects, ContentSupport support, AuditService audit) {
        this.repository = repository;
        this.projects = projects;
        this.support = support;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivityAdminDto> adminList(String q, ContentStatus status, UUID projectId, LocalDate from, LocalDate to, int page, int size) {
        Specification<Activity> spec = ContentSupport.<Activity>adminFilter(q, status, from, to, "eventDate").and(byProject(projectId));
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size,
                Sort.by(Sort.Order.desc("eventDate"), Sort.Order.desc("updatedAt")))), ActivityAdminDto::of);
    }

    @Transactional(readOnly = true)
    public ActivityAdminDto adminGet(UUID id) {
        return ActivityAdminDto.of(find(id));
    }

    @Transactional
    public ActivityAdminDto create(ActivityRequest req) {
        Activity a = new Activity();
        support.currentUser().ifPresent(a::setAuthor);
        apply(a, req);
        a.setSlug(Slugs.unique(req.slug(), req.title(), repository::existsBySlug));
        repository.save(a);
        audit.log("ACTIVITY_CREATED", "Activity", a.getId(), "status=" + a.getStatus());
        return ActivityAdminDto.of(a);
    }

    @Transactional
    public ActivityAdminDto update(UUID id, ActivityRequest req) {
        Activity a = find(id);
        apply(a, req);
        if (req.slug() != null && !req.slug().isBlank() && !req.slug().equals(a.getSlug())) {
            if (repository.existsBySlugAndIdNot(req.slug(), id)) throw ApiException.field("slug", "Ce slug est déjà utilisé");
            a.setSlug(req.slug());
        }
        audit.log("ACTIVITY_UPDATED", "Activity", id, "status=" + a.getStatus());
        return ActivityAdminDto.of(a);
    }

    @Transactional
    public ActivityAdminDto changeStatus(UUID id, ContentStatus status) {
        Activity a = find(id);
        a.changeStatus(status);
        audit.log("ACTIVITY_" + status, "Activity", id, null);
        return ActivityAdminDto.of(a);
    }

    @Transactional
    public void delete(UUID id) {
        Activity a = find(id);
        repository.delete(a);
        audit.log("ACTIVITY_DELETED", "Activity", id, "title=" + a.getTitle());
    }

    /** when = upcoming | past | null (toutes). */
    @Transactional(readOnly = true)
    public PageResponse<ActivityCard> publicList(String q, String when, int page, int size) {
        LocalDate today = LocalDate.now(ZoneId.of("Africa/Bamako"));
        Specification<Activity> spec = ContentSupport.<Activity>publicFilter(q).and((root, query, cb) -> {
            if ("upcoming".equals(when)) return cb.greaterThanOrEqualTo(root.get("eventDate"), today);
            if ("past".equals(when)) return cb.lessThan(root.get("eventDate"), today);
            return cb.conjunction();
        });
        Sort sort = "upcoming".equals(when) ? Sort.by(Sort.Direction.ASC, "eventDate")
                : Sort.by(Sort.Order.desc("eventDate"), Sort.Order.desc("publishedAt"));
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, sort)), ActivityCard::of);
    }

    @Transactional(readOnly = true)
    public ActivityDetail publicGet(String slug) {
        return ActivityDetail.of(repository.findBySlugAndStatus(slug, ContentStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Activité")));
    }

    private void apply(Activity a, ActivityRequest req) {
        a.setTitle(req.title().trim());
        a.setSummary(ContentSupport.clean(req.summary()));
        a.setDescription(HtmlSanitizer.sanitize(req.description()));
        a.setEventDate(req.eventDate());
        a.setEventTime(ContentSupport.clean(req.eventTime()));
        a.setLocation(ContentSupport.clean(req.location()));
        a.setProject(req.projectId() == null ? null
                : projects.findById(req.projectId()).orElseThrow(() -> ApiException.field("projectId", "Projet introuvable")));
        a.setCoverMedia(support.media(req.coverMediaId()));
        a.getMedia().clear();
        a.getMedia().addAll(support.mediaList(req.mediaIds()));
        a.changeStatus(req.status() == null ? ContentStatus.DRAFT : req.status());
    }

    private Specification<Activity> byProject(UUID projectId) {
        return (root, query, cb) -> projectId == null ? cb.conjunction() : cb.equal(root.get("project").get("id"), projectId);
    }

    private Activity find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Activité"));
    }
}
