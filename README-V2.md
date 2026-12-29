# FayḍaReads V2.0 — base locale

Cette version est une première évolution du projet téléchargé. Elle ne doit pas être déployée avant vérification des politiques RLS et de l'administration historique.

## Démarrage sur ordinateur

1. Ouvrir le dossier du projet après extraction.
2. Installer Node.js compatible avec la version Next.js du projet, puis exécuter `npm ci`.
3. Exécuter `npm run dev` et ouvrir l’adresse indiquée dans le terminal.
4. Pour accéder aux contenus Supabase existants, remettre dans une copie locale du projet les variables de son propre fichier `.env.local` : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clé publique uniquement). Ne jamais mettre de clé service_role ou secrète dans une variable NEXT_PUBLIC, ni commiter .env.local.

La page d’accueil et la relecture locale sont utilisables sans identifiants. Le catalogue historique et le lecteur historique nécessitent le véritable projet Supabase. Pour le lien de connexion par e-mail, autoriser l’URL de redirection locale et la future URL de production dans Supabase Auth ; vérifier la livraison des e-mails. Ne jamais utiliser un lien de connexion de test en production.

## Fonctionnalités V2.0

- Nouvelle navigation adaptative : Accueil, Découvrir, Écrire, Bibliothèque, Profil.
- Catalogue Supabase existant séparé en patrimoine et communauté ; recherche en arabe, français, anglais et phonétique.
- Catalogue historique accessible à /catalogue, lecture existante à /read/[slug].
- Favoris et brouillons enregistrés sur l'appareil, pas encore synchronisés avec des comptes.
- Atelier d'écriture multichapitre, prévisualisation, sauvegarde et suppression locale de brouillon. Aucune publication publique depuis cet atelier.
- Connexion par lien e-mail Supabase Auth (à configurer et à tester sur le projet réel).
- Corpus fourni : 254 poèmes, 4 116 vers, conservés dans imports/corpus-diwan.json.
- /relecture : lecteur de relecture locale, accessible uniquement sous NODE_ENV=development. Recherche, choix du vers, taille arabe, phonétique, traduction française ou anglaise et reprise de position.
- Vérification structurelle : `node scripts/verify-corpus.mjs`.
- Fichier du corpus ignoré par Git pour éviter sa mise en ligne accidentelle. Conserver la copie privée ; contrôler les droits, la source et les traductions avant publication.
- Importateur historique : le texte arabe source reste inchangé et les vers générés sont marqués non vérifiés. Aucun import n’a été lancé.

## Avant le déploiement

1. Sauvegarder la base existante et utiliser un environnement de prévisualisation.
2. Vérifier le schéma Supabase, les règles RLS et les permissions des tables works, verses, verse_revisions et verse_comments. L'ancien formulaire d'administration repose encore sur des indications de rôle stockées côté navigateur ; ne pas l'utiliser comme preuve d'autorisation serveur.
3. Remplacer la gestion des rôles historique par une autorisation serveur fondée sur des comptes Supabase Auth vérifiés.
4. Constituer un import avec identifiants déterministes, contrôle des doublons par édition / incipit, rattachement confirmé à chaque Diwan et publication après relecture. Les 254 poèmes ne sont pas importés dans Supabase.
5. Mettre en place les tables et politiques de publication communautaire, chapitres, commentaires, abonnements, appréciations, notifications et profils publics. Aucun de ces éléments n'est faussement simulé comme enregistré sur le serveur.
6. Faire un test sur téléphone et ordinateur avec des comptes de test, puis créer une branche et une pull request avant de déployer.

## Vérifications locales

Types TypeScript et ESLint ciblés sur les nouveaux fichiers ; vérification de la structure JSON ; compilation Next.js avec des paramètres de test (sans connexion réelle à Supabase). Tests navigateur Chromium : navigation ordinateur et mobile (390 et 320 pixels), rédaction de deux chapitres, prévisualisation, persistance du brouillon après actualisation, relecture du corpus, changement de langue, passage au vers suivant et reprise après actualisation. Aucune erreur JavaScript observée pendant ces tests. Les tests de connexion et d’accès aux données réelles restent à réaliser. Aucun changement dans GitHub ou Vercel, aucune donnée de production modifiée.
