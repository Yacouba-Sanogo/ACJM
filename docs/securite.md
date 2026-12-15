# Sécurité de la plateforme ACJM

Ce document décrit les mesures de sécurité en place. Il donne aussi la liste des actions à faire par les
responsables de l'association lors de la mise en ligne, puis régulièrement.

> Les mesures ci-dessous sont intégrées au code et couvertes par des tests automatisés. Elles ne remplacent
> pas un **test d'intrusion indépendant** avant une exploitation à grande échelle. Celui-ci est recommandé
> une fois le site en production, sur le domaine définitif.

## 1. Mesures en place

### Authentification et comptes

| Mesure | Détail |
|---|---|
| Mots de passe hachés | BCrypt, facteur de coût 12. Aucun mot de passe n'est stocké en clair, ni dans le code, ni dans les migrations. |
| Politique de mots de passe | 12 caractères au minimum et 3 types de caractères. Sont refusés : les mots de passe courants (`Motdepasse2026!`, `Azerty…`, `Bamako…`), ceux qui contiennent l'identifiant, et ceux de plus de 72 octets (limite de BCrypt). La politique s'applique aussi au compte administrateur initial. |
| Double authentification (2FA) | TOTP (RFC 6238), compatible Google/Microsoft Authenticator, FreeOTP, Aegis. Chaque utilisateur l'active depuis *Mon profil*. La clé est chiffrée en base (AES-256-GCM). Un code ne peut servir qu'une seule fois (protection contre le rejeu). Le QR code est généré dans le navigateur : la clé ne passe par aucun service tiers. |
| Anti-force brute | Le compte est bloqué 15 minutes après 5 échecs pour un même e-mail et une même IP, ou 5 échecs depuis une même IP. Il l'est aussi après **15 échecs sur un même compte, quelles que soient les IP**, ce qui protège contre les attaques distribuées. Les codes 2FA erronés comptent comme des échecs. |
| Adresse IP fiable | Les en-têtes `X-Forwarded-For` falsifiés par un attaquant sont ignorés. Seule est retenue l'adresse ajoutée par le proxy de l'hébergeur (voir §3). |
| Pas d'énumération des comptes | Le message (« Identifiants invalides ») et le temps de réponse sont identiques, que l'e-mail existe ou non. |
| Jetons de session | JWT signé (HMAC-SHA, secret de 32 octets minimum, l'application refuse de démarrer sans lui), valable 4 heures, émetteur vérifié. |
| Révocation immédiate | Chaque jeton porte un numéro de version. Les jetons existants deviennent aussitôt invalides lors d'un changement de mot de passe, d'une désactivation, d'un changement de rôle, d'une activation ou désactivation de la 2FA, ou d'une déconnexion. La déconnexion ferme les sessions sur tous les appareils. |
| Rôles | Les droits ADMIN et EDITOR sont vérifiés **côté serveur** sur chaque route. Toute route non déclarée est refusée par défaut. Le système empêche aussi de supprimer ou désactiver le dernier administrateur. |
| Journal d'audit | Sont enregistrés, avec l'adresse IP pour les connexions : connexions réussies et échouées, déconnexions, changements de mot de passe, activation et désactivation de la 2FA, création, modification et suppression de comptes, décisions sur les adhésions, purges de données. |

### Données saisies et fichiers

| Mesure | Détail |
|---|---|
| Injection SQL | Toutes les requêtes passent par JPA ou des requêtes paramétrées. Aucune concaténation SQL. |
| XSS (contenu riche) | Le HTML des articles est assaini côté serveur (OWASP Java HTML Sanitizer : liste blanche de balises, liens `javascript:` supprimés, `rel="noopener noreferrer"` imposé). Angular échappe le reste par défaut. |
| Validation | Toutes les entrées sont validées côté serveur (Bean Validation : formats, longueurs, listes de valeurs). |
| Téléversements | Le type réel est vérifié par la signature binaire du fichier (JPEG, PNG, GIF, WebP, MP4, PDF uniquement), pas seulement par l'extension. Les tailles sont limitées et les noms de fichiers sont aléatoires (UUID). Le SVG est refusé car il peut contenir du script. |
| Service des fichiers | Les fichiers sont servis avec les en-têtes `X-Content-Type-Options: nosniff` et `Content-Security-Policy: sandbox`. Les PDF sont proposés en téléchargement (`attachment`) et ne s'ouvrent pas dans le domaine de l'API. |
| Formulaires publics | Ils sont protégés par un champ piège anti-robot et limités à 5 envois par IP toutes les 10 minutes. Les limiteurs sont bornés en mémoire et ne peuvent pas être saturés. |
| Journaux | Les retours à la ligne sont neutralisés, ce qui empêche d'injecter de fausses lignes. Les erreurs internes n'exposent jamais de trace technique au visiteur. |

### En-têtes HTTP et navigateur

| En-tête | Site public | API |
|---|---|---|
| `Content-Security-Policy` | Stricte : scripts du site uniquement, aucun script en ligne, **Trusted Types** imposés, vidéos limitées à YouTube (nocookie) et Vimeo, connexions limitées à l'API | `default-src 'none'` |
| `Strict-Transport-Security` | 1 an, sous-domaines inclus | 1 an |
| `X-Frame-Options` / `frame-ancestors` | `DENY` (anti-clickjacking) | `DENY` |
| `X-Content-Type-Options` | `nosniff` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | idem |
| `Permissions-Policy` | caméra, micro, géolocalisation, paiement désactivés | idem |
| `Cross-Origin-Opener-Policy` | `same-origin` | `same-origin` |

CORS : l'API n'accepte que les origines du site, définies dans `CORS_ALLOWED_ORIGINS`.

### Infrastructure et chaîne logicielle

- Les secrets (`ACJM_JWT_SECRET`, `ACJM_DATA_KEY`, mot de passe de la base) ne viennent que des variables
  d'environnement. Le fichier `.env` est exclu de Git. Sur Render, les deux clés sont générées aléatoirement.
- La connexion à la base Aiven est chiffrée (TLS, `sslmode=require`).
- Le conteneur de l'API tourne avec un utilisateur non privilégié, sur une image JRE minimale.
- La documentation Swagger est désactivée en production (`API_DOCS_ENABLED=false`). Seul l'état de santé
  de l'actuator est exposé, sans détails.
- À chaque envoi de code, l'intégration continue exécute :
  - les tests de sécurité automatisés ;
  - `npm audit`, qui échoue si une vulnérabilité de gravité élevée est connue ;
  - Gitleaks, qui détecte les secrets commis par erreur.
- **Dependabot** propose chaque semaine les mises à jour de sécurité (Maven, npm, Docker, GitHub Actions).

### Données personnelles

- Les données des formulaires sont limitées au strict nécessaire. Les demandes d'adhésion recueillent
  un consentement explicite.
- **Une purge automatique a lieu chaque nuit.** Elle supprime les messages de contact traités ou archivés
  et les demandes d'adhésion refusées, une fois écoulée la durée de conservation réglée dans
  *Paramètres → Confidentialité* (24 mois par défaut). Les éléments en cours ne sont jamais supprimés.
- Les adresses e-mail privées (notifications) ne sont jamais exposées par l'API publique.

## 2. Liste de contrôle à la mise en ligne

1. Choisir un mot de passe administrateur robuste et l'indiquer dans `ACJM_ADMIN_PASSWORD`.
2. Après le premier démarrage, **supprimer `ACJM_ADMIN_PASSWORD`** des variables d'environnement de Render.
3. Se connecter, puis **activer la double authentification** (*Mon profil*) sur tous les comptes administrateurs.
4. Créer un **second compte administrateur** de secours, lui aussi avec la 2FA. Il permet de réinitialiser
   la 2FA d'un collègue qui a perdu son téléphone (*Utilisateurs → Modifier → Réinitialiser la double
   authentification*).
