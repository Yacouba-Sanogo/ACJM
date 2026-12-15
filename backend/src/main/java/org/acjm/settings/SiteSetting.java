package org.acjm.settings;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "site_settings")
public class SiteSetting {
    @Id
    @Column(name = "setting_key")
    private String key;
    @Column(name = "setting_value", columnDefinition = "TEXT")
    private String value;
    @Column(name = "is_public", nullable = false)
    private boolean isPublic = true;
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    protected SiteSetting() {}

    public SiteSetting(String key, String value, boolean isPublic) {
        this.key = key;
        this.value = value;
        this.isPublic = isPublic;
        this.updatedAt = OffsetDateTime.now();
    }

    public String getKey() { return key; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; this.updatedAt = OffsetDateTime.now(); }
    public boolean isPublic() { return isPublic; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
