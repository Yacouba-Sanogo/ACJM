package org.acjm.membership;

import jakarta.persistence.*;
import org.acjm.user.User;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Historique des décisions sur une demande d'adhésion (EF-16). */
@Entity
@Table(name = "membership_request_events")
public class MembershipRequestEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id")
    private MembershipRequest request;
    @Enumerated(EnumType.STRING)
    @Column(name = "from_status")
    private MembershipStatus fromStatus;
    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", nullable = false)
    private MembershipStatus toStatus;
    @Column(columnDefinition = "TEXT")
    private String note;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private User actor;
    @Column(name = "actor_name")
    private String actorName;
    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected MembershipRequestEvent() {}

    public MembershipRequestEvent(MembershipRequest request, MembershipStatus from, MembershipStatus to, String note, User actor) {
        this.request = request;
        this.fromStatus = from;
        this.toStatus = to;
        this.note = note;
        this.actor = actor;
        this.actorName = actor == null ? "Candidat" : actor.getFullName();
        this.createdAt = OffsetDateTime.now();
    }

    public UUID getId() { return id; }
    public MembershipStatus getFromStatus() { return fromStatus; }
    public MembershipStatus getToStatus() { return toStatus; }
    public String getNote() { return note; }
    public String getActorName() { return actorName; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
