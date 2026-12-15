package org.acjm.settings;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.TreeMap;

/** Coordonnées officielles, réseaux sociaux et textes institutionnels modifiables sans développeur. */
@RestController
@Tag(name = "Paramètres du site")
public class SettingsController {

    private static final int MAX_VALUE = 4000;
    private final SiteSettingRepository repository;
    private final AuditService audit;

    public SettingsController(SiteSettingRepository repository, AuditService audit) {
        this.repository = repository;
        this.audit = audit;
    }

    @GetMapping("/api/v1/public/settings")
    @Transactional(readOnly = true)
    public Map<String, String> publicSettings() {
        Map<String, String> map = new TreeMap<>();
        repository.findByIsPublicTrue().forEach(s -> map.put(s.getKey(), s.getValue() == null ? "" : s.getValue()));
        return map;
    }

    @GetMapping("/api/v1/admin/settings")
    @Transactional(readOnly = true)
    public Map<String, String> all() {
        Map<String, String> map = new TreeMap<>();
        repository.findAll().forEach(s -> map.put(s.getKey(), s.getValue() == null ? "" : s.getValue()));
        return map;
    }

    /** Seules les clés existantes sont modifiables (pas de création arbitraire). */
    @PutMapping("/api/v1/admin/settings")
    @Transactional
    public Map<String, String> update(@RequestBody Map<String, String> values) {
        values.forEach((k, v) -> {
            SiteSetting s = repository.findById(k).orElseThrow(() -> ApiException.field(k, "Paramètre inconnu"));
            String value = v == null ? "" : v.trim();
            if (value.length() > MAX_VALUE) throw ApiException.field(k, "Valeur trop longue");
            s.setValue(value);
        });
        audit.log("SETTINGS_UPDATED", "SiteSetting", null, "keys=" + values.keySet());
        return all();
    }
}
