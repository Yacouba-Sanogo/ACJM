package org.acjm.content;

import jakarta.persistence.*;
import org.acjm.common.BaseEntity;

@Entity
@Table(name = "missions")
public class Mission extends BaseEntity {
    @Column(nullable = false)
    private String title;
    private String summary;
    @Column(columnDefinition = "TEXT")
    private String description;
    private String icon;
    @Column(name = "display_order", nullable = false)
    private int displayOrder;
    @Column(nullable = false)
    private boolean active = true;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
