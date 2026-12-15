package org.acjm.common;

import org.acjm.config.AcjmProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Protection anti-spam des formulaires publics : honeypot + limitation par adresse IP (§11). */
@Component
public class PublicFormGuard {

    private final RateLimiter limiter;

    public PublicFormGuard(AcjmProperties props) {
        this.limiter = new RateLimiter(props.security().publicFormMaxPerWindow(),
                Duration.ofMinutes(props.security().publicFormWindowMinutes()));
    }

    /** @return true si la requête est un robot (honeypot rempli) : on répond « succès » sans rien enregistrer. */
    public boolean check(String form, String ip, String honeypot) {
        if (honeypot != null && !honeypot.isBlank()) return true;
        if (!limiter.tryAcquire(form + "|" + ip)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS",
                    "Trop de demandes envoyées. Veuillez réessayer plus tard.");
        }
        return false;
    }
}
