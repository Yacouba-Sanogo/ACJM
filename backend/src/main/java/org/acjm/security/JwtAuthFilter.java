package org.acjm.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.acjm.user.User;
import org.acjm.user.UserRepository;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

/**
 * Valide le jeton Bearer puis recharge l'utilisateur : un compte désactivé, un rôle retiré, un mot de passe
 * changé ou une déconnexion prennent effet immédiatement (numéro de version du jeton), sans attendre son expiration.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            jwtService.parse(header.substring(7)).ifPresent(claims -> {
                try {
                    UUID id = UUID.fromString(claims.getSubject());
                    Number ver = claims.get("ver", Number.class);
                    userRepository.findWithRolesById(id)
                            .filter(User::isActive)
                            // jeton émis avant un changement de mot de passe, de rôle, de 2FA ou une déconnexion
                            .filter(user -> ver != null && ver.intValue() == user.getTokenVersion())
                            .ifPresent(user -> {
                        var authorities = user.getRoles().stream()
                                .map(r -> new SimpleGrantedAuthority("ROLE_" + r.getName()))
                                .toList();
                        var principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getFullName());
                        var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
                } catch (IllegalArgumentException ignored) {
                    // sujet invalide : requête traitée comme anonyme
                }
            });
        }
        chain.doFilter(request, response);
    }
}
