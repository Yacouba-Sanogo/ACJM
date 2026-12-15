package org.acjm.audit;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.criteria.Predicate;
import org.acjm.common.PageResponse;
import org.acjm.common.Pages;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/audit-logs")
@Tag(name = "Admin — Journal")
public class AuditController {

    private final AuditLogRepository repository;

    public AuditController(AuditLogRepository repository) {
        this.repository = repository;
    }

    public record AuditLogDto(UUID id, String userEmail, String action, String entityType, String entityId,
                              String metadata, OffsetDateTime createdAt) {}

    @GetMapping
    public PageResponse<AuditLogDto> list(@RequestParam(required = false) String q,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "30") int size) {
        Specification<AuditLog> spec = (root, query, cb) -> {
            var predicates = new ArrayList<Predicate>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.toLowerCase() + "%";
                predicates.add(cb.or(cb.like(cb.lower(root.get("action")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("userEmail"), "")), like),
                        cb.like(cb.lower(cb.coalesce(root.get("entityType"), "")), like)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        var result = repository.findAll(spec, Pages.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.of(result, a -> new AuditLogDto(a.getId(), a.getUserEmail(), a.getAction(),
                a.getEntityType(), a.getEntityId(), a.getMetadata(), a.getCreatedAt()));
    }
}
