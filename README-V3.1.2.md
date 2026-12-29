# FaydaReads V3.1.2 — Correctif communautaire

Corrige l'erreur PostgREST PGRST201 (HTTP 300) : plusieurs relations existent entre fayda_stories et fayda_profiles, notamment via les favoris et les mentions J'aime. Les requêtes de lecture de l'auteur désignent maintenant explicitement la clé étrangère fayda_stories_author_id_fkey.

Fichiers corrigés : lib/catalogue.ts, lib/public-reading.ts, components/Challenges.tsx, components/CommunityHub.tsx.

Aucune migration SQL supplémentaire. Le schéma, les données du corpus et les paramètres Supabase restent inchangés. Le fichier .env.local fourni est un modèle vide ; conserver les valeurs de son propre projet et ne jamais les publier sur GitHub.

Vérifications : test statique scripts/test-community-relations.mjs réussi ; build de production Next.js et TypeScript réussis avec des variables de test. Le fonctionnement en production doit être confirmé après déploiement avec la base réelle.

Pour appliquer uniquement le correctif à un projet existant, remplacer les quatre fichiers ci-dessus, conserver .git et .env.local, lancer npm run build, puis faire un commit et push vers main.
