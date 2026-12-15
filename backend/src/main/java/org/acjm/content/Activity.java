package org.acjm.content;

import jakarta.persistence.*;
import org.acjm.media.Media;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "activities")
public class Activity extends PublishableContent {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;
    @Column(columnDefinition = "TEXT")
    private String description;
    @Column(name = "event_date")
    private LocalDate eventDate;
    @Column(name = "event_time")
    private String eventTime;
    private String location;
    @ManyToMany
    @JoinTable(name = "activity_media", joinColumns = @JoinColumn(name = "content_id"), inverseJoinColumns = @JoinColumn(name = "media_id"))
    @OrderColumn(name = "display_order")
    private List<Media> media = new ArrayList<>();

    public Project getProject() { return project; }
    public void setProject(Project project) { this.project = project; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public String getEventTime() { return eventTime; }
    public void setEventTime(String eventTime) { this.eventTime = eventTime; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public List<Media> getMedia() { return media; }
}
