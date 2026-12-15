# ACJM — Site officiel et back-office

Site web de l'**Association pour le Changement de Comportements de la Jeunesse Malienne (ACJM)**, créée le 5 septembre 2011 à Bamako.

> *Ensemble pour un changement positif des comportements !*

Le projet comprend :

- **un site public** : Accueil, À propos, Missions, Projets, Activités (agenda), Actualités, Galerie, Partenaires, Contact, Adhésion, mentions légales et confidentialité ;
- **un back-office sécurisé** (`/admin`) : tableau de bord, gestion des contenus (brouillon / publié / archivé), médiathèque, messages, demandes d'adhésion avec historique des décisions, utilisateurs et rôles, paramètres du site, journal d'activité.

| Couche | Technologie |
|---|---|
| Interface | Angular 22 (composants autonomes, signaux), SCSS sur mesure |
| API | Spring Boot 3.5 · Java 21 · API REST `/api/v1` · documentation OpenAPI |
| Données | PostgreSQL 16 · migrations Flyway |
| Sécurité | JWT révocables, BCrypt, double authentification (TOTP), rôles ADMIN / EDITOR, anti-force brute, CSP stricte, assainissement HTML, purge RGPD |
| Hébergement | Render (blueprint `render.yaml`) ou Docker Compose |

---

## Démarrage rapide (développement)

Prérequis : **Java 21**, **Maven 3.9+**, **Node.js 22+**, **PostgreSQL 16**.

```bash
# 1. Base de données
createuser acjm --pwprompt        # mot de passe : acjm (valeur par défaut en développement)
createdb acjm --owner acjm

# 2. API (profil dev : compte admin et contenus de démonstration)
cd backend
SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run
#   → http://localhost:8080  ·  documentation : http://localhost:8080/swagger-ui.html

# 3. Site web (dans un autre terminal)
cd frontend
npm install
npm start
#   → http://localhost:4200  (les appels /api sont relayés vers l'API par proxy.conf.json)
```

Le profil `dev` crée le compte **admin@acjm.local / ChangezMoi2026!** (développement uniquement) et quelques contenus de démonstration.

### Avec Docker Compose

```bash
cp .env.example .env     # renseignez au minimum ACJM_JWT_SECRET et ACJM_ADMIN_PASSWORD
docker compose up --build
#   → site : http://localhost:8081  ·  back-office : http://localhost:8081/admin
```

### Tests

```bash
cd backend  && mvn verify                  # tests unitaires + intégration (H2)
cd frontend && npx ng test --watch=false   # tests Angular (Vitest)
```

---

## Variables d'environnement (API)

| Variable | Rôle | Défaut |
|---|---|---|
| `DATABASE_URL` | URL de la base (`jdbc:postgresql://…` ou `postgres://user:pass@hôte/base`) | `jdbc:postgresql://localhost:5432/acjm` |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | Identifiants (inutiles si présents dans l'URL `postgres://`) | `acjm` / `acjm` |
| `ACJM_JWT_SECRET` | **Obligatoire en production.** Secret de signature, ≥ 32 caractères aléatoires | — |
| `ACJM_JWT_EXPIRATION_MINUTES` | Durée d'une session | `480` |
| `ACJM_ADMIN_EMAIL` / `ACJM_ADMIN_PASSWORD` / `ACJM_ADMIN_NAME` | Premier administrateur, créé au démarrage s'il n'en existe aucun | — |
| `CORS_ALLOWED_ORIGINS` | Origines autorisées, séparées par des virgules (motifs acceptés : `https://acjm-web-*.onrender.com`) | `http://localhost:4200` |
| `PUBLIC_SITE_URL` | URL publique du site (sitemap, liens) | `http://localhost:4200` |
| `STORAGE_TYPE` | Où enregistrer les médias : `database` (dans PostgreSQL) ou `filesystem` (dossier) | `database` |
| `STORAGE_DIR` | Dossier des médias, si `STORAGE_TYPE=filesystem` | `./data/uploads` |
| `ACJM_DEMO_DATA` | Charger des contenus de démonstration | `false` |
| `API_DOCS_ENABLED` | Exposer la documentation OpenAPI | `true` |
| `DB_POOL_SIZE` | Connexions simultanées à la base | `5` |
| `PORT` | Port HTTP | `8080` |

Côté site web, l'URL de l'API est lue à l'exécution dans `config.js` (`window.ACJM_CONFIG.apiUrl`) : le même build fonctionne dans tous les environnements.

**Aucun secret n'est versionné.** Le fichier `.env` est ignoré par Git.

---

## Déploiement (Render + Aiven)

Le site est prévu pour **Render** (serveur et site) avec une base **PostgreSQL chez Aiven**.
Le fichier `render.yaml` est configuré pour l'offre gratuite de Render (test / démonstration).

👉 Suivez le guide pas à pas : **[docs/deploiement-render-aiven.md](docs/deploiement-render-aiven.md)**.

En résumé : créer une base gratuite sur Aiven → **New → Blueprint** dans Render avec ce dépôt →
saisir l'URI Aiven et le compte administrateur → se connecter sur `/admin` et changer le mot de passe.

> Les photos et fichiers téléversés sont enregistrés **dans la base PostgreSQL** : ils sont conservés même
> sans disque persistant. Offre gratuite : l'API s'endort après 15 min d'inactivité (voir le guide).

---

## Avant la mise en ligne : contenus à valider par l'ACJM

Conformément au cahier des charges, **aucune donnée non vérifiée n'est publiée** :

- coordonnées officielles (téléphone, e-mail, adresse précise, horaires) — vides par défaut, masquées tant qu'elles ne sont pas saisies ;
- chiffres clés (nombre de membres, de bénéficiaires) — masqués tant qu'ils ne sont pas validés ;
- photos : n'utiliser que des images dont l'ACJM détient les droits et les autorisations des personnes photographiées ;
- partenaires : n'afficher qu'avec leur accord écrit ;
- textes de présentation, historique, mentions légales (responsable de publication, hébergeur).

Les contenus de démonstration (`ACJM_DEMO_DATA`) ne doivent pas être activés en production.

---

## Documentation

- [Déploiement Render + Aiven](docs/deploiement-render-aiven.md) : mise en ligne pas à pas ;
- [Guide administrateur](docs/guide-administrateur.md) : utilisation du back-office au quotidien ;
- [Architecture technique](docs/architecture.md) : structure du code, API, sécurité, données.
- [Sécurité](docs/securite.md) : mesures en place et liste de contrôle à la mise en ligne.

## Structure du dépôt

```
backend/    API Spring Boot (Java 21, Maven)
frontend/   Site public + back-office (Angular)
docs/       Documentation
render.yaml Déploiement Render · docker-compose.yml Environnement local complet
```
