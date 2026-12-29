# FayḍaReads V2.1 — Communauté

Cette version ajoute une communauté originale à la bibliothèque existante. Le corpus de 254 poèmes reste inchangé et en relecture, sans nouvelle publication automatique.

## Installation de préproduction

1. Extraire ce ZIP, puis exécuter `npm ci` dans le répertoire du projet.
2. Utiliser un projet Supabase de test, pas celui de production. Configurer `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans `.env.local`. Ne jamais mettre de clé service_role dans le navigateur.
3. Vérifier l'authentification par lien e-mail et les URL de redirection autorisées (localhost pour le test, domaine du site pour la future production).
4. Dans le SQL Editor du projet de test, exécuter **une seule fois** `database/install-community-v2.1.sql`. Ce script transactionnel est additif : six nouvelles tables, fonctions, permissions et règles RLS ; il ne modifie pas les tables existantes.
5. Créer des comptes distincts (auteur, lecteur et modérateur). Pour désigner un modérateur, récupérer son véritable UUID dans Authentication → Users, puis exécuter manuellement depuis le SQL Editor administrateur :
   ```sql
   insert into public.fayda_moderators(user_id) values ('UUID_DU_MODERATEUR');
   ```
   Ne pas donner ce rôle à un compte non autorisé. Un modérateur ne peut pas approuver son propre texte.
6. Exécuter `npm run dev`. Ouvrir http://localhost:3000/communaute. Dans la bibliothèque, le menu et la carte Communauté ouvrent cet espace, et l'ancien atelier local peut transmettre ses brouillons au nouvel atelier sur demande.

## Parcours

- Connexion existante par e-mail, profil auteur avec pseudonyme et bio (adresse e-mail non affichée).
- Créer une œuvre en arabe, français, wolof ou anglais, ajouter des chapitres, prévisualiser, enregistrer en brouillon privé ; soumettre pour validation. Une fois soumise, l'œuvre est verrouillée jusqu'à la décision.
- Un modérateur distinct peut lire, accepter, renvoyer ou retirer une publication ; il ne peut pas réécrire l'œuvre. Les textes renvoyés peuvent être retravaillés. Les brouillons non soumis ne sont pas lisibles par les modérateurs.
- Les œuvres publiées sont visibles sans compte ; les comptes avec un profil peuvent apprécier, commenter, suivre un auteur. Le compte ne peut pas se suivre lui-même. Les listes d'abonnements sont privées ; les appréciations et commentaires sur les œuvres publiées sont publics.
- Les brouillons V2.0 restent sur l'appareil ; l'utilisateur peut les reprendre explicitement dans le nouvel atelier. Ils ne sont pas migrés automatiquement.

## Vérifications et limites

Le test `scripts/test-community-rls.mjs` utilise PostgreSQL embarqué via PGlite avec un schéma auth simulé. Pour le reproduire, dans un environnement de test séparé, installer `@electric-sql/pglite`, puis définir `PGLITE_MODULE` vers son fichier dist/index.js et exécuter le script avec Node. Les 27 assertions locales couvrent les droits et transitions, mais ne remplacent pas une recette avec Supabase Auth et PostgREST réels.

Avant mise en production : tester le parcours e-mail, le véritable projet Supabase, les appels API et les interactions avec trois comptes ; auditer également les permissions et l'ancienne interface AdminGuard héritée de V2.0 (elle ne remplace pas une protection serveur). Prévoir signalements, anti-spam, pagination et politique éditoriale avant l'ouverture à grande échelle. Le catalogue communautaire affiche les 100 dernières œuvres ; les commentaires apparaissent immédiatement et peuvent être supprimés par leur auteur ou les modérateurs. Les œuvres sont conservées en chapitres JSONB dans cette première version.

Aucun déploiement ni changement sur la base de production n'a été effectué. Effectuer une sauvegarde de la base et un test de préproduction avant toute installation réelle.
