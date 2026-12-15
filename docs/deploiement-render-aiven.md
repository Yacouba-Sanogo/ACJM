# Déployer le site ACJM sur Render (gratuit) avec une base Aiven

Durée : environ 20 minutes. Il faut un compte **Aiven** et un compte **Render** (tous deux gratuits),
et que Render ait accès au dépôt GitHub `yacouba-sanogo/acjm`.

## Étape 1 — Base de données PostgreSQL sur Aiven

1. Connectez-vous sur <https://console.aiven.io>.
2. **Create service → PostgreSQL**.
3. Choisissez l'offre **Free**, la région la plus proche (ex. Europe), nommez le service `acjm-db`, puis **Create service**.
4. Attendez que l'état passe à **Running** (quelques minutes).
5. Dans l'onglet **Overview**, copiez le **Service URI**. Il ressemble à :
   `postgres://avnadmin:MOT_DE_PASSE@acjm-db-xxxx.aivencloud.com:12345/defaultdb?sslmode=require`

   ⚠️ Cette adresse contient le mot de passe de la base : ne la publiez nulle part (ni dans GitHub, ni par message).

> Les tables sont créées automatiquement au premier démarrage de l'API : rien d'autre à faire sur Aiven.
> Les **photos et fichiers téléversés sont eux aussi enregistrés dans cette base** : ils sont conservés
> même quand Render redémarre le serveur.

## Étape 2 — Serveur et site sur Render

1. Connectez-vous sur <https://dashboard.render.com> et, si ce n'est pas déjà fait, connectez votre compte GitHub
   en autorisant l'accès au dépôt `acjm`.
2. **New → Blueprint**, sélectionnez le dépôt `acjm` et la branche du projet.
   Render lit le fichier `render.yaml` et propose deux services : `acjm-api` (serveur) et `acjm-web` (site).
3. Renseignez les trois valeurs demandées :
   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | le **Service URI** Aiven copié à l'étape 1 |
   | `ACJM_ADMIN_EMAIL` | l'e-mail du premier administrateur |
   | `ACJM_ADMIN_PASSWORD` | un mot de passe fort : 12 caractères ou plus, 3 types de caractères, sans l'identifiant (sinon le compte n'est pas créé) |
4. Cliquez sur **Apply**. Le premier déploiement prend 5 à 10 minutes.

## Étape 3 — Vérifier les adresses

Render donne à chaque service une adresse du type `https://<nom>.onrender.com`.

- Si les adresses sont bien **`https://acjm-api.onrender.com`** et **`https://acjm-web.onrender.com`**, il n'y a rien à faire.
- Sinon (nom déjà pris, Render ajoute un suffixe) :
  - dans `acjm-web` → **Environment** : mettez `ACJM_API_URL` = adresse réelle de l'API, puis **Manual Deploy** ;
  - dans `acjm-api` → **Environment** : mettez `PUBLIC_SITE_URL` et `CORS_ALLOWED_ORIGINS` = adresse réelle du site.

Contrôle : `https://<adresse-api>/actuator/health` doit afficher `{"status":"UP"…}`.

## Étape 4 — Premiers pas

1. Ouvrez `https://<adresse-du-site>/admin` et connectez-vous avec le compte de l'étape 2.
2. **Mon profil** : changez le mot de passe et **activez la double authentification**.
   Supprimez ensuite `ACJM_ADMIN_PASSWORD` dans *Render → acjm-api → Environment*.
3. **Paramètres** : saisissez les coordonnées officielles, les réseaux sociaux, l'image d'accueil.
4. Créez les comptes des éditeurs dans **Utilisateurs**.
5. Suivez la liste de contrôle de [docs/securite.md](securite.md) (adresse IP réelle, compte de secours, sauvegardes).

## Limites de l'offre gratuite

| Limite | Conséquence | Solution pour la production |
|---|---|---|
| L'API s'endort après 15 min sans visite | Le premier chargement prend environ 1 minute | Offre Render **Starter** |
| Espace de la base Aiven gratuite limité (vérifiez le quota affiché dans la console Aiven) | Les photos occupent de la place dans la base | Compresser les photos avant envoi (moins de 1 Mo suffit pour le web), publier les vidéos sur YouTube et les ajouter par lien ; ou passer à une offre Aiven payante |

L'espace utilisé est visible dans la console Aiven (onglet **Metrics**).

Pour passer en production : dans `render.yaml`, remplacez `plan: free` par `plan: starter` pour `acjm-api`,
puis resynchronisez le Blueprint dans Render. Les photos restant dans la base, aucun disque n'est nécessaire.

## Domaine personnalisé (ex. www.acjm.ml)

1. Dans `acjm-web` → **Settings → Custom Domains**, ajoutez le domaine et suivez les instructions DNS.
2. Dans `acjm-api` → **Environment**, ajoutez le domaine à `CORS_ALLOWED_ORIGINS` (séparé par une virgule)
   et mettez-le dans `PUBLIC_SITE_URL`.
