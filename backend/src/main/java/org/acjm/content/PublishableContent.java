package org.acjm.content;

import jakarta.persistence.*;
import org.acjm.common.BaseEntity;
import org.acjm.common.ContentStatus;
import org.acjm.media.Media;
import org.acjm.user.User;

import java.time.OffsetDateTime;

/** Socle commun des contenus éditoriaux soumis au cycle brouillon → publié → archivé. */
@MappedSuperclass
public abstract class PublishableContent extends BaseEntity {

    @Column(nullable = false)
    private String title;
    @Column(nullable = false, unique = true)
    private String slug;
    private String summary;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ContentStatus status = ContentStatus.DRAFT;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id")
    private User author;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cover_media_id")
    private Media coverMedia;
    @Column(name = "published_at")
    private OffsetDateTime publishedAt;

    public void changeStatus(ContentStatus next) {
        if (next == ContentStatus.PUBLISHED && publishedAt == null) publishedAt = OffsetDateTime.now();
        this.status = next;
    }

    public boolean isPublished() { return status == ContentStatus.PUBLISHED; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public ContentStatus getStatus() { return status; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public Media getCoverMedia() { return coverMedia; }
    public void setCoverMedia(Media coverMedia) { this.coverMedia = coverMedia; }
    public OffsetDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(OffsetDateTime publishedAt) { this.publishedAt = publishedAt; }
}
