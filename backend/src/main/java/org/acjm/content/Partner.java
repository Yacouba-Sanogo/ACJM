package org.acjm.content;

import jakarta.persistence.*;
import org.acjm.common.BaseEntity;
import org.acjm.media.Media;

@Entity
@Table(name = "partners")
public class Partner extends BaseEntity {
    @Column(nullable = false)
    private String name;
    private String description;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "logo_media_id")
    private Media logo;
    @Column(name = "website_url")
    private String websiteUrl;
    @Column(nullable = false)
    private boolean active = true;
    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Media getLogo() { return logo; }
    public void setLogo(Media logo) { this.logo = logo; }
    public String getWebsiteUrl() { return websiteUrl; }
    public void setWebsiteUrl(String websiteUrl) { this.websiteUrl = websiteUrl; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
}
