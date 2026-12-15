package org.acjm.content;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.acjm.common.PageResponse;
import org.acjm.content.ContentDtos.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Endpoints publics en lecture seule : seuls les contenus publiés sont exposés. */
@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Public — Contenus")
public class PublicContentController {

    private final ArticleService articles;
    private final ProjectService projects;
    private final ActivityService activities;
    private final ReferenceDataService reference;

    public PublicContentController(ArticleService articles, ProjectService projects, ActivityService activities, ReferenceDataService reference) {
        this.articles = articles;
        this.projects = projects;
        this.activities = activities;
        this.reference = reference;
    }

    public record HomeDto(List<MissionDto> missions, List<ProjectCard> projects, List<ArticleCard> articles,
                          List<ActivityCard> upcomingActivities, List<PartnerDto> partners) {}

    /** Agrège en un seul appel les blocs de la page d'accueil (EF-01). */
    @GetMapping("/home")
    public HomeDto home() {
        return new HomeDto(
                reference.missions(true),
                projects.publicList(null, null, null, 0, 4).content(),
                articles.publicList(null, null, 0, 3).content(),
                activities.publicList(null, "upcoming", 0, 3).content(),
                reference.partners(true));
    }

    @GetMapping("/articles")
    public PageResponse<ArticleCard> articles(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) String category,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "9") int size) {
        return articles.publicList(q, category, page, size);
    }

    @GetMapping("/articles/{slug}")
    public ArticleDetail article(@PathVariable String slug) { return articles.publicGet(slug); }

    @GetMapping("/projects")
    public PageResponse<ProjectCard> projects(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) ProjectPhase phase,
                                              @RequestParam(required = false) Boolean featured,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "9") int size) {
        return projects.publicList(q, phase, featured, page, size);
    }

    @GetMapping("/projects/{slug}")
    public ProjectDetail project(@PathVariable String slug) { return projects.publicGet(slug); }

    @GetMapping("/activities")
    public PageResponse<ActivityCard> activities(@RequestParam(required = false) String q,
                                                 @RequestParam(required = false) String when,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "9") int size) {
        return activities.publicList(q, when, page, size);
    }

    @GetMapping("/activities/{slug}")
    public ActivityDetail activity(@PathVariable String slug) { return activities.publicGet(slug); }

    @GetMapping("/missions")
    public List<MissionDto> missions() { return reference.missions(true); }

    @GetMapping("/partners")
    public List<PartnerDto> partners() { return reference.partners(true); }

    @GetMapping("/categories")
    public List<CategoryDto> categories() { return reference.categories(); }
}
