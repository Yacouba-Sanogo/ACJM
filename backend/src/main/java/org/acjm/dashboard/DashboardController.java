package org.acjm.dashboard;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.acjm.common.ContentStatus;
import org.acjm.contact.ContactMessageRepository;
import org.acjm.contact.MessageStatus;
import org.acjm.content.ActivityRepository;
import org.acjm.content.ArticleRepository;
import org.acjm.content.PartnerRepository;
import org.acjm.content.ProjectRepository;
import org.acjm.media.MediaRepository;
import org.acjm.membership.MembershipRequestRepository;
import org.acjm.membership.MembershipStatus;
import org.acjm.security.CurrentUser;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Indicateurs du back-office (EF-18), calculés selon les permissions de l'utilisateur. */
@RestController
@RequestMapping("/api/v1/admin/dashboard")
@Tag(name = "Admin — Tableau de bord")
public class DashboardController {

    private final ArticleRepository articles;
    private final ProjectRepository projects;
    private final ActivityRepository activities;
    private final PartnerRepository partners;
    private final MediaRepository media;
    private final ContactMessageRepository messages;
    private final MembershipRequestRepository memberships;

    public DashboardController(ArticleRepository articles, ProjectRepository projects, ActivityRepository activities,
                               PartnerRepository partners, MediaRepository media, ContactMessageRepository messages,
                               MembershipRequestRepository memberships) {
        this.articles = articles;
        this.projects = projects;
        this.activities = activities;
        this.partners = partners;
        this.media = media;
        this.messages = messages;
        this.memberships = memberships;
    }

    public record Counter(long published, long draft, long archived) {}

    public record DashboardDto(Counter articles, Counter projects, Counter activities, long partners, long media,
                               long newMessages, long inProgressMessages, Long pendingMemberships,
                               Long complementMemberships, Long acceptedMemberships) {}

    @GetMapping
    @Transactional(readOnly = true)
    public DashboardDto get() {
        boolean admin = CurrentUser.hasRole("ADMIN");
        return new DashboardDto(
                new Counter(articles.countByStatus(ContentStatus.PUBLISHED), articles.countByStatus(ContentStatus.DRAFT), articles.countByStatus(ContentStatus.ARCHIVED)),
                new Counter(projects.countByStatus(ContentStatus.PUBLISHED), projects.countByStatus(ContentStatus.DRAFT), projects.countByStatus(ContentStatus.ARCHIVED)),
                new Counter(activities.countByStatus(ContentStatus.PUBLISHED), activities.countByStatus(ContentStatus.DRAFT), activities.countByStatus(ContentStatus.ARCHIVED)),
                partners.countByActiveTrue(),
                media.count(),
                messages.countByStatus(MessageStatus.NEW),
                messages.countByStatus(MessageStatus.IN_PROGRESS),
                admin ? memberships.countByStatus(MembershipStatus.PENDING) : null,
                admin ? memberships.countByStatus(MembershipStatus.COMPLEMENT_REQUIRED) : null,
                admin ? memberships.countByStatus(MembershipStatus.ACCEPTED) : null);
    }
}
