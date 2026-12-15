package org.acjm.content;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.acjm.common.ContentStatus;
import org.acjm.common.PageResponse;
import org.acjm.content.ContentDtos.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Administration des contenus (EF-12, EF-13). Rédacteurs et administrateurs créent, modifient
 * et publient ; la suppression définitive est réservée aux administrateurs.
 */
@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin — Contenus")
public class ContentAdminController {

    private final ArticleService articles;
    private final ProjectService projects;
    private final ActivityService activities;
    private final ReferenceDataService reference;

    public ContentAdminController(ArticleService articles, ProjectService projects, ActivityService activities, ReferenceDataService reference) {
        this.articles = articles;
        this.projects = projects;
        this.activities = activities;
        this.reference = reference;
    }

    // ===================== Articles =====================
    @GetMapping("/articles")
    public PageResponse<ArticleAdminDto> listArticles(@RequestParam(required = false) String q,
                                                      @RequestParam(required = false) ContentStatus status,
                                                      @RequestParam(required = false) UUID categoryId,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size) {
        return articles.adminList(q, status, categoryId, from, to, page, size);
    }

    @GetMapping("/articles/{id}")
    public ArticleAdminDto getArticle(@PathVariable UUID id) { return articles.adminGet(id); }

    @PostMapping("/articles")
    @ResponseStatus(HttpStatus.CREATED)
    public ArticleAdminDto createArticle(@Valid @RequestBody ArticleRequest req) { return articles.create(req); }

    @PutMapping("/articles/{id}")
    public ArticleAdminDto updateArticle(@PathVariable UUID id, @Valid @RequestBody ArticleRequest req) { return articles.update(id, req); }

    @PatchMapping("/articles/{id}/publish")
    public ArticleAdminDto publishArticle(@PathVariable UUID id) { return articles.changeStatus(id, ContentStatus.PUBLISHED); }

    @PatchMapping("/articles/{id}/unpublish")
    public ArticleAdminDto unpublishArticle(@PathVariable UUID id) { return articles.changeStatus(id, ContentStatus.DRAFT); }

    @PatchMapping("/articles/{id}/archive")
    public ArticleAdminDto archiveArticle(@PathVariable UUID id) { return articles.changeStatus(id, ContentStatus.ARCHIVED); }

    @DeleteMapping("/articles/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteArticle(@PathVariable UUID id) {
        articles.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ===================== Projets =====================
    @GetMapping("/projects")
    public PageResponse<ProjectAdminDto> listProjects(@RequestParam(required = false) String q,
                                                      @RequestParam(required = false) ContentStatus status,
                                                      @RequestParam(required = false) ProjectPhase phase,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size) {
        return projects.adminList(q, status, phase, from, to, page, size);
    }

    @GetMapping("/projects/options")
    public List<ProjectRef> projectOptions() { return projects.options(); }

    @GetMapping("/projects/{id}")
    public ProjectAdminDto getProject(@PathVariable UUID id) { return projects.adminGet(id); }

    @PostMapping("/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectAdminDto createProject(@Valid @RequestBody ProjectRequest req) { return projects.create(req); }

    @PutMapping("/projects/{id}")
    public ProjectAdminDto updateProject(@PathVariable UUID id, @Valid @RequestBody ProjectRequest req) { return projects.update(id, req); }

    @PatchMapping("/projects/{id}/publish")
    public ProjectAdminDto publishProject(@PathVariable UUID id) { return projects.changeStatus(id, ContentStatus.PUBLISHED); }

    @PatchMapping("/projects/{id}/unpublish")
    public ProjectAdminDto unpublishProject(@PathVariable UUID id) { return projects.changeStatus(id, ContentStatus.DRAFT); }

    @PatchMapping("/projects/{id}/archive")
    public ProjectAdminDto archiveProject(@PathVariable UUID id) { return projects.changeStatus(id, ContentStatus.ARCHIVED); }

    @DeleteMapping("/projects/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteProject(@PathVariable UUID id) {
        projects.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ===================== Activités =====================
    @GetMapping("/activities")
    public PageResponse<ActivityAdminDto> listActivities(@RequestParam(required = false) String q,
                                                         @RequestParam(required = false) ContentStatus status,
                                                         @RequestParam(required = false) UUID projectId,
                                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "20") int size) {
        return activities.adminList(q, status, projectId, from, to, page, size);
    }

    @GetMapping("/activities/{id}")
    public ActivityAdminDto getActivity(@PathVariable UUID id) { return activities.adminGet(id); }

    @PostMapping("/activities")
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityAdminDto createActivity(@Valid @RequestBody ActivityRequest req) { return activities.create(req); }

    @PutMapping("/activities/{id}")
    public ActivityAdminDto updateActivity(@PathVariable UUID id, @Valid @RequestBody ActivityRequest req) { return activities.update(id, req); }

    @PatchMapping("/activities/{id}/publish")
    public ActivityAdminDto publishActivity(@PathVariable UUID id) { return activities.changeStatus(id, ContentStatus.PUBLISHED); }

    @PatchMapping("/activities/{id}/unpublish")
    public ActivityAdminDto unpublishActivity(@PathVariable UUID id) { return activities.changeStatus(id, ContentStatus.DRAFT); }

    @PatchMapping("/activities/{id}/archive")
    public ActivityAdminDto archiveActivity(@PathVariable UUID id) { return activities.changeStatus(id, ContentStatus.ARCHIVED); }

    @DeleteMapping("/activities/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteActivity(@PathVariable UUID id) {
        activities.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ===================== Missions =====================
    @GetMapping("/missions")
    public List<MissionDto> listMissions() { return reference.missions(false); }

    @PostMapping("/missions")
    @ResponseStatus(HttpStatus.CREATED)
    public MissionDto createMission(@Valid @RequestBody MissionRequest req) { return reference.saveMission(null, req); }

    @PutMapping("/missions/{id}")
    public MissionDto updateMission(@PathVariable UUID id, @Valid @RequestBody MissionRequest req) { return reference.saveMission(id, req); }

    @DeleteMapping("/missions/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteMission(@PathVariable UUID id) {
        reference.deleteMission(id);
        return ResponseEntity.noContent().build();
    }

    // ===================== Partenaires =====================
    @GetMapping("/partners")
    public List<PartnerDto> listPartners() { return reference.partners(false); }

    @PostMapping("/partners")
    @ResponseStatus(HttpStatus.CREATED)
    public PartnerDto createPartner(@Valid @RequestBody PartnerRequest req) { return reference.savePartner(null, req); }

    @PutMapping("/partners/{id}")
    public PartnerDto updatePartner(@PathVariable UUID id, @Valid @RequestBody PartnerRequest req) { return reference.savePartner(id, req); }

    @DeleteMapping("/partners/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deletePartner(@PathVariable UUID id) {
        reference.deletePartner(id);
        return ResponseEntity.noContent().build();
    }

    // ===================== Catégories =====================
    @GetMapping("/categories")
    public List<CategoryDto> listCategories() { return reference.categories(); }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryDto createCategory(@Valid @RequestBody CategoryRequest req) { return reference.saveCategory(null, req); }

    @PutMapping("/categories/{id}")
    public CategoryDto updateCategory(@PathVariable UUID id, @Valid @RequestBody CategoryRequest req) { return reference.saveCategory(id, req); }

    @DeleteMapping("/categories/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCategory(@PathVariable UUID id) {
        reference.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }
}
