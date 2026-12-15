package org.acjm.content;

import org.acjm.common.ContentStatus;
import org.acjm.common.Slugs;
import org.acjm.config.AcjmProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;

/**
 * Contenus de démonstration (ACJM_DEMO_DATA=true) reprenant les thématiques de la maquette du cahier des charges.
 * Destinés à la recette uniquement : à désactiver en production et à remplacer par les contenus validés par l'ACJM.
 */
@Component
@Order(2)
public class DemoDataLoader implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);

    private final AcjmProperties props;
    private final ProjectRepository projects;
    private final ArticleRepository articles;
    private final ActivityRepository activities;
    private final CategoryRepository categories;

    public DemoDataLoader(AcjmProperties props, ProjectRepository projects, ArticleRepository articles,
                          ActivityRepository activities, CategoryRepository categories) {
        this.props = props;
        this.projects = projects;
        this.articles = articles;
        this.activities = activities;
        this.categories = categories;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (props.bootstrap() == null || !props.bootstrap().demoData() || projects.count() > 0 || articles.count() > 0) return;
        log.info("Chargement des contenus de démonstration (ACJM_DEMO_DATA=true)");

        Project env = project("Sensibilisation environnementale", "Plantation d'arbres et protection de l'environnement avec les jeunes des quartiers.",
                "<p>Le projet mobilise les jeunes autour d'actions de reboisement, de salubrité et de sensibilisation à la préservation de l'environnement.</p>",
                "<ul><li>Sensibiliser les jeunes aux enjeux environnementaux</li><li>Organiser des journées de reboisement</li><li>Encourager des comportements éco-citoyens durables</li></ul>",
                "Bamako", LocalDate.of(2025, 7, 1), ProjectPhase.ONGOING, true);
        Project training = project("Formation des jeunes", "Renforcement des capacités et insertion socio-professionnelle.",
                "<p>Des sessions de formation pratiques pour doter les jeunes de compétences utiles à leur insertion professionnelle : leadership, entrepreneuriat, outils numériques.</p>",
                "<ul><li>Renforcer les compétences de vie et professionnelles</li><li>Accompagner les projets d'entrepreneuriat</li><li>Favoriser l'accès à l'emploi</li></ul>",
                "Bamako", LocalDate.of(2025, 3, 15), ProjectPhase.ONGOING, true);
        Project women = project("Autonomisation des jeunes femmes", "Activités génératrices de revenus et empowerment.",
                "<p>Accompagnement des jeunes femmes dans la mise en place d'activités génératrices de revenus et renforcement de leur leadership.</p>",
                "<ul><li>Former aux activités génératrices de revenus</li><li>Promouvoir l'égalité femmes-hommes</li><li>Renforcer le leadership féminin</li></ul>",
                "Mali", LocalDate.of(2024, 10, 1), ProjectPhase.ONGOING, true);
        Project edu = project("Éducation et accompagnement", "Soutien scolaire et accompagnement des enfants.",
                "<p>Cours de soutien, fournitures et suivi éducatif pour favoriser la réussite scolaire des enfants.</p>",
                "<ul><li>Réduire le décrochage scolaire</li><li>Accompagner les familles</li><li>Valoriser la réussite des enfants</li></ul>",
                "Bamako", LocalDate.of(2024, 9, 1), ProjectPhase.ONGOING, true);

        Category vie = categories.findBySlug("vie-association").orElse(null);
        Category sensi = categories.findBySlug("sensibilisation").orElse(null);
        Category formation = categories.findBySlug("formation").orElse(null);

        article("Lancement du nouveau site officiel de l'ACJM",
                "L'association se dote d'une plateforme en ligne pour présenter ses actions et faciliter les adhésions.",
                "<p>L'ACJM est heureuse de présenter son nouveau site officiel. Vous y retrouverez nos missions, nos projets, nos activités et toutes les informations pour nous contacter ou devenir membre.</p><p>Ce site sera régulièrement mis à jour par notre équipe de communication.</p>",
                vie, 2);
        article("Retour sur la journée de reboisement",
                "Des jeunes volontaires mobilisés pour planter des arbres et sensibiliser leur quartier.",
                "<p>Dans le cadre du projet de sensibilisation environnementale, les volontaires de l'ACJM se sont mobilisés pour une journée de reboisement et d'échanges avec les habitants.</p>",
                sensi, 10);
        article("Atelier de formation au leadership des jeunes",
                "Un atelier pratique pour renforcer la confiance en soi et la prise d'initiative.",
                "<p>L'atelier a permis aux participants de travailler la prise de parole, la gestion de projet et le travail en équipe.</p>",
                formation, 20);

        activity("Causerie éducative sur la citoyenneté", "Échanges avec les jeunes sur le civisme et le vivre-ensemble.",
                LocalDate.now().plusDays(12), "10h00", "Bamako", null);
        activity("Journée de reboisement communautaire", "Plantation d'arbres avec les volontaires et les habitants.",
                LocalDate.now().plusDays(30), "08h00", "Bamako", env);
        activity("Session de formation entrepreneuriat", "Initiation à la création d'activités génératrices de revenus.",
                LocalDate.now().minusDays(20), "09h00", "Bamako", training);
    }

    private Project project(String title, String summary, String description, String objectives, String location,
                            LocalDate start, ProjectPhase phase, boolean featured) {
        Project p = new Project();
        p.setTitle(title);
        p.setSlug(Slugs.slugify(title));
        p.setSummary(summary);
        p.setDescription(description);
        p.setObjectives(objectives);
        p.setLocation(location);
        p.setStartDate(start);
        p.setPhase(phase);
        p.setFeatured(featured);
        p.changeStatus(ContentStatus.PUBLISHED);
        return projects.save(p);
    }

    private void article(String title, String summary, String body, Category category, int daysAgo) {
        Article a = new Article();
        a.setTitle(title);
        a.setSlug(Slugs.slugify(title));
        a.setSummary(summary);
        a.setBody(body);
        a.setCategory(category);
        a.setPublishedAt(OffsetDateTime.now().minusDays(daysAgo));
        a.changeStatus(ContentStatus.PUBLISHED);
        articles.save(a);
    }

    private void activity(String title, String summary, LocalDate date, String time, String location, Project project) {
        Activity a = new Activity();
        a.setTitle(title);
        a.setSlug(Slugs.slugify(title));
        a.setSummary(summary);
        a.setDescription("<p>" + summary + "</p>");
        a.setEventDate(date);
        a.setEventTime(time);
        a.setLocation(location);
        a.setProject(project);
        a.changeStatus(ContentStatus.PUBLISHED);
        activities.save(a);
    }
}
