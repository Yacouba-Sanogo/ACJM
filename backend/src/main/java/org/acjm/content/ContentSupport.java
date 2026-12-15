package org.acjm.content;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.acjm.common.ApiException;
import org.acjm.common.ContentStatus;
import org.acjm.media.Media;
import org.acjm.media.MediaRepository;
import org.acjm.security.CurrentUser;
import org.acjm.user.User;
import org.acjm.user.UserRepository;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Component
public class ContentSupport {

    private final MediaRepository mediaRepository;
    private final UserRepository userRepository;

    public ContentSupport(MediaRepository mediaRepository, UserRepository userRepository) {
        this.mediaRepository = mediaRepository;
        this.userRepository = userRepository;
    }

    public Media media(UUID id) {
        if (id == null) return null;
        return mediaRepository.findById(id).orElseThrow(() -> ApiException.field("coverMediaId", "Média introuvable"));
    }

    public List<Media> mediaList(List<UUID> ids) {
        if (ids == null || ids.isEmpty()) return new ArrayList<>();
        List<Media> result = new ArrayList<>();
        for (UUID id : new LinkedHashSet<>(ids)) {
            result.add(mediaRepository.findById(id).orElseThrow(() -> ApiException.field("mediaIds", "Média introuvable")));
        }
        return result;
    }

    public Optional<User> currentUser() {
        return CurrentUser.get().flatMap(u -> userRepository.findById(u.id()));
    }

    public static String clean(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    /** Filtres communs back-office : recherche titre (EF-19), statut, intervalle de dates. */
    public static <T extends PublishableContent> Specification<T> adminFilter(String q, ContentStatus status,
                                                                              LocalDate from, LocalDate to, String dateField) {
        return (root, query, cb) -> {
            var p = new ArrayList<Predicate>();
            addSearch(p, root, cb, q);
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (from != null) p.add(cb.greaterThanOrEqualTo(root.get(dateField), toDateValue(from, dateField, false)));
            if (to != null) p.add(cb.lessThanOrEqualTo(root.get(dateField), toDateValue(to, dateField, true)));
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    public static <T extends PublishableContent> Specification<T> publicFilter(String q) {
        return (root, query, cb) -> {
            var p = new ArrayList<Predicate>();
            p.add(cb.equal(root.get("status"), ContentStatus.PUBLISHED));
            addSearch(p, root, cb, q);
            return cb.and(p.toArray(Predicate[]::new));
        };
    }

    private static <T> void addSearch(List<Predicate> p, Root<T> root, CriteriaBuilder cb, String q) {
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
            p.add(cb.or(cb.like(cb.lower(root.get("title")), like),
                    cb.like(cb.lower(cb.coalesce(root.get("summary"), "")), like)));
        }
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private static Comparable toDateValue(LocalDate d, String field, boolean endOfDay) {
        if ("eventDate".equals(field) || "startDate".equals(field)) return d;
        var zone = ZoneId.of("Africa/Bamako");
        return endOfDay ? d.plusDays(1).atStartOfDay(zone).toOffsetDateTime().minusNanos(1) : d.atStartOfDay(zone).toOffsetDateTime();
    }
}
