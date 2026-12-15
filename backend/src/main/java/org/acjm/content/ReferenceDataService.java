package org.acjm.content;

import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.acjm.common.HtmlSanitizer;
import org.acjm.common.Slugs;
import org.acjm.content.ContentDtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Missions, partenaires et catégories : données de référence gérées depuis le back-office. */
@Service
public class ReferenceDataService {

    private final MissionRepository missions;
    private final PartnerRepository partners;
    private final CategoryRepository categories;
    private final ContentSupport support;
    private final AuditService audit;

    public ReferenceDataService(MissionRepository missions, PartnerRepository partners, CategoryRepository categories,
                                ContentSupport support, AuditService audit) {
        this.missions = missions;
        this.partners = partners;
        this.categories = categories;
        this.support = support;
        this.audit = audit;
    }

    // ----- Missions -----
    @Transactional(readOnly = true)
    public List<MissionDto> missions(boolean activeOnly) {
        var list = activeOnly ? missions.findByActiveTrueOrderByDisplayOrderAsc() : missions.findAllByOrderByDisplayOrderAsc();
        return list.stream().map(MissionDto::of).toList();
    }

    @Transactional
    public MissionDto saveMission(UUID id, MissionRequest req) {
        Mission m = id == null ? new Mission() : missions.findById(id).orElseThrow(() -> ApiException.notFound("Mission"));
        m.setTitle(req.title().trim());
        m.setSummary(ContentSupport.clean(req.summary()));
        m.setDescription(HtmlSanitizer.sanitize(req.description()));
        m.setIcon(ContentSupport.clean(req.icon()));
        m.setDisplayOrder(req.displayOrder());
        m.setActive(req.active());
        missions.save(m);
        audit.log(id == null ? "MISSION_CREATED" : "MISSION_UPDATED", "Mission", m.getId(), null);
        return MissionDto.of(m);
    }

    @Transactional
    public void deleteMission(UUID id) {
        Mission m = missions.findById(id).orElseThrow(() -> ApiException.notFound("Mission"));
        missions.delete(m);
        audit.log("MISSION_DELETED", "Mission", id, "title=" + m.getTitle());
    }

    // ----- Partenaires -----
    @Transactional(readOnly = true)
    public List<PartnerDto> partners(boolean activeOnly) {
        var list = activeOnly ? partners.findByActiveTrueOrderByDisplayOrderAscNameAsc() : partners.findAllByOrderByDisplayOrderAscNameAsc();
        return list.stream().map(PartnerDto::of).toList();
    }

    @Transactional
    public PartnerDto savePartner(UUID id, PartnerRequest req) {
        Partner p = id == null ? new Partner() : partners.findById(id).orElseThrow(() -> ApiException.notFound("Partenaire"));
        p.setName(req.name().trim());
        p.setDescription(ContentSupport.clean(req.description()));
        p.setLogo(support.media(req.logoMediaId()));
        p.setWebsiteUrl(ContentSupport.clean(req.websiteUrl()));
        p.setActive(req.active());
        p.setDisplayOrder(req.displayOrder());
        partners.save(p);
        audit.log(id == null ? "PARTNER_CREATED" : "PARTNER_UPDATED", "Partner", p.getId(), null);
        return PartnerDto.of(p);
    }

    @Transactional
    public void deletePartner(UUID id) {
        Partner p = partners.findById(id).orElseThrow(() -> ApiException.notFound("Partenaire"));
        partners.delete(p);
        audit.log("PARTNER_DELETED", "Partner", id, "name=" + p.getName());
    }

    // ----- Catégories -----
    @Transactional(readOnly = true)
    public List<CategoryDto> categories() {
        return categories.findAll(Sort.by("name")).stream().map(CategoryDto::of).toList();
    }

    @Transactional
    public CategoryDto saveCategory(UUID id, CategoryRequest req) {
        Category c = id == null ? new Category() : categories.findById(id).orElseThrow(() -> ApiException.notFound("Catégorie"));
        c.setName(req.name().trim());
        c.setDescription(ContentSupport.clean(req.description()));
        if (id == null) {
            c.setSlug(Slugs.unique(req.slug(), req.name(), categories::existsBySlug));
        } else if (req.slug() != null && !req.slug().isBlank() && !req.slug().equals(c.getSlug())) {
            if (categories.existsBySlugAndIdNot(req.slug(), id)) throw ApiException.field("slug", "Ce slug est déjà utilisé");
            c.setSlug(req.slug());
        }
        categories.save(c);
        audit.log(id == null ? "CATEGORY_CREATED" : "CATEGORY_UPDATED", "Category", c.getId(), null);
        return CategoryDto.of(c);
    }

    @Transactional
    public void deleteCategory(UUID id) {
        Category c = categories.findById(id).orElseThrow(() -> ApiException.notFound("Catégorie"));
        categories.delete(c);
        audit.log("CATEGORY_DELETED", "Category", id, "name=" + c.getName());
    }
}
