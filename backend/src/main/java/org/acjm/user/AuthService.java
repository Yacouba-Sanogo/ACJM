package org.acjm.user;

import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.acjm.common.RateLimiter;
import org.acjm.config.AcjmProperties;
import org.acjm.security.CurrentUser;
import org.acjm.security.JwtService;
import org.acjm.security.SecretCipher;
import org.acjm.security.Totp;
import org.acjm.user.UserDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Locale;

/**
 * Authentification du back-office.
 * <ul>
 *   <li>Réponse identique et temps constant que l'e-mail existe ou non (pas d'énumération des comptes).</li>
 *   <li>Blocage temporaire par couple e-mail + IP, par IP, et par compte quelle que soit l'IP
 *       (protection contre les attaques distribuées).</li>
 *   <li>Double authentification TOTP optionnelle, avec protection contre le rejeu des codes.</li>
 * </ul>
 */
@Service
public class AuthService {

    static final String ISSUER = "ACJM";

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AuditService audit;
    private final SecretCipher cipher;
    private final RateLimiter failures;
    /** Limite par compte, indépendante de l'adresse IP. */
    private final RateLimiter accountFailures;
    private final Clock clock = Clock.systemUTC();
    /** Hash factice pour un temps de réponse constant lorsque l'e-mail est inconnu. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, AuditService audit,
                       SecretCipher cipher, AcjmProperties props) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.audit = audit;
        this.cipher = cipher;
        this.dummyHash = encoder.encode(java.util.UUID.randomUUID().toString());
        var s = props.security();
        Duration lock = Duration.ofMinutes(s.loginLockMinutes());
        this.failures = new RateLimiter(s.loginMaxAttempts(), lock);
        this.accountFailures = new RateLimiter(s.loginMaxAttempts() * 3, lock);
    }

    @Transactional
    public LoginResponse login(LoginRequest req, String ip) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        String key = email + "|" + ip;
        if (failures.isBlocked(key) || failures.isBlocked("ip|" + ip) || accountFailures.isBlocked(email)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ATTEMPTS",
                    "Trop de tentatives. Veuillez réessayer dans quelques minutes.");
        }
        var user = users.findByEmailIgnoreCase(email).orElse(null);
        boolean ok;
        if (user != null && fitsBcrypt(req.password())) {
            ok = encoder.matches(req.password(), user.getPasswordHash()) && user.isActive();
        } else {
            encoder.matches("x", dummyHash);
            ok = false;
        }
        if (!ok) {
            fail(key, ip, email, user, "LOGIN_FAILED");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Identifiants invalides");
        }
        if (user.isTotpEnabled()) {
            if (req.totpCode() == null || req.totpCode().isBlank()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "TOTP_REQUIRED",
                        "Saisissez le code à 6 chiffres de votre application d'authentification.");
            }
            if (!consumeTotp(user, req.totpCode())) {
                fail(key, ip, email, user, "LOGIN_TOTP_FAILED");
                throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_TOTP", "Code de vérification invalide ou expiré.");
            }
        }
        failures.reset(key);
        accountFailures.reset(email);
        user.setLastLoginAt(OffsetDateTime.now());
        audit.logAs(user.getId(), user.getEmail(), "LOGIN_SUCCESS", "ip=" + ip + (user.isTotpEnabled() ? ", 2fa" : ""));
        return issue(user);
    }

    /** Déconnexion : révoque tous les jetons du compte (tous les appareils). */
    @Transactional
    public void logout() {
        User u = current();
        u.revokeTokens();
        audit.log("LOGOUT", "User", u.getId(), null);
    }

    /** Changement de son propre mot de passe : les autres sessions sont fermées, un nouveau jeton est remis. */
    @Transactional
    public LoginResponse changeOwnPassword(ChangePasswordRequest req) {
        User u = current();
        if (!fitsBcrypt(req.currentPassword()) || !encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw ApiException.field("currentPassword", "Mot de passe actuel incorrect");
        }
        PasswordPolicy.require("newPassword", req.newPassword(), u.getEmail());
        if (encoder.matches(req.newPassword(), u.getPasswordHash())) {
            throw ApiException.field("newPassword", "Le nouveau mot de passe doit être différent de l'actuel");
        }
        u.changePasswordHash(encoder.encode(req.newPassword()));
        audit.log("PASSWORD_CHANGED", "User", u.getId(), null);
        return issue(u);
    }

