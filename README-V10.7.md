# FaydaReads V10.7 — V10.4 à V10.7 cumulées

Mise à jour additive de V10.3. Conserve les données, identifiants, hiérarchie des ouvrages, textes sources, anciens JSON, comptes, rôles, fonctions de publication groupée, validation principale, retrait/restauration et suppression. Aucun changement de données en production.

## V10.4 — Récitations
- Écouter un vers minuté, répéter un vers ou une série contiguë de passages 2, 3, 5 ou 10 fois, régler la vitesse et arrêter la répétition.
- Suivi synchronisé facultatif, sans marquage comme lu ; un autre lecteur audio interrompt la récitation. En mode mémorisation le lecteur est masqué afin de préserver l'exercice.
- Les séries nécessitent un minutage existant pour chacun des passages. Aucun audio ni minutage ajouté artificiellement.

## V10.5 — Apprentissage
- Séance guidée pour les passages arrivés à échéance : objectif du jour ou jusqu'à 10 passages, indice, réponse facultative, révélation et autoévaluation.
- Réutilise les échéances et la synchronisation volontaire existantes ; aucune évaluation automatique et aucune modification de la progression de lecture.
- Les passages proviennent des sources publiques et nécessitent une connexion pour la séance guidée. Les données restent locales sauf synchronisation volontaire existante. Pas de notifications push.

## V10.6 — Découverte
- Classement des lectures volontaires sur 7/30 jours, filtres par recueil et recherche dans les 100 premiers résultats ; nouveautés des ouvrages, recommandations personnalisées existantes et sélection éditoriale.
- Les lectures sont dédupliquées par compte, texte et jour. Seuil de 3 comptes distincts, consentement requis, retrait des textes/ouvrages respecté. Les événements privés ne sont jamais retournés.
- Si la migration V10.7 manque, retour au classement V10.0 sur 30 jours avec indication explicite.

## V10.7 — Communauté
- Import JSON des brouillons de l'atelier, sans identité ni statut importés ; confirmation avant remplacement d'une copie automatique.
- Checklist avant soumission, contrôle des limites, fil filtrable par abonnements, tri et pagination par lots de 100. Les filtres s'appliquent aux résultats chargés. Les contenus soumis restent soumis au contrôle administratif existant.

## Installation
1. Sauvegarder la base et le projet. Prérequis : migrations V10.0 et précédentes déjà installées. Si V10.3 n'est pas installée, le script cumulatif inclut également sa recherche.
2. Supabase → SQL Editor → New query : exécuter `database/install-v10.7-cumulative.sql`. Le script est réexécutable ; il ajoute/remplace des fonctions de lecture sans modifier les données existantes. Ne pas réexécuter toutes les anciennes migrations.
3. Superposer les fichiers du ZIP au dossier actuel du projet en conservant `.env.local`, `.git`, `.vercel` et les secrets/configurations. Ne pas créer un nouveau projet Vercel.
4. Dans le dossier du projet : `npm install`, `npm run build`, puis `npx vercel --prod` (ou pipeline Git existant). Aucune réimportation d'œuvres nécessaire.
5. Vérifier sur la production : accès public, délais des recherches, audio réel et minutage, droits de modération, résultats des lectures consenties et suppression/retrait.

## Tests
Tests autonomes : `node scripts/test-v107.mjs`, `node scripts/test-v103.mjs`, `node scripts/test-learning.mjs`.
Test SQL local : `node scripts/test-discovery-v107-local.mjs` (nécessite le paquet de développement @electric-sql/pglite, non inclus dans les dépendances de production).
Les essais SQL utilisent une base simulée et ne constituent pas une validation des droits, données ou performances de la base réelle. Aucun déploiement effectué.

Contrôles effectués : compilation Next.js production et TypeScript réussies ; tests V10.7, V10.3 et apprentissage réussis ; SQL vérifié sous PGlite (7/30 jours, consentement, seuil, retrait, accès anonyme et authentifié, réinstallation).
