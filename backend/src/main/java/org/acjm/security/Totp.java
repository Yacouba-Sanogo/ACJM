package org.acjm.security;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;

/**
 * Mots de passe à usage unique basés sur le temps (TOTP, RFC 6238 : HMAC-SHA1, 6 chiffres, pas de 30 s),
 * compatibles avec Google Authenticator, Microsoft Authenticator, FreeOTP, Aegis, 1Password…
 */
public final class Totp {

    private static final String BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final SecureRandom RANDOM = new SecureRandom();
    public static final int STEP_SECONDS = 30;
    /** Tolérance d'un pas avant/après pour absorber un léger décalage d'horloge du téléphone. */
    private static final int WINDOW = 1;

    private Totp() {}

    /** Nouveau secret aléatoire de 160 bits, encodé en Base32. */
    public static String newSecret() {
        byte[] bytes = new byte[20];
        RANDOM.nextBytes(bytes);
        return base32(bytes);
    }

    public static long currentStep(Clock clock) {
        return clock.millis() / 1000 / STEP_SECONDS;
    }

    /**
     * Vérifie un code. Retourne le pas de temps correspondant, ou -1 si le code est invalide
     * ou déjà utilisé (pas inférieur ou égal à {@code lastUsedStep} : protection contre le rejeu).
     */
    public static long verify(String base32Secret, String code, Long lastUsedStep, Clock clock) {
        if (code == null) return -1;
        String c = code.replaceAll("\\s", "");
        if (!c.matches("\\d{6}")) return -1;
        byte[] key = decodeBase32(base32Secret);
        long now = currentStep(clock);
        long found = -1;
        for (long step = now - WINDOW; step <= now + WINDOW; step++) {
            // comparaison à temps constant et sans sortie anticipée
            if (MessageDigest.isEqual(code(key, step).getBytes(), c.getBytes()) && found < 0) found = step;
        }
        if (found < 0 || (lastUsedStep != null && found <= lastUsedStep)) return -1;
        return found;
    }

    public static String code(byte[] key, long step) {
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] h = mac.doFinal(java.nio.ByteBuffer.allocate(8).putLong(step).array());
            int o = h[h.length - 1] & 0x0F;
            int bin = ((h[o] & 0x7F) << 24) | ((h[o + 1] & 0xFF) << 16) | ((h[o + 2] & 0xFF) << 8) | (h[o + 3] & 0xFF);
            return String.format("%06d", bin % 1_000_000);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    public static String otpauthUri(String issuer, String account, String secret) {
        String label = enc(issuer) + ":" + enc(account);
        return "otpauth://totp/" + label + "?secret=" + secret + "&issuer=" + enc(issuer)
                + "&algorithm=SHA1&digits=6&period=" + STEP_SECONDS;
    }

    private static String enc(String s) {
        return java.net.URLEncoder.encode(s, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
    }

    public static String base32(byte[] data) {
        StringBuilder sb = new StringBuilder();
        int buffer = 0, bits = 0;
        for (byte b : data) {
            buffer = (buffer << 8) | (b & 0xFF);
            bits += 8;
            while (bits >= 5) {
                sb.append(BASE32.charAt((buffer >> (bits - 5)) & 31));
                bits -= 5;
            }
        }
        if (bits > 0) sb.append(BASE32.charAt((buffer << (5 - bits)) & 31));
        return sb.toString();
    }

    public static byte[] decodeBase32(String s) {
        String in = s.replace("=", "").replace(" ", "").toUpperCase();
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        int buffer = 0, bits = 0;
        for (char ch : in.toCharArray()) {
            int v = BASE32.indexOf(ch);
            if (v < 0) throw new IllegalArgumentException("Secret Base32 invalide");
            buffer = (buffer << 5) | v;
            bits += 5;
            if (bits >= 8) {
                out.write((buffer >> (bits - 8)) & 0xFF);
                bits -= 8;
            }
        }
        return out.toByteArray();
    }
}
