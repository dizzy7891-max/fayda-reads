# FaydaReads V10.8 — Carrousels de chapitres
Sur l'accueil, les ouvrages structurés (hors les volumes de Dawâwîn as-Sitta, qui conservent leur présentation) affichent leurs chapitres principaux publiés et contenant des textes publics. Les sous-chapitres et textes restent dans le sommaire. Al-Jamiu dispose de titres courts bilingues tirés de la hiérarchie fournie ; les titres complets restent dans le sommaire et l'intitulé accessible. Un lien ouvre l'ouvrage complet et chaque carte ouvre son sommaire filtré. Une erreur de chargement de la structure laisse accessible la couverture de l'ouvrage entier.

## Mise en ligne
- Sauvegarder le projet actuel. Reporter les fichiers du ZIP dans le projet existant sans écraser .env.local, .git ni .vercel.
- Aucune nouvelle migration SQL si les versions V10.7 et V10.7.1 sont déjà installées. Aucun réimport de texte.
- À la racine du projet : npm ci, npm run build, puis npx vercel --prod (ou le pipeline Git habituel).
- Après déploiement, contrôler le carrousel Al-Jamiu et ses liens sur le vrai catalogue. Seuls les chapitres publiés contenant au moins un texte publié apparaissent ; un texte sans classement confirmé n'est pas promu en chapitre.

## Tests
node scripts/test-v108.mjs : sept chapitres, 197 textes fictifs représentant les effectifs de la hiérarchie, navigation, exclusions, compatibilité Diwan et repli. Tests précédents V10.7 et V10.7.1 également exécutés.
Aucune modification de la base de production, des identifiants, des textes, des favoris ou de la progression.
