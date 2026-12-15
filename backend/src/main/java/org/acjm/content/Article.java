package org.acjm.content;

import jakarta.persistence.*;
import org.acjm.media.Media;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "articles")
public class Article extends PublishableContent {
    @Column(columnDefinition = "TEXT")
    private String body;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;
    @Column(name = "seo_title")
    private String seoTitle;
    @Column(name = "seo_description")
    private String seoDescription;
    @ManyToMany
    @JoinTable(name = "article_media", joinColumns = @JoinColumn(name = "content_id"), inverseJoinColumns = @JoinColumn(name = "media_id"))
    @OrderColumn(name = "display_order")
    private List<Media> media = new ArrayList<>();

    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public String getSeoTitle() { return seoTitle; }
    public void setSeoTitle(String seoTitle) { this.seoTitle = seoTitle; }
    public String getSeoDescription() { return seoDescription; }
    public void setSeoDescription(String seoDescription) { this.seoDescription = seoDescription; }
    public List<Media> getMedia() { return media; }
}
