package org.acjm.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

/** Génération d'URL lisibles (EF-20). */
public final class Slugs {
    private Slugs() {}

    public static String slugify(String input) {
        if (input == null) return "";
        String s = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("['’]", "-")
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (s.length() > 200) s = s.substring(0, 200).replaceAll("-+$", "");
        return s;
    }

    /** Retourne le slug demandé (ou dérivé du titre) en l'unicisant si nécessaire. */
    public static String unique(String requested, String title, Predicate<String> exists) {
        String base = slugify(requested == null || requested.isBlank() ? title : requested);
        if (base.isBlank()) base = "element";
        String candidate = base;
        int i = 2;
        while (exists.test(candidate)) {
            candidate = base + "-" + i++;
        }
        return candidate;
    }
}
