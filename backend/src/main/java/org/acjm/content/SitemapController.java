package org.acjm.content;

import org.acjm.common.ContentStatus;
import org.acjm.config.AcjmProperties;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.format.DateTimeFormatter;
import java.util.List;

/** Plan du site XML pour les moteurs de recherche (ENF-08). */
@RestController
public class SitemapController {

    private static final List<String> STATIC_PAGES = List.of("", "/a-propos", "/missions", "/projets", "/activites",
            "/actualites", "/galerie", "/partenaires", "/contact", "/adhesion");

    private final ArticleRepository articles;
    private final ProjectRepository projects;
    private final ActivityRepository activities;
    private final AcjmProperties props;

    public SitemapController(ArticleRepository articles, ProjectRepository projects, ActivityRepository activities, AcjmProperties props) {
        this.articles = articles;
        this.projects = projects;
        this.activities = activities;
        this.props = props;
    }

    @GetMapping(value = {"/sitemap.xml", "/api/v1/public/sitemap.xml"}, produces = MediaType.APPLICATION_XML_VALUE)
    @Transactional(readOnly = true)
    public String sitemap() {
        String base = props.publicSiteUrl() == null ? "" : props.publicSiteUrl().replaceAll("/+$", "");
        StringBuilder sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
                .append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        STATIC_PAGES.forEach(p -> url(sb, base + p, null));
        articles.findByStatus(ContentStatus.PUBLISHED).forEach(a -> url(sb, base + "/actualites/" + a.getSlug(), a));
        projects.findByStatus(ContentStatus.PUBLISHED).forEach(p -> url(sb, base + "/projets/" + p.getSlug(), p));
        activities.findByStatus(ContentStatus.PUBLISHED).forEach(a -> url(sb, base + "/activites/" + a.getSlug(), a));
        return sb.append("</urlset>\n").toString();
    }

    private static void url(StringBuilder sb, String loc, PublishableContent c) {
        sb.append("  <url><loc>").append(escape(loc)).append("</loc>");
        if (c != null && c.getUpdatedAt() != null) {
            sb.append("<lastmod>").append(c.getUpdatedAt().format(DateTimeFormatter.ISO_LOCAL_DATE)).append("</lastmod>");
        }
        sb.append("</url>\n");
    }

    private static String escape(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
