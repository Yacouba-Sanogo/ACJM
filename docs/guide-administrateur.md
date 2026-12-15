# Guide administrateur — Back-office ACJM

Ce guide s'adresse aux membres de l'ACJM chargés de faire vivre le site.

## 1. Connexion

- Adresse : **`https://<votre-site>/admin`** (lien « Espace administration » en bas de chaque page).
- Après 5 tentatives échouées, la connexion est bloquée 15 minutes (protection contre les attaques).
- La session expire automatiquement (8 h par défaut) et se ferme à la fermeture de l'onglet.
- Changez votre mot de passe dans **Mon profil** (10 caractères minimum). Ne le partagez jamais.

## 2. Rôles

| Action | Éditeur | Administrateur |
|---|:---:|:---:|
| Créer, modifier, publier, archiver articles, projets, activités | ✔ | ✔ |
| Missions, partenaires, catégories, médiathèque | ✔ | ✔ |
| Traiter les messages de contact | ✔ | ✔ |
| **Supprimer** définitivement un élément | | ✔ |
| Demandes d'adhésion (données personnelles) | | ✔ |
| Utilisateurs, paramètres du site, journal d'activité | | ✔ |

Le dernier administrateur actif ne peut être ni désactivé ni supprimé.

## 3. Publier un contenu

Articles (Actualités), Projets et Activités suivent le même cycle :

- **Brouillon** : visible uniquement dans le back-office ;
- **Publié** : visible sur le site, daté automatiquement ;
- **Archivé** : retiré du site mais conservé.

Étapes :

1. Menu **Articles / Projets / Activités → Nouveau**.
2. Saisissez le titre (obligatoire), un résumé court (affiché dans les listes et les partages), puis le contenu avec l'éditeur (titres, gras, listes, liens, citations).
3. Ajoutez une **image de couverture** et, si besoin, des photos associées (elles s'affichent en galerie sur la page).
4. Optionnel : l'adresse (slug) est générée automatiquement à partir du titre ; les champs SEO améliorent le référencement.
5. Cliquez sur **Publier**, ou **Enregistrer le brouillon** pour finir plus tard.

Une **activité** demande une date (elle apparaît dans « À venir » puis dans les activités passées) et peut être rattachée à un projet. Un **projet** possède un état (À venir, En cours, Terminé) et peut être **mis en avant** sur l'accueil.

## 4. Médiathèque

- Formats acceptés : JPG, PNG, WebP, GIF (8 Mo max.), MP4, WebM (25 Mo max.), PDF.
- Les fichiers sont enregistrés dans la base de données : pensez à **réduire la taille des photos** avant l'envoi
  (une photo de moins de 1 Mo suffit pour le web) et préférez **YouTube** pour les vidéos (ajout par lien).
- Le **texte alternatif est obligatoire** pour les images : décrivez ce que montre la photo (accessibilité, référencement).
- Cochez « Afficher dans la galerie publique » pour qu'une photo apparaisse dans la page Galerie.
- Vidéos YouTube, Vimeo ou Facebook : utilisez « Ajouter une vidéo en ligne » avec le lien de la vidéo.
- ⚠️ Ne téléversez que des photos dont l'ACJM détient les droits, avec l'accord des personnes photographiées (en particulier pour les mineurs).

## 5. Messages de contact

Chaque message reçoit une référence (`MSG-AAAA-XXXXXX`). Ouvrez-le, puis :

- passez-le **En cours** / **Traité** / **Archivé** ;
- ajoutez une **note interne** (jamais visible par l'expéditeur) ;
- **Répondre** ouvre votre messagerie avec l'objet et la référence pré-remplis.

## 6. Demandes d'adhésion (administrateurs)

Chaque demande (`ADH-AAAA-XXXXXX`) affiche les coordonnées, la motivation et la date du consentement. Choisissez une décision :

- **Accepter**, **Demander un complément** ou **Refuser**, avec une note interne.

Toutes les décisions sont conservées dans l'**historique** (date, auteur, note). Une même adresse e-mail ne peut pas déposer une nouvelle demande tant qu'une demande est en cours. Recontactez le candidat par e-mail ou téléphone pour l'informer de la décision.

## 7. Paramètres du site (administrateurs)

Menu **Paramètres** : identité, mission, vision, valeurs, historique, coordonnées, réseaux sociaux, chiffres clés, image d'accueil.

- Un champ vide est **masqué** sur le site (aucune information inventée n'est affichée).
- Ne saisissez que des coordonnées et des chiffres **officiels et vérifiés**.

## 8. Bonnes pratiques

- Relisez avant de publier ; préférez un brouillon en cas de doute.
- Archivez plutôt que supprimer : l'archivage est réversible.
- Désactivez immédiatement le compte d'un membre qui quitte l'équipe.
- Consultez régulièrement le **Journal d'activité** (connexions, publications, suppressions).