    // ------------------------------------------------------------------ Double authentification

    /** Étape 1 : génère un secret (non encore actif) après vérification du mot de passe. */
    @Transactional
    public TwoFactorSetupResponse setupTwoFactor(TwoFactorSetupRequest req) {
        User u = current();
        requirePassword(u, req.password());
        if (u.isTotpEnabled()) throw ApiException.conflict("TOTP_ALREADY_ENABLED", "La double authentification est déjà active");
        String secret = Totp.newSecret();
        u.setTotpSecret(cipher.encrypt(secret));
        u.setTotpLastStep(null);
        return new TwoFactorSetupResponse(secret, Totp.otpauthUri(ISSUER, u.getEmail(), secret));
    }

    /** Étape 2 : active la 2FA après saisie d'un premier code valide ; les autres sessions sont fermées. */
    @Transactional
    public LoginResponse enableTwoFactor(TwoFactorCodeRequest req) {
        User u = current();
        if (u.isTotpEnabled()) throw ApiException.conflict("TOTP_ALREADY_ENABLED", "La double authentification est déjà active");
        if (u.getTotpSecret() == null) throw ApiException.conflict("TOTP_NOT_SETUP", "Commencez par générer une clé");
        if (!consumeTotp(u, req.code())) throw ApiException.field("code", "Code invalide. Vérifiez l'heure de votre téléphone.");
        u.setTotpEnabled(true);
        u.revokeTokens();
        audit.log("TWO_FACTOR_ENABLED", "User", u.getId(), null);
        return issue(u);
    }

    @Transactional
    public LoginResponse disableTwoFactor(TwoFactorDisableRequest req) {
        User u = current();
        requirePassword(u, req.password());
        if (!u.isTotpEnabled()) throw ApiException.conflict("TOTP_NOT_ENABLED", "La double authentification n'est pas active");
        if (!consumeTotp(u, req.code())) throw ApiException.field("code", "Code invalide");
        clearTwoFactor(u);
        u.revokeTokens();
        audit.log("TWO_FACTOR_DISABLED", "User", u.getId(), null);
        return issue(u);
    }

    static void clearTwoFactor(User u) {
        u.setTotpEnabled(false);
        u.setTotpSecret(null);
        u.setTotpLastStep(null);
    }

    // ------------------------------------------------------------------ utilitaires

    private boolean consumeTotp(User u, String code) {
        if (u.getTotpSecret() == null) return false;
        long step = Totp.verify(cipher.decrypt(u.getTotpSecret()), code, u.getTotpLastStep(), clock);
        if (step < 0) return false;
        u.setTotpLastStep(step); // un code ne peut servir qu'une fois
        return true;
    }

    private void requirePassword(User u, String password) {
        if (!fitsBcrypt(password) || !encoder.matches(password, u.getPasswordHash())) {
            throw ApiException.field("password", "Mot de passe incorrect");
        }
    }

    private void fail(String key, String ip, String email, User user, String action) {
        failures.record(key);
        failures.record("ip|" + ip);
        accountFailures.record(email);
        audit.logAs(user == null ? null : user.getId(), email, action, "ip=" + ip);
    }

    private User current() {
        return users.findWithRolesById(CurrentUser.require().id()).orElseThrow(() -> ApiException.notFound("Utilisateur"));
    }

    private LoginResponse issue(User user) {
        String token = jwt.generate(user.getId(), user.getEmail(), user.getRoles().stream().map(Role::getName).toList(),
                user.getTokenVersion());
        return new LoginResponse(token, jwt.expiresAt(token).atOffset(ZoneOffset.UTC), UserDto.of(user));
    }

    private static boolean fitsBcrypt(String password) {
        return password != null && password.getBytes(StandardCharsets.UTF_8).length <= PasswordPolicy.MAX_BYTES;
    }
}
