package org.acjm.media;

import jakarta.persistence.*;
import org.acjm.common.BaseEntity;
import org.acjm.user.User;

@Entity
@Table(name = "media")
public class Media extends BaseEntity {

    @Column(name = "file_name")
    private String fileName;
    @Column(name = "original_name")
    private String originalName;
    @Column(name = "content_type")
    private String contentType;
    @Column(name = "size_bytes")
    private Long sizeBytes;
    @Enumerated(EnumType.STRING)
    @Column(name = "media_type", nullable = false)
    private MediaType mediaType;
    @Column(name = "external_url")
    private String externalUrl;
    @Column(name = "alt_text")
    private String altText;
    private String caption;
    @Column(name = "in_gallery", nullable = false)
    private boolean inGallery;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by")
    private User uploadedBy;

    /** URL publique : fichier servi par l'API ou lien externe (ex. vidéo YouTube). */
    public String getUrl() {
        if (externalUrl != null && !externalUrl.isBlank()) return externalUrl;
        return fileName == null ? null : "/api/v1/public/media/files/" + fileName;
    }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getOriginalName() { return originalName; }
    public void setOriginalName(String originalName) { this.originalName = originalName; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public Long getSizeBytes() { return sizeBytes; }
    public void setSizeBytes(Long sizeBytes) { this.sizeBytes = sizeBytes; }
    public MediaType getMediaType() { return mediaType; }
    public void setMediaType(MediaType mediaType) { this.mediaType = mediaType; }
    public String getExternalUrl() { return externalUrl; }
    public void setExternalUrl(String externalUrl) { this.externalUrl = externalUrl; }
    public String getAltText() { return altText; }
    public void setAltText(String altText) { this.altText = altText; }
    public String getCaption() { return caption; }
    public void setCaption(String caption) { this.caption = caption; }
    public boolean isInGallery() { return inGallery; }
    public void setInGallery(boolean inGallery) { this.inGallery = inGallery; }
    public User getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(User uploadedBy) { this.uploadedBy = uploadedBy; }
}