5. Vérifier l'adresse IP réelle (§3).
6. En cas de domaine personnalisé, mettre à jour :
   - `CORS_ALLOWED_ORIGINS` et `PUBLIC_SITE_URL` (API) ;
   - `ACJM_API_URL` (site) ;
   - l'adresse de l'API dans l'en-tête `Content-Security-Policy` de `render.yaml`.
7. Activer les **sauvegardes** de la base Aiven (incluses dans les offres payantes) ou exporter
   régulièrement avec `pg_dump`.
8. Activer l'**authentification à deux facteurs** sur les comptes GitHub, Render et Aiven eux-mêmes.

## 3. Adresse IP réelle des visiteurs

La limitation des tentatives repose sur l'adresse IP. Deux variables la configurent :

| Variable | Rôle |
|---|---|
| `TRUSTED_PROXY_HOPS` | Nombre de proxys de confiance devant l'API. Sur Render, `1` : on retient l'adresse ajoutée par le proxy de Render, la plus à droite dans `X-Forwarded-For`. Ce que le visiteur écrit lui-même dans l'en-tête est ignoré. |
| `CLIENT_IP_HEADER` | Facultatif. En-tête mono-valeur réécrit par un CDN, par exemple `CF-Connecting-IP` si vous placez Cloudflare devant le site. À n'utiliser que si ce CDN est réellement présent : sinon l'en-tête serait falsifiable. |

**Vérification** : après le déploiement, connectez-vous puis ouvrez *Journal d'activité*. L'entrée
`LOGIN_SUCCESS` doit afficher **votre** adresse IP publique (comparez avec un site comme « quelle est mon
IP »). Si toutes les connexions affichent une même adresse d'infrastructure, ajustez `TRUSTED_PROXY_HOPS`.
En cas de doute, demandez à l'assistance de Render comment elle renseigne `X-Forwarded-For`.

## 4. Bonnes pratiques d'exploitation

- Ne jamais partager un compte : un compte par personne, avec le rôle minimal (EDITOR par défaut).
- Désactiver sans délai le compte d'un membre qui quitte l'équipe : ses sessions sont coupées aussitôt.
- Consulter le journal d'activité chaque mois, en particulier les `LOGIN_FAILED` répétés.
- Accepter rapidement les pull requests de sécurité de Dependabot une fois l'intégration continue au vert.
- Ne jamais changer `ACJM_DATA_KEY` : la 2FA des comptes existants deviendrait illisible et devrait être
  réinitialisée. Changer `ACJM_JWT_SECRET` déconnecte simplement tout le monde.
- En cas de suspicion de compromission :
  1. changer les mots de passe concernés, ce qui révoque les sessions ;
  2. régénérer `ACJM_JWT_SECRET` ;
  3. changer le mot de passe de la base Aiven et mettre à jour `DATABASE_URL` ;
  4. consulter le journal d'activité.
