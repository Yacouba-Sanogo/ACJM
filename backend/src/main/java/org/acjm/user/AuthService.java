package org.acjm.user;

import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.acjm.common.RateLimiter;
import org.acjm.config.AcjmProperties;
import org.acjm.security.JwtService;
import org.acjm.user.UserDtos.LoginResponse;
import org.acjm.user.UserDtos.UserDto;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AuditService audit;
    private final RateLimiter failures;
    /** Hash factice pour un temps de réponse constant lorsque l'e-mail est inconnu. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, AuditService audit, AcjmProperties props) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.audit = audit;
        this.dummyHash = encoder.encode(java.util.UUID.randomUUID().toString());
        this.failures = new RateLimiter(props.security().loginMaxAttempts(), Duration.ofMinutes(props.security().loginLockMinutes()));
    }

    @Transactional
    public LoginResponse login(String rawEmail, String password, String ip) {
        String email = rawEmail.trim().toLowerCase(Locale.ROOT);
        String key = email + "|" + ip;
        if (failures.isBlocked(key) || failures.isBlocked("ip|" + ip)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ATTEMPTS",
                    "Trop de tentatives. Veuillez réessayer dans quelques minutes.");
        }
        var user = users.findByEmailIgnoreCase(email).orElse(null);
        boolean ok;
        if (user != null) {
            ok = encoder.matches(password, user.getPasswordHash()) && user.isActive();
        } else {
            encoder.matches(password, dummyHash);
            ok = false;
        }
        if (!ok) {
            failures.record(key);
            failures.record("ip|" + ip);
            audit.logAs(user == null ? null : user.getId(), email, "LOGIN_FAILED", "ip=" + ip);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Identifiants invalides");
        }
        failures.reset(key);
        user.setLastLoginAt(OffsetDateTime.now());
        String token = jwt.generate(user.getId(), user.getEmail(), user.getRoles().stream().map(Role::getName).toList());
        audit.logAs(user.getId(), user.getEmail(), "LOGIN_SUCCESS", "ip=" + ip);
        return new LoginResponse(token, jwt.expiresAt(token).atOffset(ZoneOffset.UTC), UserDto.of(user));
    }
}
