package org.acjm.user;

import org.acjm.config.AcjmProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

/**
 * Crée le premier compte administrateur à partir des variables d'environnement
 * (ACJM_ADMIN_EMAIL / ACJM_ADMIN_PASSWORD) si aucun administrateur n'existe.
 * Aucun mot de passe n'est stocké dans le code ni dans les migrations.
 */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final AcjmProperties props;

    public AdminBootstrap(UserRepository users, RoleRepository roles, PasswordEncoder encoder, AcjmProperties props) {
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.countActiveAdmins() > 0) return;
        var b = props.bootstrap();
        if (b == null || b.adminEmail() == null || b.adminEmail().isBlank() || b.adminPassword() == null || b.adminPassword().isBlank()) {
            log.warn("Aucun administrateur actif. Définissez ACJM_ADMIN_EMAIL et ACJM_ADMIN_PASSWORD pour créer le premier compte.");
            return;
        }
        String email = b.adminEmail().trim().toLowerCase(Locale.ROOT);
        var refused = PasswordPolicy.check(b.adminPassword(), email);
        if (refused.isPresent()) {
            log.error("ACJM_ADMIN_PASSWORD refusé ({}) : compte non créé.", refused.get());
            return;
        }
        User admin = users.findByEmailIgnoreCase(email).orElseGet(User::new);
        admin.setEmail(email);
        admin.setFullName(b.adminName() == null || b.adminName().isBlank() ? "Administrateur ACJM" : b.adminName());
        admin.changePasswordHash(encoder.encode(b.adminPassword()));
        AuthService.clearTwoFactor(admin);
        admin.setActive(true);
        admin.setRoles(new java.util.HashSet<>(Set.of(roles.findByName(Role.ADMIN).orElseThrow())));
        users.save(admin);
        log.info("Compte administrateur initial créé pour {}. Retirez ACJM_ADMIN_PASSWORD des variables d'environnement.", email);
    }
}
