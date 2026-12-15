package org.acjm.content;

import jakarta.persistence.criteria.Predicate;
import org.acjm.audit.AuditService;
import org.acjm.common.*;
import org.acjm.content.ContentDtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
public class ArticleService {

    private final ArticleRepository repository;
    private final CategoryRepository categories;
    private final ContentSupport support;
    private final AuditService audit;

    public ArticleService(ArticleRepository repository, CategoryRepository categories, ContentSupport support, AuditService audit) {
        this.repository = repository;
        this.categories = categories;
        this.support = support;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<ArticleAdminDto> adminList(String q, ContentStatus status, UUID categoryId, LocalDate from, LocalDate to, int page, int size) {
        Specification<Article> spec = ContentSupport.<Article>adminFilter(q, status, from, to, "createdAt").and(byCategory(categoryId));
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "updatedAt"))), ArticleAdminDto::of);
    }

    @Transactional(readOnly = true)
    public ArticleAdminDto adminGet(UUID id) {
        return ArticleAdminDto.of(find(id));
    }

    @Transactional
    public ArticleAdminDto create(ArticleRequest req) {
        Article a = new Article();
        support.currentUser().ifPresent(a::setAuthor);
        apply(a, req);
        a.setSlug(Slugs.unique(req.slug(), req.title(), repository::existsBySlug));
        repository.save(a);
        audit.log("ARTICLE_CREATED", "Article", a.getId(), "status=" + a.getStatus());
        return ArticleAdminDto.of(a);
    }

    @Transactional
    public ArticleAdminDto update(UUID id, ArticleRequest req) {
        Article a = find(id);
        apply(a, req);
        if (req.slug() != null && !req.slug().isBlank() && !req.slug().equals(a.getSlug())) {
            if (repository.existsBySlugAndIdNot(req.slug(), id)) throw ApiException.field("slug", "Ce slug est déjà utilisé");
            a.setSlug(req.slug());
        }
        audit.log("ARTICLE_UPDATED", "Article", id, "status=" + a.getStatus());
        return ArticleAdminDto.of(a);
    }

    @Transactional
    public ArticleAdminDto changeStatus(UUID id, ContentStatus status) {
        Article a = find(id);
        a.changeStatus(status);
        audit.log("ARTICLE_" + status, "Article", id, null);
        return ArticleAdminDto.of(a);
    }

    @Transactional
    public void delete(UUID id) {
        Article a = find(id);
        repository.delete(a);
        audit.log("ARTICLE_DELETED", "Article", id, "title=" + a.getTitle());
    }

    @Transactional(readOnly = true)
    public PageResponse<ArticleCard> publicList(String q, String categorySlug, int page, int size) {
        Specification<Article> spec = ContentSupport.<Article>publicFilter(q).and((root, query, cb) -> {
            if (categorySlug == null || categorySlug.isBlank()) return cb.conjunction();
            return cb.equal(root.join("category").get("slug"), categorySlug);
        });
        return PageResponse.of(repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "publishedAt"))), ArticleCard::of);
    }

    @Transactional(readOnly = true)
    public ArticleDetail publicGet(String slug) {
        return ArticleDetail.of(repository.findBySlugAndStatus(slug, ContentStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Article")));
    }

    private void apply(Article a, ArticleRequest req) {
        a.setTitle(req.title().trim());
        a.setSummary(ContentSupport.clean(req.summary()));
        a.setBody(HtmlSanitizer.sanitize(req.body()));
        a.setCategory(req.categoryId() == null ? null
                : categories.findById(req.categoryId()).orElseThrow(() -> ApiException.field("categoryId", "Catégorie introuvable")));
        a.setCoverMedia(support.media(req.coverMediaId()));
        a.getMedia().clear();
        a.getMedia().addAll(support.mediaList(req.mediaIds()));
        a.setSeoTitle(ContentSupport.clean(req.seoTitle()));
        a.setSeoDescription(ContentSupport.clean(req.seoDescription()));
        a.changeStatus(req.status() == null ? ContentStatus.DRAFT : req.status());
    }

    private Specification<Article> byCategory(UUID categoryId) {
        return (root, query, cb) -> categoryId == null ? cb.conjunction() : cb.equal(root.get("category").get("id"), categoryId);
    }

    private Article find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Article"));
    }
}
