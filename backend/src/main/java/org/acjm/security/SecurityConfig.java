package org.acjm.security;

import org.acjm.common.ApiError;
import org.acjm.config.AcjmProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthFilter jwtAuthFilter, ObjectMapper mapper,
                                                   AcjmProperties props) throws Exception {
        boolean hsts = props.security().hsts();
        http
            .csrf(AbstractHttpConfigurer::disable) // API stateless par jeton Bearer : pas de cookie de session
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(h -> h
                .contentTypeOptions(Customizer.withDefaults())
                .frameOptions(f -> f.deny())
                .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                // HSTS écrit sans condition : derrière le proxy TLS de l'hébergeur la requête interne est en HTTP
                .httpStrictTransportSecurity(hstsConfig -> hstsConfig.disable())
                .addHeaderWriter((req, res) -> {
                    if (hsts) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
                    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
                    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
                    String uri = req.getRequestURI();
                    // l'API ne sert que du JSON et des fichiers : aucun script, aucune intégration en cadre
                    if (!uri.startsWith("/swagger-ui") && !res.containsHeader("Content-Security-Policy")) {
                        res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
                    }
                }))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/v1/public/**", "/sitemap.xml").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/contact-messages", "/api/v1/membership-requests", "/api/v1/auth/login").permitAll()
                .requestMatchers("/actuator/health/**", "/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/api/v1/admin/users/**", "/api/v1/admin/membership-requests/**",
                                 "/api/v1/admin/audit-logs/**", "/api/v1/admin/settings/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/admin/**", "/api/v1/auth/**").hasAnyRole("ADMIN", "EDITOR")
                .anyRequest().denyAll())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> {
                    res.setStatus(401);
                    res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    res.setCharacterEncoding("UTF-8");
                    mapper.writeValue(res.getOutputStream(), ApiError.of(401, "UNAUTHORIZED", "Authentification requise", null));
                })
                .accessDeniedHandler((req, res, ex) -> {
                    res.setStatus(403);
                    res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                    res.setCharacterEncoding("UTF-8");
                    mapper.writeValue(res.getOutputStream(), ApiError.of(403, "FORBIDDEN", "Accès refusé", null));
                }))
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
