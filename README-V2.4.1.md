# V2.4.1 — Correctif de configuration Supabase

Le projet peut démarrer et afficher ses pages sans configuration Supabase, en mode aperçu local. Les données distantes (catalogue, connexion, modération et administration) ne sont pas simulées et restent indisponibles tant que le projet n'est pas configuré.

1. Copier .env.example sous le nom .env.local, à la racine du projet (à côté de package.json).
2. Dans le tableau de bord Supabase du bon projet, récupérer l'URL du projet et sa clé publique publishable/anon. Remplir les deux variables. Ne jamais saisir de clé secrète ou service_role dans une variable NEXT_PUBLIC ; elle serait intégrée au bundle navigateur.
3. Arrêter puis relancer npm run dev. Sur Vercel, configurer ces mêmes variables avant une nouvelle compilation. Voir https://nextjs.org/docs/app/guides/environment-variables et https://supabase.com/docs/reference/javascript/initializing.
4. Si les modules V2.1, V2.2 et V2.4 ne sont pas encore installés, suivre leurs guides sur un projet de test avant toute migration réelle. Cette V2.4.1 ne modifie pas le SQL, les données ni la production.

Correctif technique : initialisation paresseuse, validation de l'URL, message de configuration sur le catalogue historique et traitement des erreurs réseau. Avec des variables absentes ou manifestement invalides, aucun client Supabase n'est créé ni requête envoyée. Une clé réelle mais incorrecte sera refusée par Supabase.

Tests : node --experimental-strip-types scripts/test-config.mjs (8 cas). Compilation Next.js sans aucune variable Supabase. Recette navigateur des routes publiques et administration sans configuration.
