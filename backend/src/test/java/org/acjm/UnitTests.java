package org.acjm;

import org.acjm.common.HtmlSanitizer;
import org.acjm.common.RateLimiter;
import org.acjm.common.Slugs;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class UnitTests {

    @Test
    void slugifyRemovesAccentsAndPunctuation() {
        assertThat(Slugs.slugify("Éducation & accompagnement : l'été 2026 !")).isEqualTo("education-accompagnement-l-ete-2026");
    }

    @Test
    void uniqueSlugAppendsSuffix() {
        Set<String> existing = Set.of("projet", "projet-2");
        assertThat(Slugs.unique(null, "Projet", existing::contains)).isEqualTo("projet-3");
        assertThat(Slugs.unique("autre", "Projet", existing::contains)).isEqualTo("autre");
    }

    @Test
    void rateLimiterBlocksAfterLimit() {
        RateLimiter limiter = new RateLimiter(2, Duration.ofMinutes(1));
        assertThat(limiter.tryAcquire("k")).isTrue();
        assertThat(limiter.tryAcquire("k")).isTrue();
        assertThat(limiter.tryAcquire("k")).isFalse();
        assertThat(limiter.tryAcquire("other")).isTrue();
    }

    @Test
    void sanitizerStripsScripts() {
        String clean = HtmlSanitizer.sanitize("<p onclick=\"x()\">Bonjour<script>alert(1)</script> <a href=\"javascript:x\">lien</a></p>");
        assertThat(clean).doesNotContain("script").doesNotContain("onclick").doesNotContain("javascript");
        assertThat(clean).contains("<p>Bonjour");
    }
}
