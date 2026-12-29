# FayḍaReads V2.9 — Discussions et clubs de lecture

## Installation manuelle
Aucune action sur Supabase, GitHub ni Vercel n'a été effectuée pour cette livraison.
1. Sauvegarde ta base. Vérifie sur une base de préproduction que V2.1, V2.2, V2.4, V2.6, V2.7 et V2.8 sont déjà installées.
2. Exécute une seule fois `database/install-clubs-v2.9.sql` dans SQL Editor. Le script est transactionnel ; il conserve toutes les anciennes données et ajoute deux tables et deux colonnes facultatives. Les permissions explicites et RLS sont incluses ; vérifier l'exposition des tables dans la Data API.
3. Ouvre le projet dans VS Code et remplis `.env.local`. Ne mets jamais de clé service_role ou sb_secret_ dans une variable NEXT_PUBLIC. Lance `npm install` puis `npm run dev` (ou redémarre le serveur existant).
4. Teste avec un visiteur, un lecteur connecté avec profil et un modérateur distinct avant de mettre en production.

## Discussions par chapitre
Dans une œuvre communautaire publiée, le lecteur affiche les discussions du chapitre actuellement consulté. « Œuvre entière » permet de consulter et publier les réflexions générales, y compris tous les commentaires existants avant V2.9. « Tous les commentaires » affiche les 100 derniers commentaires de l'œuvre avec leur contexte, sans formulaire de publication. Les autres vues affichent les 100 derniers de leur catégorie. Les commentaires restent publics tant que l'œuvre l'est ; ils peuvent être signalés ou retirés par leur auteur/modération. Les notifications existantes et classements continuent d'utiliser les commentaires. Un commentaire par chapitre est lié à la date de publication : si une œuvre est retirée, révisée et republiée, les commentaires liés à l'ancienne édition restent dans « Tous les commentaires » avec la mention édition précédente. Ils ne sont pas réaffectés automatiquement à un chapitre qui aurait changé.

## Clubs
Communauté > Clubs. Un modérateur existant peut ouvrir « Créer un club de lecture », choisir une œuvre déjà publiée (dans les 100 dernières du catalogue) et saisir un titre et une consigne. Les lecteurs ayant un profil peuvent rejoindre ou quitter le club, voir « Mes clubs » et ouvrir l'œuvre. Les clubs sont visibles tant que leur œuvre est publiée ; si elle est retirée, les membres peuvent toujours quitter depuis leur liste privée. La clôture définitive est réservée aux modérateurs ; un club clôturé reste consultable si l'œuvre est publique et ne reçoit plus de membres. Aucun classement ni club fictif n'est injecté. Le club renvoie aux discussions PUBLIQUES de l'œuvre : aucun chat privé, aucune messagerie, aucun annuaire public des membres. Une adhésion n'est visible que par le compte concerné. Le catalogue présente au plus 100 clubs récents. Les adhésions non présentes dans le catalogue peuvent être quittées sans révéler les données de l'œuvre retirée.

## Vérifications
- 150 assertions cumulées sur une base PostgreSQL compatible locale PGlite, dont 27 sur le module V2.9 ; aucun accès au projet réel.
- Commande de reproduction : `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-clubs-rls.mjs`.
- Les fonctions de récitation, mémorisation, lecture hors connexion, abonnements, notifications, recommandations, cartes et corpus restent celles des versions précédentes.
- Compilation Next.js, contrôle TypeScript et lint ciblé réussis.
- Parcours Chromium mobile à API simulée réussi : clubs (création, adhésion, départ, clôture), discussions par chapitre et générales, absence de débordement horizontal.
- Le corpus original reste identique (254 poèmes, 4 116 vers). Certaines traductions et phonétiques restent à compléter et trois numérotations sources à vérifier.
