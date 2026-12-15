package org.acjm.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import java.util.List;

@ConfigurationProperties(prefix = "acjm")
public record AcjmProperties(
        Security security,
        Cors cors,
        Storage storage,
        Bootstrap bootstrap,
        String publicSiteUrl) {

    public record Security(String jwtSecret, long jwtExpirationMinutes, int loginMaxAttempts, int loginLockMinutes,
                           int publicFormMaxPerWindow, int publicFormWindowMinutes,
                           String clientIpHeader, int trustedProxyHops, String dataKey, boolean hsts) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Storage(String type, String directory, long maxImageBytes, long maxVideoBytes) {
        public boolean inDatabase() {
            return type == null || type.isBlank() || "database".equalsIgnoreCase(type.trim());
        }
    }

    public record Bootstrap(String adminEmail, String adminPassword, String adminName, boolean demoData) {}
}
