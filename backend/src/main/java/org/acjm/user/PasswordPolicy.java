package org.acjm.user;

import org.acjm.common.ApiException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Politique de mots de passe (recommandations ANSSI / NIST SP 800-63B) :
 * 12 caractères minimum, au moins 3 familles de caractères, pas de mot de passe courant,
 * pas de mot de passe contenant l'identifiant, 72 octets maximum (limite de BCrypt).
 */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 12;
    public static final int MAX_BYTES = 72;

    private static final Set<String> COMMON = Set.of(
            "password", "passw0rd", "motdepasse", "motdepass", "azerty", "azertyuiop", "qwerty", "qwertyuiop",
            "admin", "administrateur", "administrator", "root", "welcome", "bienvenue", "bonjour", "soleil",
            "letmein", "changeme", "secret", "iloveyou", "jetaime", "football", "abc", "abcdef", "abcdefgh",
            "acjm", "bamako", "mali", "malien", "jeunesse", "association", "test", "user", "utilisateur",
            "123456", "1234567890", "0123456789", "000000", "111111", "aaaaaa");

    private PasswordPolicy() {}

    /** @return le message d'erreur si le mot de passe est refusé. */
    public static Optional<String> check(String password, String email) {
        if (password == null || password.length() < MIN_LENGTH) {
            return Optional.of("Le mot de passe doit contenir au moins " + MIN_LENGTH + " caractères");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            return Optional.of("Le mot de passe est trop long (72 octets maximum)");
        }
        int classes = 0;
        if (password.chars().anyMatch(Character::isLowerCase)) classes++;
        if (password.chars().anyMatch(Character::isUpperCase)) classes++;
        if (password.chars().anyMatch(Character::isDigit)) classes++;
        if (password.chars().anyMatch(ch -> !Character.isLetterOrDigit(ch))) classes++;
        if (classes < 3) {
            return Optional.of("Utilisez au moins trois types de caractères : minuscules, majuscules, chiffres, symboles");
        }
        String lower = password.toLowerCase(Locale.ROOT);
        String core = lower.replaceAll("[^\\p{L}]", "");
        if (COMMON.contains(core) || COMMON.contains(lower.replaceAll("[^\\p{L}\\p{N}]", "")) || core.chars().distinct().count() <= 2) {
            return Optional.of("Ce mot de passe est trop courant ou trop prévisible");
        }
        if (email != null) {
            String local = email.toLowerCase(Locale.ROOT).split("@")[0].replaceAll("[^\\p{L}\\p{N}]", "");
            if (local.length() >= 3 && lower.replaceAll("[^\\p{L}\\p{N}]", "").contains(local)) {
                return Optional.of("Le mot de passe ne doit pas contenir votre identifiant");
            }
        }
        return Optional.empty();
    }

    public static void require(String field, String password, String email) {
        check(password, email).ifPresent(msg -> { throw ApiException.field(field, msg); });
    }
}
