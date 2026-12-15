package org.acjm;

import org.acjm.common.ClientIp;
import org.acjm.config.AcjmProperties;
import org.acjm.security.SecretCipher;
import org.acjm.security.Totp;
import org.acjm.user.PasswordPolicy;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SecurityUnitTests {

    private static AcjmProperties props(String header, int hops) {
        var security = new AcjmProperties.Security("test-secret-0123456789abcdef0123456789abcdef", 60, 3, 15, 5, 10,
                header, hops, null, true);
        return new AcjmProperties(security, null, null, null, null);
    }

    @Test
    void totpMatchesRfc6238Vector() {
        byte[] key = "12345678901234567890".getBytes(StandardCharsets.US_ASCII);
        // RFC 6238, annexe B : T = 59 s → 94287082 (8 chiffres), soit 287082 sur 6 chiffres
        assertThat(Totp.code(key, 59 / 30)).isEqualTo("287082");
        assertThat(Totp.code(key, 1111111109L / 30)).isEqualTo("081804");
    }

    @Test
    void totpRejectsReplayAndWrongCodes() {
        String secret = Totp.newSecret();
        Clock clock = Clock.fixed(Instant.parse("2026-06-01T10:00:00Z"), ZoneOffset.UTC);
        long step = Totp.currentStep(clock);
        String code = Totp.code(Totp.decodeBase32(secret), step);
        assertThat(Totp.verify(secret, code, null, clock)).isEqualTo(step);
        assertThat(Totp.verify(secret, code, step, clock)).isEqualTo(-1);       // rejeu
        assertThat(Totp.verify(secret, "12345", null, clock)).isEqualTo(-1);    // format
        String old = Totp.code(Totp.decodeBase32(secret), step - 5);
        assertThat(Totp.verify(secret, old, null, clock)).isEqualTo(-1);        // expiré
        assertThat(Totp.decodeBase32(Totp.base32(new byte[]{1, 2, 3, 4, 5}))).containsExactly(1, 2, 3, 4, 5);
    }

    @Test
    void secretCipherRoundTripsAndDetectsTampering() {
        SecretCipher cipher = new SecretCipher(props(null, 0));
        String enc = cipher.encrypt("JBSWY3DPEHPK3PXP");
        assertThat(enc).startsWith("v1:").doesNotContain("JBSWY3DPEHPK3PXP");
        assertThat(cipher.encrypt("JBSWY3DPEHPK3PXP")).isNotEqualTo(enc); // IV aléatoire
        assertThat(cipher.decrypt(enc)).isEqualTo("JBSWY3DPEHPK3PXP");
        char[] chars = enc.toCharArray();
        chars[10] = chars[10] == 'A' ? 'B' : 'A';
        assertThatThrownBy(() -> cipher.decrypt(new String(chars))).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void passwordPolicyRejectsWeakPasswords() {
        assertThat(PasswordPolicy.check("Court1!", null)).isPresent();
        assertThat(PasswordPolicy.check("toutenminuscule", null)).isPresent();
        assertThat(PasswordPolicy.check("Motdepasse2026!", null)).isPresent();
        assertThat(PasswordPolicy.check("Azertyuiop123!", null)).isPresent();
        assertThat(PasswordPolicy.check("Moussa.Traore-2026", "moussa.traore@acjm.ml")).isPresent();
        assertThat(PasswordPolicy.check("é".repeat(40) + "A1", null)).isPresent(); // > 72 octets
        assertThat(PasswordPolicy.check("Baobab-Vert-2026!", "admin@acjm.ml")).isEmpty();
    }

    @Test
    void clientIpIgnoresSpoofedForwardedFor() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.5");
        req.addHeader("X-Forwarded-For", "1.2.3.4, 203.0.113.7");
        assertThat(new ClientIp(props(null, 0)).of(req)).isEqualTo("10.0.0.5");
        // 1 proxy de confiance : on retient l'adresse qu'il a ajoutée (la plus à droite), pas celle du client
        assertThat(new ClientIp(props(null, 1)).of(req)).isEqualTo("203.0.113.7");
        req.addHeader("CF-Connecting-IP", "198.51.100.9");
        assertThat(new ClientIp(props("CF-Connecting-IP", 1)).of(req)).isEqualTo("198.51.100.9");
        MockHttpServletRequest bad = new MockHttpServletRequest();
        bad.setRemoteAddr("10.0.0.6");
        bad.addHeader("X-Forwarded-For", "<script>");
        assertThat(new ClientIp(props(null, 1)).of(bad)).isEqualTo("10.0.0.6");
    }
}
