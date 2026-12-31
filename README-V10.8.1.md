# FaydaReads V10.8.1 — Sommaire compact
Cette maintenance remplace la longue liste du sommaire public des ouvrages par une table des matières hiérarchique. Un seul chemin est ouvert par défaut (celui du chapitre ciblé, ou de la dernière lecture si elle existe). Les titres et positions éditoriales sont conservés. Les titres courts bilingues existants d'Al-Jamiu sont réutilisés, avec le titre complet dans la rubrique ouverte.

- Tous les chapitres contenant des textes publiés restent accessibles, y compris les groupes sans classement structuré.
- Chaque rubrique ouverte affiche 12 textes par page ; le bouton Tout déplier affiche volontairement tous les textes. Tout replier retrouve le sommaire compact.
- La recherche arabe et phonétique porte sur le sommaire entier, même lorsque des chapitres sont repliés. Effacer la recherche retrouve l'arborescence.
- Le dernier texte consulté est identifié et sa rubrique/page est ouverte lors du retour à l'ouvrage.
- La présentation en haut de page est réduite et les carrousels d'accueil V10.8 restent en place.

## Installation
Sauvegarder le projet existant, extraire cette version par-dessus les fichiers du projet (conserver .env.local, .git et .vercel). Aucune nouvelle migration SQL depuis V10.8 ; pas de réimport. Exécuter npm ci, npm run build, puis npx vercel --prod ou le pipeline Git habituel. Contrôler les véritables données après déploiement.

## Vérification
node scripts/test-v1081.mjs (143 textes simulés : structure, pagination, recherche globale, reprise, groupes sans classement).
node scripts/test-v108.mjs (régression des carrousels). Aucune modification de la base, des textes, des identifiants ou des progressions.
