# FaydaReads V4.0-RC2 — Identité visuelle et design system

Base : V4.0-RC1. Pas de changement de base de données, de contenu des textes ou de règles de publication.

## Nouveautés
- Palette partagée forêt, vert profond, or, ivoire, sauge, encre. Typographies Inter, Lora et Amiri. La police Lora est chargée via next/font comme les deux autres.
- Nom numérique simplifié FaydaReads ; le nom spirituel Fayḍa reste dans les textes.
- Symbole arabe vectorisé à partir d'un glyphe Noto Naskh Arabic, mot-symbole Inter vectorisé. Favicon, PWA et icônes adaptés, y compris la variante maskable.
- Charte graphique consultable offline dans `brand/charte.html` (avec le dossier brand complet). Quatre logos vectoriels et deux modèles carrés sociaux modifiables. Les modèles ne contiennent pas de citations réelles. Les polices du guide HTML utilisent les polices locales ou leur fallback.
- Couvertures par origine : vert pour le patrimoine validé, terre pour les archives, bleu ou olive pour les écrits communautaires. Les choix explicites de couverture sont conservés. Le badge d'origine reste affiché.
- Lecture nuit étendue à l'environnement du lecteur, pas un thème sombre global sur l'ensemble du site.
- Version de la checklist de lancement : RC2, donc les validations manuelles doivent être confirmées à nouveau.

## Installation
Conserver .git et le contenu du .env.local actuel. Copier le projet, `npm install`, `npm run build` puis publier via GitHub/Vercel. Aucun nouveau SQL si RC1 est installé. Ne pas rejouer de migrations au hasard.
Tests locaux : `node --experimental-strip-types scripts/test-brand-v402.mjs` et `node --experimental-strip-types scripts/test-launch-v40.mjs`.
Vérification de la base réelle, bêta et disponibilité juridique de la marque non effectuées.
