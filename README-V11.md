# FaydaReads V11 — Transmission

Refonte graphique de V10.8.1 : indigo #272D50, cuivre #DDA781, parchemin #F1ECE4,
ardoise #6E789B. Logo vectoriel original ف et livre ouvert, déclinaisons et icônes PWA,
typographies Lora, Inter, Amiri. Charte autonome : brand/charte.html.
Les titres des couvertures restent bilingues ; les huit teintes sont déterminées
par identifiant (les choix des auteurs conservent leurs clés). Les illustrations
personnalisées restent prioritaires. Accueil compact, navigation par chapitres,
recommandations et lecteur papier/parchemin/nuit. Les pages hors connexion sont
également harmonisées ; le cache de ressources statiques change de version.
Le nom du cache des données, les clés de progression et les identifiants restent inchangés.

## Déploiement (mise à jour V10.8.1)
1. Sauvegarder le dossier actuel et conserver .env.local, .git, .vercel.
2. Extraire le ZIP et copier le contenu du dossier FaydaReads-V11 sur le projet existant.
3. Dans ce dossier, exécuter `npm ci`, `npm run build`, puis `npx vercel --prod` (ou pipeline Git habituel).
4. Contrôler la page d'accueil, Al-Jamiu, les Diwans et la reprise de lecture.
Aucun SQL à exécuter ou ouvrage à réimporter pour cette refonte.
L'icône iOS déjà installée peut demeurer en cache ; si nécessaire, mettre à jour
le raccourci ajouté à l'écran d'accueil, après avoir vérifié la sauvegarde des lectures.

Les logos SVG du dossier brand/logos ont un symbole en tracés et un mot-symbole
en texte éditable (Lora ou police locale de remplacement).

## Vérifications
Compilation Next.js de production et TypeScript. Tests existants : marque,
cache PWA, lecture et citation, studio auteur, V10.7, V10.8 et V10.8.1.
Navigateur Chromium avec données simulées (143 textes), tailles 320, 390 et 1440 px :
carrousels, sommaire, navigation, pagination, recherche globale, reprise et largeur.
Aucune donnée de production n'a été utilisée ou modifiée.
