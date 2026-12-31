# FaydaReads V9.9.6 — Lecture continue des recueils

Cette version reprend V9.9.5, sans nouvelle migration SQL.

- La fiche d'un ouvrage propose de reprendre le dernier texte consulté sur l'appareil, ou de recommencer au premier passage du premier texte publié.
- Le sommaire et le lecteur utilisent la même séquence déterministe : arborescence publiée, puis position des textes dans chaque rubrique. Sans structure, le regroupement historique est conservé.
- Le dernier passage d'un texte propose de lire le suivant, y compris lorsque la rubrique change. Les flèches restent des actions de navigation, sans marquer le texte comme lu. Le bouton central conserve son comportement de marquage volontaire.
- Plus → Dans cet ouvrage permet d'atteindre le texte précédent ou suivant à tout moment.
- Au dernier texte publié, retour au sommaire. Aucun brouillon ni texte retiré n'est recherché ; l'index est chargé avec le client Supabase anonyme et uniquement depuis les données publiques. Si le chargement de l'index échoue, aucune suite n'est devinée.
- La progression existante demeure enregistrée texte par texte ; reprendre un ouvrage ne crée pas de nouveau stockage et ne réinitialise pas les passages lus. Les préférences, notes, favoris, traductions et textes d'origine sont conservés.

## Installation
Remplacer les fichiers dans le projet existant, en conservant .env.local, .git et .vercel.
```bash
npm install
npm run build
```
Déployer par Git/Vercel ou `npx vercel --prod` si le dossier est déjà associé au projet.

## Vérifications
`node scripts/test-v996.mjs`, `node scripts/test-library-v51.mjs` et `node scripts/test-reading.mjs`.
Compilation Next.js réussie et tests Chromium sur des données fictives (320, 390, 1440 px) : ordre, passage d'une rubrique à l'autre, dernier texte, reprise et absence de marquage implicite. Aucun changement de production effectué. Le comportement sur l'iPhone et le Supabase réel doit être vérifié après déploiement.
