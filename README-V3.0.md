# FayḍaReads V3.0 — Atelier d'auteur et publication progressive

## Installation manuelle
Aucun accès à Supabase réel, GitHub ni Vercel n'a été effectué.
1. Sauvegarde la base et teste d'abord sur une base de préproduction avec V2.1, V2.2, V2.4, V2.6, V2.7, V2.8 et V2.9 déjà installées.
2. Dans SQL Editor, exécute une seule fois `database/install-author-v3.0.sql`. Le script transactionnel ajoute des métadonnées et une table privée de préparation de chapitres. Il adapte le trigger de transition existant : une œuvre publiée ne peut être prolongée que par un chapitre préalablement validé, sans modification de ses chapitres antérieurs. Vérifier la Data API et les permissions après installation.
3. Ouvre le dossier dans VS Code, renseigne `.env.local` (URL Supabase et clé publique anon/publishable uniquement). Lance `npm install`, puis `npm run dev`. Redémarre le serveur si tu as modifié les variables d'environnement.

## Espace auteur
- Communauté > Mes œuvres : compteurs et filtres (toutes, brouillons, en validation, publiées, à corriger), atelier avec nombre de mots et choix parmi quatre thèmes de couverture, plus le mode automatique. La couverture publique utilise le thème choisi, pas une photo téléchargée. Les titres et textes sont conservés tels que saisis.
- En cours d'écriture d'une œuvre, une copie automatique est enregistrée sur cet appareil environ 700 ms après la dernière modification. Une seule copie par compte et navigateur. Après un rechargement ou une fermeture, « Reprendre le brouillon automatique » permet de la retrouver. Une sauvegarde réussie vers le compte supprime cette copie. Il ne s'agit pas d'une synchronisation automatique vers le serveur ; utilise « Enregistrer le brouillon » pour cela. Sur un appareil partagé, efface la copie locale avant de te déconnecter. Une nouvelle édition remplace la copie précédente. Pour une œuvre existante, une version serveur modifiée entretemps bloque l'enregistrement, afin de ne pas écraser les changements.
- Les brouillons de chapitres à paraître sont enregistrés manuellement par leur propre bouton ; pas de sauvegarde automatique pour eux.

## Publication progressive
- Après publication initiale d'une œuvre communautaire, ouvre « Chapitres à paraître », choisis une œuvre et écris le prochain chapitre. Maximum existant de 30 chapitres par œuvre ; une seule préparation active à la fois. Les œuvres liées à un défi ne sont pas prolongées par cette fonction. Cette fonctionnalité ne modifie pas les textes patrimoniaux.
- Tu peux enregistrer en brouillon, choisir une date souhaitée (heure de Dakar, UTC), puis soumettre. Le contenu reste privé et ne peut être lu que par son auteur et les modérateurs autorisés après soumission.
- Un modérateur distinct ouvre Communauté > Modération > Chapitres à valider et publier, puis « Lire le chapitre » ; il valide ou renvoie à l'auteur. Une validation ne publie rien. Le modérateur clique ensuite sur « Publier le chapitre », à la date prévue ou après. La base bloque une publication anticipée, même si l'interface est contournée. **Aucun cron, aucune publication automatique : la date est une échéance minimale.**
- Le chapitre approuvé est ajouté atomiquement à la suite de l'œuvre. Les chapitres antérieurs et leur date d'édition restent intacts ; les commentaires qui s'y rapportent sont préservés. En cas de retrait/réédition de l'œuvre entretemps, la publication du chapitre préparé est bloquée : faire rejeter la préparation, puis la supprimer et en créer une nouvelle à partir de l'édition actuelle.
- Les lecteurs abonnés à l'auteur peuvent voir une notification du dernier chapitre publié après leur abonnement. Pas de push ni d'historique exhaustif de tous les chapitres via ces notifications. Les versions téléchargées hors ligne ne se mettent pas à jour automatiquement (retéléchargement volontaire).

## Statistiques
Dans Statistiques, l'espace auteur affiche les interactions existantes et les commentaires par chapitre de l'édition actuelle (jusqu'à 1 000 chapitres). Il n'invente pas de vues, ni d'audience unique ou de temps de lecture. La liste des chapitres à préparer et à modérer est limitée aux 100 dernières entrées correspondantes.

## Tests
- 178 assertions cumulées sur PostgreSQL compatible local (PGlite) : `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-author-rls.mjs`. 
- 14 checks de couverture, mots, dates et stockage local : `node scripts/test-author-studio.mjs`.
- Corpus original inchangé : 254 poèmes et 4 116 vers. Traductions et phonétiques manquantes précédemment signalées non inventées.
- Compilation Next.js, contrôle TypeScript et lint ciblé réussis.
- Parcours Chromium mobile avec une API simulée : récupération du brouillon après rechargement, couverture, soumission privée, validation par un modérateur distinct, publication et lecture du chapitre.
