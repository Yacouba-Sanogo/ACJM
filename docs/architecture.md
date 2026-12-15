# Architecture technique

## Vue d'ensemble

```
Navigateur ──► Site Angular (statique) ──HTTPS/JSON──► API Spring Boot ──► PostgreSQL
                                                         │
                                                         └──► Médias : table media_files (ou disque, au choix)
```

- Le site Angular est une application monopage servie en fichiers statiques. L'URL de l'API est lue à l'exécution dans `config.js`.
- L'API est sans état (JWT) et versionnée sous `/api/v1`.
- Le schéma de base est géré exclusivement par **Flyway** (`backend/src/main/resources/db/migration`) ; Hibernate se contente de le valider.

## Backend (`backend/`, paquet `org.acjm`)

| Module | Contenu |
|---|---|
| `common` | Entité de base (UUID, dates), erreurs JSON homogènes, pagination, slugs, assainissement HTML, limitation de débit |
| `security` | Configuration Spring Security, filtre JWT, utilisateur courant |
| `user` | Comptes, rôles, authentification, changement de mot de passe, amorçage du premier administrateur |
| `content` | Articles, projets, activités (cycle brouillon/publié/archivé), missions, partenaires, catégories, sitemap |
| `media` | Téléversement (vérification de la signature des fichiers), stockage en base (`media_files`) ou sur disque, vidéos externes, galerie |
| `contact` | Formulaire de contact et traitement des messages |
| `membership` | Demandes d'adhésion, décisions, historique |
| `settings` | Paramètres du site (publics ou internes) |
| `audit` | Journal des actions sensibles |
| `dashboard` | Indicateurs du tableau de bord |

### Principaux points d'accès

| Méthode | Chemin | Accès |
|---|---|---|
| GET | `/api/v1/public/home`, `/public/projects`, `/public/articles`, `/public/activities`, `/public/gallery`, `/public/partners`, `/public/missions`, `/public/settings`… | Public |
| POST | `/api/v1/contact-messages`, `/api/v1/membership-requests` | Public (limité, anti-robot) |
| POST | `/api/v1/auth/login` · GET `/auth/me` · POST `/auth/change-password` | Public / connecté |
| CRUD | `/api/v1/admin/articles|projects|activities` (+ `PATCH …/{id}/publish|unpublish|archive`) | ADMIN, EDITOR (suppression : ADMIN) |
| CRUD | `/api/v1/admin/missions|partners|categories|media|contact-messages` | ADMIN, EDITOR (suppression : ADMIN) |
| CRUD | `/api/v1/admin/membership-requests|users|settings|audit-logs` | ADMIN |
| GET | `/sitemap.xml` | Public |

La documentation interactive complète est disponible sur `/swagger-ui.html` lorsque `API_DOCS_ENABLED=true`.

Les erreurs ont toujours la forme :

```json
{ "timestamp": "…", "status": 400, "code": "VALIDATION_ERROR", "message": "…", "details": { "champ": "message" } }
```

## Sécurité

- Mots de passe hachés avec **BCrypt** (coût 12) ; réponse en temps constant pour un e-mail inconnu.
- **JWT** HS256 signé avec `ACJM_JWT_SECRET`, durée limitée ; l'utilisateur et ses rôles sont rechargés à chaque requête (un compte désactivé perd l'accès immédiatement).
- Autorisations vérifiées côté serveur (URL + `@PreAuthorize`) ; le front ne fait que masquer.
- Limitation des tentatives de connexion (5 / 15 min) et des formulaires publics (5 / 10 min par IP), champ piège anti-robot.
- HTML des contenus assaini (OWASP Java HTML Sanitizer) ; téléversements contrôlés par type, taille et **signature binaire** ; noms de fichiers générés (UUID).
- CORS restreint aux origines configurées ; aucune donnée personnelle dans les réponses publiques.
- Journal d'audit : connexions (réussies/échouées), créations, publications, suppressions, décisions d'adhésion, changements de paramètres.

## Frontend (`frontend/src/app`)

| Dossier | Contenu |
|---|---|
| `core` | Configuration, client API, authentification (intercepteur, gardes), SEO, paramètres, notifications |
| `shared` | Icônes SVG, cartes, pagination, galerie avec visionneuse, éditeur de texte riche, états vides/chargement |
| `layout` | Gabarit public (en-tête, menu mobile, pied de page) |
| `features` | Pages publiques (chargées à la demande) |
| `admin` | Back-office (chargé à la demande, protégé par les gardes de route) |

Choix notables : composants autonomes et signaux, détection de changements sans zone, polices auto-hébergées (aucun appel à un service tiers), système de design SCSS aux couleurs de l'ACJM (vert `#006B35`, jaune `#F5D000`, rouge `#D62828`), accessibilité (navigation clavier, contrastes, textes alternatifs obligatoires, `prefers-reduced-motion`).

## Modèle de données (résumé)

`users` ⇄ `roles` · `articles` → `categories` · `activities` → `projects` · contenus ⇄ `media` (couverture + galeries ordonnées) · `media` → `media_files` (contenu binaire) · `partners` → `media` (logo) · `missions` · `contact_messages` · `membership_requests` → `membership_request_events` · `site_settings` · `audit_logs`.
