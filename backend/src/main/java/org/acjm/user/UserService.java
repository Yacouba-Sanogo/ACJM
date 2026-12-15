package org.acjm.user;

import jakarta.persistence.criteria.Predicate;
import org.acjm.audit.AuditService;
import org.acjm.common.ApiException;
import org.acjm.common.PageResponse;
import org.acjm.common.Pages;
import org.acjm.security.CurrentUser;
import org.acjm.user.UserDtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class UserService {

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final AuditService audit;

    public UserService(UserRepository users, RoleRepository roles, PasswordEncoder encoder, AuditService audit) {
        this.users = users;
        this.roles = roles;
        this.encoder = encoder;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDto> list(String q, int page, int size) {
        Specification<User> spec = (root, query, cb) -> {
            var predicates = new ArrayList<Predicate>();
            if (q != null && !q.isBlank()) {
                String like = "%" + q.toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(cb.like(cb.lower(root.get("fullName")), like), cb.like(cb.lower(root.get("email")), like)));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        var result = users.findAll(spec, Pages.of(page, size, Sort.by("fullName")));
        return PageResponse.of(result, UserDto::of);
    }

    @Transactional(readOnly = true)
    public UserDto get(UUID id) {
        return UserDto.of(find(id));
    }

    @Transactional(readOnly = true)
    public UserDto me() {
        return UserDto.of(find(CurrentUser.require().id()));
    }

    @Transactional
    public UserDto create(CreateUserRequest req) {
        String email = normalize(req.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.field("email", "Un compte existe déjà avec cet e-mail");
        }
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        PasswordPolicy.require("password", req.password(), email);
        u.setPasswordHash(encoder.encode(req.password()));
        u.setActive(true);
        u.setRoles(resolveRoles(req.roles()));
        users.save(u);
        audit.log("USER_CREATED", "User", u.getId(), "email=" + email + ", roles=" + req.roles());
        return UserDto.of(u);
    }

    @Transactional
    public UserDto update(UUID id, UpdateUserRequest req) {
        User u = find(id);
        boolean wasActiveAdmin = u.isActive() && u.hasRole(Role.ADMIN);
        boolean willBeActive = req.active() == null ? u.isActive() : req.active();
        boolean willBeAdmin = req.roles().contains(Role.ADMIN);
        if (wasActiveAdmin && (!willBeActive || !willBeAdmin) && users.countActiveAdmins() <= 1) {
            throw ApiException.conflict("LAST_ADMIN", "Impossible : il doit rester au moins un administrateur actif");
        }
        if (CurrentUser.require().id().equals(id) && !willBeActive) {
            throw ApiException.conflict("SELF_DEACTIVATION", "Vous ne pouvez pas désactiver votre propre compte");
        }
        boolean passwordReset = req.password() != null && !req.password().isBlank();
        if (passwordReset) PasswordPolicy.require("password", req.password(), u.getEmail());
        Set<Role> newRoles = resolveRoles(req.roles());
        boolean sensitive = !newRoles.equals(u.getRoles()) || willBeActive != u.isActive();
        u.setFullName(req.fullName().trim());
        u.setRoles(newRoles);
        u.setActive(willBeActive);
        if (passwordReset) {
            u.changePasswordHash(encoder.encode(req.password()));
        }
        boolean twoFactorReset = Boolean.TRUE.equals(req.resetTwoFactor()) && u.isTotpEnabled();
        if (twoFactorReset) AuthService.clearTwoFactor(u);
        // tout changement de droits ferme les sessions ouvertes du compte concerné
        if (sensitive || twoFactorReset) u.revokeTokens();
        audit.log("USER_UPDATED", "User", u.getId(), "roles=" + req.roles() + ", active=" + willBeActive
                + (passwordReset ? ", passwordReset" : "") + (twoFactorReset ? ", twoFactorReset" : ""));
        return UserDto.of(u);
    }

    @Transactional
    public void delete(UUID id) {
        User u = find(id);
        if (CurrentUser.require().id().equals(id)) {
            throw ApiException.conflict("SELF_DELETION", "Vous ne pouvez pas supprimer votre propre compte");
        }
        if (u.isActive() && u.hasRole(Role.ADMIN) && users.countActiveAdmins() <= 1) {
            throw ApiException.conflict("LAST_ADMIN", "Impossible : il doit rester au moins un administrateur actif");
        }
        users.delete(u);
        audit.log("USER_DELETED", "User", id, "email=" + u.getEmail());
    }

    private User find(UUID id) {
        return users.findWithRolesById(id).orElseThrow(() -> ApiException.notFound("Utilisateur"));
    }

    private Set<Role> resolveRoles(Set<String> names) {
        Set<Role> result = new HashSet<>();
        for (String n : names) {
            result.add(roles.findByName(n).orElseThrow(() -> ApiException.field("roles", "Rôle inconnu : " + n)));
        }
        return result;
    }

    static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
