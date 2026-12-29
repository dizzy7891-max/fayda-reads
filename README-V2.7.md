# FayḍaReads V2.7 — La communauté littéraire

## Installation
1. Sauvegarde la base et vérifie que V2.1, V2.2, V2.4 et V2.6 sont installées sur ton projet de test.
2. Exécute une seule fois `database/install-social-v2.7.sql` dans Supabase > SQL Editor (pas de modification de production effectuée par cette livraison). La nouvelle table possède des permissions explicites et RLS ; vérifier les paramètres d'exposition de la Data API si nécessaire.
3. Décompresse le ZIP et ouvre le dossier dans VS Code. Le fichier `.env.local` est inclus, sans aucune clé réelle. Renseigne l'URL et la clé publique anon/publishable ; jamais de clé service_role/secrète. Le fichier reste ignoré par Git.
4. `npm install` puis `npm run dev`. Redémarre après édition de .env.local.

## Interface
- Communauté → Découvrir : suggestions explicables, auteurs et œuvres populaires calculées d'après les interactions réelles. Les œuvres enregistrées sont exclues des recommandations ; les auteurs suivis et catégories enregistrées sont privilégiés, sinon des nouveautés/populaires sont proposées. Aucune IA ni mesure de popularité fictive. Le classement existant est conservé.
- Auteurs : annuaire des comptes ayant au moins une publication, recherche par nom (100 résultats max), profil public partageable via /communaute?auteur=UUID, liste des dernières publications (100 max) et bouton de suivi. Pas de publication des listes privées de lecteurs suivis.
- Abonnements : fil chronologique des 100 dernières publications des auteurs suivis, requête privée indépendante du catalogue général.
- Notifications : compteur des événements non lus (100 derniers événements), synchronisé à l'ouverture/changement d'onglet et au marquage comme lu ; pas de notifications push ni de temps réel continu. Les éléments existants (commentaires, appréciations, décisions, publications suivies) sont conservés.
- Défis : Administration → Défis → titre, consigne, début et fin (heure de Dakar). Le défi est public dès sa création, la participation n'est ouverte que dans l'intervalle fixé et si non clôturé. Un seul texte par auteur/défi. La participation ouvre l'atelier, où elle peut être enregistrée en brouillon ou soumise. Un modérateur distinct doit publier. Un brouillon lié reste modifiable après clôture, mais il ne peut plus être soumis comme participation ; l'auteur peut choisir Écrire hors défi. Les textes soumis à temps peuvent être validés après clôture. Une clôture est définitive ; le titre/la consigne sont figés après création. Aucun prix, classement de gagnants ni défi fictif préchargé.
- L'écran Défis affiche jusqu'à 100 défis et 100 participations publiées par défi ; les contenus non publiés sont visibles uniquement à leur auteur et aux modérateurs autorisés par les politiques antérieures.

## Vérifications
- 113 assertions cumulées sur base locale PostgreSQL compatible (PGlite) : `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-social-rls.mjs`.
- Source des 254 poèmes inchangée ; aucune publication ni modification sur le vrai projet.
- Vérifier Supabase Auth et Data API sur le projet de préproduction avant de migrer la production. Les clés ne sont jamais incluses.

- Compilation Next.js et lint ciblé réussis. Tests navigateur avec API simulée : suggestions, annuaire, abonnement, profil public, participation au défi, soumission, notifications et affichage mobile.
