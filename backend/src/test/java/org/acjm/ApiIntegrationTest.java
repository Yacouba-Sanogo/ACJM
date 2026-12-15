package org.acjm;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.MethodName.class)
class ApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String adminToken;

    @BeforeEach
    void login() throws Exception {
        adminToken = token("admin@test.ml", "Baobab-Vert-2026!", "10.0.0.1");
    }

    private String token(String email, String password, String ip) throws Exception {
        String body = mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr(ip); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder b, String token) {
        return b.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private JsonNode read(String s) throws Exception { return json.readTree(s); }

    // ----------------------------------------------------------------- Accès public / sécurité

    @Test
    void a_publicEndpointsAreOpen() throws Exception {
        mvc.perform(get("/api/v1/public/home")).andExpect(status().isOk())
                .andExpect(jsonPath("$.missions.length()").value(4));
        mvc.perform(get("/api/v1/public/settings")).andExpect(status().isOk())
                .andExpect(jsonPath("$['site.name']").value("ACJM"))
                .andExpect(jsonPath("$['notify.email']").doesNotExist());
        mvc.perform(get("/sitemap.xml")).andExpect(status().isOk());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void b_adminRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/v1/admin/dashboard")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer invalide")).andExpect(status().isUnauthorized());
    }

    @Test
    void c_invalidCredentialsAreGenericAndLimited() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.9.9"); return r; })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"admin@test.ml\",\"password\":\"mauvais\"}"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Identifiants invalides"));
        }
        mvc.perform(post("/api/v1/auth/login").with(r -> { r.setRemoteAddr("10.9.9.9"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@test.ml\",\"password\":\"Baobab-Vert-2026!\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void d_editorCannotManageUsersOrMemberships() throws Exception {
        mvc.perform(auth(post("/api/v1/admin/users"), adminToken)
                        .content("{\"fullName\":\"Awa Rédactrice\",\"email\":\"redac@test.ml\",\"password\":\"Plume&Encre-2026\",\"roles\":[\"EDITOR\"]}"))
                .andExpect(status().isCreated());
        String editor = token("redac@test.ml", "Plume&Encre-2026", "10.0.0.2");
        mvc.perform(auth(get("/api/v1/admin/users"), editor)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/v1/admin/membership-requests"), editor)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/v1/admin/dashboard"), editor)).andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingMemberships").doesNotExist());
        mvc.perform(auth(get("/api/v1/admin/articles"), editor)).andExpect(status().isOk());
    }

    // ----------------------------------------------------------------- Contenus

    @Test
    void e_draftsAreHiddenUntilPublished() throws Exception {
        String body = mvc.perform(auth(post("/api/v1/admin/articles"), adminToken)
                        .content("{\"title\":\"Journée de l'été\",\"summary\":\"Résumé\",\"body\":\"<p>Texte<script>alert(1)</script></p>\",\"status\":\"DRAFT\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("journee-de-l-ete"))
                .andReturn().getResponse().getContentAsString();
        JsonNode created = read(body);
        assertThat(created.get("body").asText()).doesNotContain("script");
        String id = created.get("id").asText();

        mvc.perform(get("/api/v1/public/articles/journee-de-l-ete")).andExpect(status().isNotFound());

        mvc.perform(auth(patch("/api/v1/admin/articles/" + id + "/publish"), adminToken)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.publishedAt").isNotEmpty());
        mvc.perform(get("/api/v1/public/articles/journee-de-l-ete")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/public/articles").param("q", "journée")).andExpect(status().isOk());

        mvc.perform(auth(patch("/api/v1/admin/articles/" + id + "/archive"), adminToken)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/public/articles/journee-de-l-ete")).andExpect(status().isNotFound());

        // Un second article du même titre reçoit un slug unique
        mvc.perform(auth(post("/api/v1/admin/articles"), adminToken).content("{\"title\":\"Journée de l'été\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.slug").value("journee-de-l-ete-2"));
    }

    @Test
    void f_validationErrorsUseStandardFormat() throws Exception {
        mvc.perform(auth(post("/api/v1/admin/projects"), adminToken).content("{\"title\":\"\",\"slug\":\"Pas Valide\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.details.title").exists())
                .andExpect(jsonPath("$.details.slug").exists())
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    void g_projectWithActivities() throws Exception {
        String p = mvc.perform(auth(post("/api/v1/admin/projects"), adminToken)
                        .content("{\"title\":\"Projet Eau\",\"status\":\"PUBLISHED\",\"phase\":\"ONGOING\",\"featured\":true}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String projectId = read(p).get("id").asText();
        mvc.perform(auth(post("/api/v1/admin/activities"), adminToken)
                        .content("{\"title\":\"Forage\",\"status\":\"PUBLISHED\",\"eventDate\":\"2030-01-10\",\"projectId\":\"" + projectId + "\"}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/v1/public/projects/projet-eau")).andExpect(status().isOk())
                .andExpect(jsonPath("$.activities[0].title").value("Forage"));
        mvc.perform(get("/api/v1/public/activities").param("when", "upcoming")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Forage"));
    }

    // ----------------------------------------------------------------- Formulaires publics

    @Test
    void h_contactMessageWorkflow() throws Exception {
        mvc.perform(post("/api/v1/contact-messages").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Moussa\",\"email\":\"bad\",\"subject\":\"\",\"message\":\"court\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.email").exists())
                .andExpect(jsonPath("$.details.message").exists());

        mvc.perform(post("/api/v1/contact-messages").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Moussa Traoré\",\"email\":\"Moussa@Exemple.ml\",\"subject\":\"Partenariat\",\"message\":\"Bonjour, je souhaite échanger avec vous.\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reference").value(org.hamcrest.Matchers.startsWith("MSG-")));

        // Honeypot : réponse identique, rien n'est enregistré
        mvc.perform(post("/api/v1/contact-messages").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bot\",\"email\":\"bot@spam.com\",\"subject\":\"Spam\",\"message\":\"Achetez maintenant !!!\",\"website\":\"http://spam\"}"))
                .andExpect(status().isCreated());

        String list = mvc.perform(auth(get("/api/v1/admin/contact-messages"), adminToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode content = read(list).get("content");
        assertThat(content).hasSize(1);
        assertThat(content.get(0).get("email").asText()).isEqualTo("moussa@exemple.ml");
        String id = content.get(0).get("id").asText();

        mvc.perform(auth(patch("/api/v1/admin/contact-messages/" + id), adminToken).content("{\"status\":\"PROCESSED\",\"internalNote\":\"Rappelé\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PROCESSED"))
                .andExpect(jsonPath("$.processedBy").isNotEmpty());
    }

    @Test
    void i_membershipWorkflow() throws Exception {
        String form = "{\"fullName\":\"Fatoumata Diarra\",\"email\":\"fatou@exemple.ml\",\"phone\":\"+223 70 00 00 00\",\"location\":\"Bamako\","
                + "\"motivation\":\"Je souhaite m'engager pour la jeunesse de mon quartier.\",\"consent\":true}";
        mvc.perform(post("/api/v1/membership-requests").contentType(MediaType.APPLICATION_JSON)
                        .content(form.replace("\"consent\":true", "\"consent\":false")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.details.consent").exists());
        mvc.perform(post("/api/v1/membership-requests").contentType(MediaType.APPLICATION_JSON).content(form))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.reference").value(org.hamcrest.Matchers.startsWith("ADH-")));
        mvc.perform(post("/api/v1/membership-requests").contentType(MediaType.APPLICATION_JSON).content(form))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_REQUEST"));

        String list = mvc.perform(auth(get("/api/v1/admin/membership-requests").param("status", "PENDING"), adminToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String id = read(list).get("content").get(0).get("id").asText();

        mvc.perform(auth(patch("/api/v1/admin/membership-requests/" + id), adminToken)
                        .content("{\"status\":\"COMPLEMENT_REQUIRED\",\"internalNote\":\"Pièce d'identité manquante\"}"))
                .andExpect(status().isOk());
        mvc.perform(auth(patch("/api/v1/admin/membership-requests/" + id), adminToken).content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"))
                .andExpect(jsonPath("$.history.length()").value(3));
    }

    // ----------------------------------------------------------------- Utilisateurs

    @Test
    void j_lastAdminCannotBeDeactivated() throws Exception {
        String me = mvc.perform(auth(get("/api/v1/auth/me"), adminToken)).andReturn().getResponse().getContentAsString();
        String id = read(me).get("id").asText();
        mvc.perform(auth(put("/api/v1/admin/users/" + id), adminToken)
                        .content("{\"fullName\":\"Admin\",\"roles\":[\"EDITOR\"],\"active\":true}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("LAST_ADMIN"));
    }

    // ----------------------------------------------------------------- Médias

    @Test
    void k_mediaUploadChecksFileSignature() throws Exception {
        MockMultipartFile fake = new MockMultipartFile("file", "photo.jpg", "image/jpeg", "pas une image".getBytes());
        mvc.perform(multipart("/api/v1/admin/media").file(fake).param("altText", "x").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        byte[] png = java.util.Base64.getDecoder().decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");
        MockMultipartFile image = new MockMultipartFile("file", "logo.png", "image/png", png);
        mvc.perform(multipart("/api/v1/admin/media").file(image).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.details.altText").exists());
        String res = mvc.perform(multipart("/api/v1/admin/media").file(image).param("altText", "Logo ACJM").param("inGallery", "true")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = read(res).get("url").asText();
        mvc.perform(get(url)).andExpect(status().isOk()).andExpect(header().string("Content-Type", "image/png"))
                .andExpect(content().bytes(png));
        mvc.perform(get("/api/v1/public/gallery")).andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/v1/public/media/files/../../etc/passwd")).andExpect(status().is4xxClientError());
        mvc.perform(get("/api/v1/public/media/files/" + UUID.randomUUID() + ".png")).andExpect(status().isNotFound());

        // Suppression : le fichier stocké en base disparaît avec le média
        String id = read(res).get("id").asText();
        mvc.perform(delete("/api/v1/admin/media/" + id).header("Authorization", "Bearer " + adminToken)).andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());
    }
}
