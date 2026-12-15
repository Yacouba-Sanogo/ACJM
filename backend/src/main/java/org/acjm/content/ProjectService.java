package org.acjm.content;

import org.acjm.audit.AuditService;
import org.acjm.common.*;
import org.acjm.content.ContentDtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class ProjectService {

    private final ProjectRepository repository;
    private final ActivityRepository activities;
    private final ContentSupport support;
    private final AuditService audit;

    public ProjectService(ProjectRepository repository, ActivityRepository activities, ContentSupport support, AuditService audit) {
        this.repository = repository;
        this.activities = activities;
        this.support = support;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectAdminDto> adminList(String q, ContentStatus status, ProjectPhase phase, LocalDate from, LocalDate to, int page, int size) {
        Specification<Project> spec = ContentSupport.<Project>adminFilter(q, status, from, to, "createdAt").and(byPhase(phase));
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "updatedAt"))), ProjectAdminDto::of);
    }

    @Transactional(readOnly = true)
    public List<ProjectRef> options() {
        return repository.findAll(Sort.by("title")).stream().map(ProjectRef::of).toList();
    }

    @Transactional(readOnly = true)
    public ProjectAdminDto adminGet(UUID id) {
        return ProjectAdminDto.of(find(id));
    }

    @Transactional
    public ProjectAdminDto create(ProjectRequest req) {
        Project p = new Project();
        support.currentUser().ifPresent(p::setAuthor);
        apply(p, req);
        p.setSlug(Slugs.unique(req.slug(), req.title(), repository::existsBySlug));
        repository.save(p);
        audit.log("PROJECT_CREATED", "Project", p.getId(), "status=" + p.getStatus());
        return ProjectAdminDto.of(p);
    }

    @Transactional
    public ProjectAdminDto update(UUID id, ProjectRequest req) {
        Project p = find(id);
        apply(p, req);
        if (req.slug() != null && !req.slug().isBlank() && !req.slug().equals(p.getSlug())) {
            if (repository.existsBySlugAndIdNot(req.slug(), id)) throw ApiException.field("slug", "Ce slug est déjà utilisé");
            p.setSlug(req.slug());
        }
        audit.log("PROJECT_UPDATED", "Project", id, "status=" + p.getStatus());
        return ProjectAdminDto.of(p);
    }

    @Transactional
    public ProjectAdminDto changeStatus(UUID id, ContentStatus status) {
        Project p = find(id);
        p.changeStatus(status);
        audit.log("PROJECT_" + status, "Project", id, null);
        return ProjectAdminDto.of(p);
    }

    @Transactional
    public void delete(UUID id) {
        Project p = find(id);
        repository.delete(p);
        audit.log("PROJECT_DELETED", "Project", id, "title=" + p.getTitle());
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectCard> publicList(String q, ProjectPhase phase, Boolean featured, int page, int size) {
        Specification<Project> spec = ContentSupport.<Project>publicFilter(q).and(byPhase(phase)).and((root, query, cb) ->
                featured == null ? cb.conjunction() : cb.equal(root.get("featured"), featured));
        var sort = Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("publishedAt"));
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, sort)), ProjectCard::of);
    }

    @Transactional(readOnly = true)
    public ProjectDetail publicGet(String slug) {
        Project p = repository.findBySlugAndStatus(slug, ContentStatus.PUBLISHED).orElseThrow(() -> ApiException.notFound("Projet"));
        Specification<Activity> spec = (root, query, cb) -> cb.and(
                cb.equal(root.get("status"), ContentStatus.PUBLISHED), cb.equal(root.get("project").get("id"), p.getId()));
        var related = activities.findAll(spec, Sort.by(Sort.Direction.DESC, "eventDate")).stream().map(ActivityCard::of).toList();
        return ProjectDetail.of(p, related);
    }

    private void apply(Project p, ProjectRequest req) {
        if (req.startDate() != null && req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw ApiException.field("endDate", "La date de fin doit être postérieure à la date de début");
        }
        p.setTitle(req.title().trim());
        p.setSummary(ContentSupport.clean(req.summary()));
        p.setDescription(HtmlSanitizer.sanitize(req.description()));
        p.setObjectives(HtmlSanitizer.sanitize(req.objectives()));
        p.setResults(HtmlSanitizer.sanitize(req.results()));
        p.setLocation(ContentSupport.clean(req.location()));
        p.setStartDate(req.startDate());
        p.setEndDate(req.endDate());
        p.setPhase(req.phase() == null ? ProjectPhase.ONGOING : req.phase());
        p.setFeatured(req.featured());
        p.setCoverMedia(support.media(req.coverMediaId()));
        p.getMedia().clear();
        p.getMedia().addAll(support.mediaList(req.mediaIds()));
        p.setSeoTitle(ContentSupport.clean(req.seoTitle()));
        p.setSeoDescription(ContentSupport.clean(req.seoDescription()));
        p.changeStatus(req.status() == null ? ContentStatus.DRAFT : req.status());
    }

    private Specification<Project> byPhase(ProjectPhase phase) {
        return (root, query, cb) -> phase == null ? cb.conjunction() : cb.equal(root.get("phase"), phase);
    }

    private Project find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Projet"));
    }
}
