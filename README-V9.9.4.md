# FaydaReads V9.9.4 — Publication groupée et accueil par ouvrage

- Administration → Ouvrages → choisir un ouvrage → Publier tout l’ouvrage.
- Administrateur principal uniquement, confirmation explicite, droits vérifiés côté base. Les brouillons et textes à relire sont validés puis publiés en une transaction, avec leurs rubriques. Les textes déjà publiés restent inchangés. Un texte à corriger ou retiré bloque toute l’opération. Les journaux et textes arabes d’origine sont conservés.
- Accueil : deux textes publiés au maximum par ouvrage, dans leur ordre de lecture, avec un accès « Voir l’ouvrage ». Jusqu’à six groupes dans l’aperçu léger ; « Tout voir » donne accès à l’ensemble du patrimoine. Les œuvres autonomes restent disponibles.
- Couvertures : arabe et transcription du premier hémistiche disponible dans le texte publié, sans inventer de transcription si elle manque. Le texte original et les traductions ne changent pas.
- L'ancien rail « Recueils et ouvrages » de l'accueil est remplacé par les liens dédiés au-dessous des aperçus pour éviter les doublons.

## Installation
1. Sauvegarder la base Supabase et tester sur une copie. Appliquer dans SQL Editor le nouveau fichier `database/install-library-v9.9.4.sql` après les migrations V9.9 et V9.9.2. Le script ne publie aucun texte lors de son installation.
2. Décompresser les fichiers dans le projet existant, sans supprimer .git ni .env.local. Conserver les variables d'environnement Vercel.
3. Dans le terminal du projet : `npm install` puis `npm run build`.
4. Pousser vers GitHub (branche de production configurée sur Vercel) puis vérifier le déploiement. Si le projet est lié à Vercel CLI, `vercel --prod` est une alternative.
5. Vérifier la publication dans une session administrateur, puis le résultat sans connexion. Contrôler les textes, leur édition et les droits de diffusion avant de publier.

Le test SQL est dans `scripts/test-v994-rls.mjs` (PGlite, avec PGLITE_MODULE pointant vers le module installé dans l'environnement de test).
