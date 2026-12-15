package org.acjm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.acjm.contact.ContactMessageRepository;
import org.acjm.contact.MessageStatus;
import org.acjm.privacy.RetentionService;
import org.acjm.security.Totp;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired RetentionService retention;
    @Autowired ContactMessageRepository messages;
    @Autowired JdbcTemplate jdbc;

    private ResultActions login(String email, String password, String ip, String totp) throws Exception {
        Map<String, String> body = new HashMap<>(Map.of("email", email, "password", password));
        if (totp != null) body.put("totpCode", totp);
        return mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr(ip); return r; })
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
    }

    private String token(ResultActions r) throws Exception {
        return json.readTree(r.andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    private ResultActions call(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder b, String token, Object body) throws Exception {
        b.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
        if (body != null) b.content(json.writeValueAsString(body));
        return mvc.perform(b);
    }

    /** Crée un éditeur dédié au test (adresse unique). */
    private String newEditor(String password) throws Exception {
        String admin = token(login("admin@test.ml", "Baobab-Vert-2026!", "10.1.0.1", null));
        String email = "u" + UUID.randomUUID().toString().substring(0, 8) + "@test.ml";
        call(post("/api/v1/admin/users"), admin, Map.of("fullName", "Test", "email", email, "password", password, "roles", new String[]{"EDITOR"}))
                .andExpect(status().isCreated());
        return email;
    }

    @Test
    void weakPasswordsAreRefused() throws Exception {
        String admin = token(login("admin@test.ml", "Baobab-Vert-2026!", "10.1.0.2", null));
        call(post("/api/v1/admin/users"), admin, Map.of("fullName", "X", "email", "faible@test.ml", "password", "Motdepasse2026!", "roles", new String[]{"EDITOR"}))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.password").exists());
    }

    @Test
    void logoutAndPasswordChangeRevokeTokens() throws Exception {
        String email = newEditor("Riviere#Niger-2026");
        String t1 = token(login(email, "Riviere#Niger-2026", "10.1.1.1", null));
        String t2 = token(login(email, "Riviere#Niger-2026", "10.1.1.1", null));
        call(get("/api/v1/auth/me"), t1, null).andExpect(status().isOk());

        // changement de mot de passe : nouveau jeton remis, les anciens sont refusés
        String body = call(post("/api/v1/auth/change-password"), t1,
                Map.of("currentPassword", "Riviere#Niger-2026", "newPassword", "Fleuve%Djoliba-2027"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String t3 = json.readTree(body).get("token").asText();
        call(get("/api/v1/auth/me"), t1, null).andExpect(status().isUnauthorized());
        call(get("/api/v1/auth/me"), t2, null).andExpect(status().isUnauthorized());
        call(get("/api/v1/auth/me"), t3, null).andExpect(status().isOk());

        // déconnexion : le jeton ne fonctionne plus
        call(post("/api/v1/auth/logout"), t3, null).andExpect(status().isNoContent());
        call(get("/api/v1/auth/me"), t3, null).andExpect(status().isUnauthorized());
    }

    @Test
    void spoofedForwardedForDoesNotBypassLockout() throws Exception {
        String email = newEditor("Savane&Karite-2026");
        for (int i = 0; i < 3; i++) {
            final int n = i;
            mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("10.2.0.1"); return r; })
                            .header("X-Forwarded-For", "203.0.113." + n)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("email", email, "password", "mauvais-" + n))))
                    .andExpect(status().isUnauthorized());
        }
        login(email, "Savane&Karite-2026", "10.2.0.1", null).andExpect(status().isTooManyRequests());
    }

    @Test
    void accountIsLockedAcrossDistributedAttempts() throws Exception {
        String email = newEditor("Sahel!Horizon-2026");
        for (int i = 0; i < 9; i++) {
            login(email, "mauvais-" + i, "10.3.0." + i, null).andExpect(status().isUnauthorized());
        }
        login(email, "Sahel!Horizon-2026", "10.3.1.1", null).andExpect(status().isTooManyRequests());
    }

    @Test
    void twoFactorAuthenticationFlow() throws Exception {
        String email = newEditor("Kora*Balafon-2026");
        String t = token(login(email, "Kora*Balafon-2026", "10.4.0.1", null));
        call(post("/api/v1/auth/2fa/setup"), t, Map.of("password", "faux")).andExpect(status().isBadRequest());
        JsonNode setup = json.readTree(call(post("/api/v1/auth/2fa/setup"), t, Map.of("password", "Kora*Balafon-2026"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String secret = setup.get("secret").asText();
        assertThat(setup.get("otpauthUri").asText()).startsWith("otpauth://totp/ACJM:");
        String stored = jdbc.queryForObject("SELECT totp_secret FROM users WHERE email = ?", String.class, email);
        assertThat(stored).startsWith("v1:").doesNotContain(secret);

        byte[] key = Totp.decodeBase32(secret);
        long step = Totp.currentStep(Clock.systemUTC());
        call(post("/api/v1/auth/2fa/enable"), t, Map.of("code", "000000".equals(Totp.code(key, step)) ? "111111" : "000000"))
                .andExpect(status().isBadRequest());
        String t2 = json.readTree(call(post("/api/v1/auth/2fa/enable"), t, Map.of("code", Totp.code(key, step)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("token").asText();
        call(get("/api/v1/auth/me"), t, null).andExpect(status().isUnauthorized());
        call(get("/api/v1/auth/me"), t2, null).andExpect(status().isOk()).andExpect(jsonPath("$.twoFactorEnabled").value(true));

        login(email, "Kora*Balafon-2026", "10.4.0.2", null)
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("TOTP_REQUIRED"));
        String next = Totp.code(key, step + 1);
        login(email, "Kora*Balafon-2026", "10.4.0.2", next).andExpect(status().isOk());
        // le même code ne peut pas être réutilisé
        login(email, "Kora*Balafon-2026", "10.4.0.3", next)
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_TOTP"));
    }

    @Test
    void securityHeadersArePresent() throws Exception {
        mvc.perform(get("/api/v1/public/settings"))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("default-src 'none'")))
                .andExpect(header().string("Strict-Transport-Security", org.hamcrest.Matchers.containsString("max-age=")))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().exists("Permissions-Policy"));
    }

    @Test
    void retentionPurgesOldProcessedMessagesOnly() throws Exception {
        for (String name : new String[]{"ancien", "recent", "nouveau"}) {
            mvc.perform(post("/api/v1/contact-messages").with(r -> { r.setRemoteAddr("10.5.0.1"); return r; })
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(Map.of("name", "Retention " + name, "email", name + "@exemple.ml",
                            "subject", "Sujet", "message", "Message de test pour la purge"))))
                    .andExpect(status().isCreated());
        }
        OffsetDateTime old = OffsetDateTime.now().minusMonths(30);
        jdbc.update("UPDATE contact_messages SET status = 'PROCESSED', updated_at = ? WHERE name = 'Retention ancien'", old);
        jdbc.update("UPDATE contact_messages SET status = 'PROCESSED' WHERE name = 'Retention recent'");
        jdbc.update("UPDATE contact_messages SET updated_at = ? WHERE name = 'Retention nouveau'", old); // NEW : jamais purgé
        assertThat(retention.purge()).isGreaterThanOrEqualTo(1);
        var names = messages.findAll().stream().map(m -> m.getName()).toList();
        assertThat(names).doesNotContain("Retention ancien").contains("Retention recent", "Retention nouveau");
        assertThat(messages.findAll().stream().filter(m -> m.getStatus() == MessageStatus.NEW).count()).isPositive();
        jdbc.update("DELETE FROM contact_messages WHERE name LIKE 'Retention %'"); // base partagée avec les autres tests
    }
}
