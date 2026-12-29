# FaydaReads V3.6 — Vie communautaire

## Installation
Conserver le dossier .git et le fichier .env.local déjà configuré dans le projet Mac, puis copier les fichiers de cette archive. Le fichier .env.local fourni est un modèle vide : ne pas écraser les valeurs réelles. Ne jamais mettre le mot de passe administrateur ou une clé service_role dans les variables publiques.

Aucune migration SQL supplémentaire pour cette version. Elle réutilise les modules communautaires installés par les versions précédentes (notamment V2.7, V2.9, V3.0 et V3.4). Si un de ces modules manque, consulter les instructions d'installation correspondantes ; ne pas réexécuter toutes les migrations à l'aveugle.

## Nouveautés
- Abonnements : fil d'activité filtrable (œuvres/chapitres), recherche et liste des auteurs suivis. Les chapitres signalés proviennent des notifications existantes après l'abonnement ; dernier événement de chapitre par œuvre.
- Annuaire : recherche, tri et filtre des suivis. Mini-avatars avec initiales en mode économie de données. Profils publics avec thèmes et date de publication.
- Notifications : regroupement par date de Dakar, filtres de type et des non-lues, recherche. Marquage jusqu'au dernier événement visible ; actualisation au focus et toutes les minutes quand l'application est visible (pas de push).
- Discussions : tri, brouillon distinct par chapitre ou œuvre entière conservé en mémoire pendant la lecture. Les brouillons non envoyés ne sont pas conservés après fermeture de l'œuvre.
- Défis : filtres ouverts, à venir et terminés.

Les listes publiques, le fil et les notifications sont bornés par les RPC existantes (100 publications/notifications récentes ; statistiques du profil calculées sur les 100 œuvres chargées, et non un total exhaustif). Aucun historique éditorial privé ni graphe privé des abonnements n'est rendu public. Les contrôles de modération et les politiques RLS existantes restent en place.

## Déploiement
npm install
npm run build
git add .
git commit -m "FaydaReads V3.6 - Vie communautaire"
git push origin main

Vérifier le déploiement de production sur Vercel après l'envoi. Vérifier avec deux comptes : publier une œuvre validée, suivre l'auteur, publier un chapitre validé, recevoir l'activité, puis marquer les notifications lues.

## Vérifications locales
node scripts/test-social-v36.mjs
node scripts/test-community-relations.mjs
node scripts/test-reading-v35.mjs

Les fichiers de patrimoine, imports et migrations antérieurs sont conservés. Aucun changement de base de données réelle ni déploiement distant n'a été effectué.
