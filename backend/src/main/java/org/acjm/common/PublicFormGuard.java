package org.acjm.common;

import jakarta.servlet.http.HttpServletRequest;
import org.acjm.config.AcjmProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Protection anti-spam des formulaires publics : honeypot + limitation par adresse IP (§11). */
@Component
public class PublicFormGuard {

    private final RateLimiter limiter;
    private final ClientIp clientIp;

    public PublicFormGuard(AcjmProperties props, ClientIp clientIp) {
        this.clientIp = clientIp;
        this.limiter = new RateLimiter(props.security().publicFormMaxPerWindow(),
                Duration.ofMinutes(props.security().publicFormWindowMinutes()));
    }

    /** @return true si la requête est un robot (honeypot rempli) : on répond « succès » sans rien enregistrer. */
    public boolean check(String form, HttpServletRequest request, String honeypot) {
        String ip = clientIp.of(request);
        if (honeypot != null && !honeypot.isBlank()) return true;
        if (!limiter.tryAcquire(form + "|" + ip)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS",
                    "Trop de demandes envoyées. Veuillez réessayer plus tard.");
        }
        return false;
    }
}
