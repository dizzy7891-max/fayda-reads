# FaydaReads V9.9.5 — Lecteur patrimonial compact

Cette version reprend intégralement la V9.9.4. Elle ne modifie ni les textes ni les identifiants de lecture, ni les règles de publication, ni les données Supabase.

- Une navigation unique « Retour au sommaire » vers l'ouvrage lié ; pour un texte indépendant : retour au patrimoine.
- Suppression du grand encart avant le lecteur. Le titre de l'ouvrage et la rubrique publiée apparaissent en contexte compact.
- Le chapitre s'appuie sur le placement public de la base. Si la structure n'existe pas, les métadonnées historiques sont utilisées.
- Titre arabe, transcription latine correspondante lorsqu'elle est fournie par le corpus, auteur, puis commandes. Aucun texte phonétique inventé si les métadonnées ne correspondent pas.
- Les références sont consultables dans Plus → Source et édition. Les références distinctes du texte, de l'ouvrage et de la rubrique sont conservées à l'écran.
- Fonctionnalités de la V9.9.4 préservées : publication groupée, deux aperçus par ouvrage, contrôle éditorial.
- Progression, favoris, notes, traductions, réglages, mémorisation inchangés.

## Mise à jour
Conserver la configuration existante (notamment .env.local, .git, .vercel). Remplacer les fichiers du projet par ceux de cette archive. Aucune nouvelle migration SQL si la V9.9.4 est déjà installée.
```bash
npm install
npm run build
```
Déployer ensuite avec le flux Git/Vercel habituel, ou `npx vercel --prod` depuis le projet déjà associé à Vercel.

## Tests locaux
```bash
node scripts/test-v995.mjs
node scripts/test-v993.mjs
node scripts/test-v991.mjs
node scripts/test-reading.mjs
```
Les tests de transcription utilisent les incipits fournis par le corpus, comme dans l'import hiérarchique de Taysīr. Le déploiement réel et l'affichage sur iPhone restent à vérifier dans l'environnement de production.
