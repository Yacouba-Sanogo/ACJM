package org.acjm.common;

import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;
import org.owasp.html.Sanitizers;

/** Assainissement du contenu riche saisi dans le back-office (protection XSS, §11). */
public final class HtmlSanitizer {

    private static final PolicyFactory POLICY = Sanitizers.FORMATTING
            .and(Sanitizers.BLOCKS)
            .and(Sanitizers.LINKS)
            .and(Sanitizers.TABLES)
            .and(new HtmlPolicyBuilder()
                    .allowElements("hr", "br", "figure", "figcaption")
                    .allowAttributes("target").matching(true, "_blank").onElements("a")
                    .requireRelsOnLinks("noopener", "noreferrer")
                    .toFactory());

    private HtmlSanitizer() {}

    public static String sanitize(String html) {
        if (html == null || html.isBlank()) return html;
        return POLICY.sanitize(html);
    }
}
