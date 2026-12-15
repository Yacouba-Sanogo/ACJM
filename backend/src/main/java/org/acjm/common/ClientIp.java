package org.acjm.common;

import jakarta.servlet.http.HttpServletRequest;
import org.acjm.config.AcjmProperties;
import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

/**
 * Détermine l'adresse IP réelle du client derrière le(s) proxy(s) d'hébergement.
 *
 * <p>Les en-têtes envoyés par le navigateur sont falsifiables : prendre la <em>première</em> valeur de
 * {@code X-Forwarded-For} permettrait à un attaquant de changer d'« adresse » à chaque requête et de
 * contourner la limitation des tentatives. On ne fait donc confiance qu'aux valeurs ajoutées par
 * l'infrastructure :
 * <ol>
 *   <li>un en-tête mono-valeur réécrit par le CDN ({@code acjm.security.client-ip-header},
 *       ex. {@code CF-Connecting-IP}) lorsqu'il est configuré ;</li>
 *   <li>sinon l'entrée de {@code X-Forwarded-For} située à {@code trusted-proxy-hops} positions
 *       en partant de la droite (chaque proxy de confiance ajoute l'adresse qu'il voit) ;</li>
 *   <li>sinon l'adresse de la connexion TCP.</li>
 * </ol>
 */
@Component
public class ClientIp {

    private static final Pattern IP = Pattern.compile("^[0-9a-fA-F:.]{2,45}$");

    private final String header;
    private final int hops;

    public ClientIp(AcjmProperties props) {
        var s = props.security();
        this.header = s.clientIpHeader() == null || s.clientIpHeader().isBlank() ? null : s.clientIpHeader().trim();
        this.hops = Math.max(0, s.trustedProxyHops());
    }

    public String of(HttpServletRequest request) {
        if (header != null) {
            String v = request.getHeader(header);
            if (v != null && IP.matcher(v.trim()).matches()) return v.trim();
        }
        if (hops > 0) {
            String xff = request.getHeader("X-Forwarded-For");
            if (xff != null && !xff.isBlank()) {
                String[] parts = xff.split(",");
                int index = parts.length - hops;
                String candidate = parts[Math.max(0, index)].trim();
                if (IP.matcher(candidate).matches()) return candidate;
            }
        }
        return request.getRemoteAddr();
    }
}
