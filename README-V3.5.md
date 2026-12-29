# FayḍaReads V3.5 — Lecture et bibliothèque personnelle

## Nouveautés
- Le lecteur existant (archives, patrimoine validé et écrits publiés) conserve les thèmes clair, sépia et nuit, la phonétique, la traduction française/anglaise, la récitation synchronisée quand des minutages existent, la mémorisation et le mode immersif.
- Réglages indépendants de la taille de l'arabe et du texte latin ; police latine sans empattements ou de type livre ; interligne compact, normal ou aéré. La taille arabe reprend l'ancien réglage de taille lors de la première ouverture.
- Position dans l'œuvre distincte du nombre de passages explicitement marqués lus. Aller au dernier vers ne signifie plus avoir lu toute l'œuvre. Les anciens marquages quotidiens disponibles sont récupérés à l'ouverture du lecteur concerné. Les positionnements historiques seuls ne sont pas comptabilisés comme lus.
- Recherche dans le texte arabe (sans signes diacritiques), la phonétique, les traductions et le texte ; 50 premiers résultats de l'œuvre chargée. Les données affichées restent les textes sources existants, jamais une traduction générée.
- Favoris par passage indépendants des œuvres favorites, notes et surlignages ; accès direct à la bonne œuvre et au passage depuis la bibliothèque personnelle. Les notes anciennes sans libellé affichent un libellé générique.
- Carte de citation : aperçu, trois styles (vert Fayḍa, papier et nuit), export PNG avec attribution. La citation exportée est contrôlée en lecture publique et ne contient pas tes annotations personnelles.
- Lecteur hors connexion : mêmes tailles, thèmes, interligne et police latine, marquage lu, favoris par passage et notes partagés avec le lecteur en ligne. Les copies hors connexion ne récupèrent pas les corrections distantes automatiquement.

## Confidentialité et limites
Ces ajouts utilisent le stockage local du navigateur, pas Supabase. Favoris, annotations et progression sont partagés entre les lecteurs en ligne et hors connexion sur le même navigateur/appareil, mais ne sont pas synchronisés entre appareils ou comptes. Ils peuvent disparaître lors de l'effacement des données du navigateur. L'appareil partagé peut donner accès aux annotations locales. Les chapitres communautaires conservent leurs IDs positionnels existants : si l'auteur change l'ordre ou le contenu, vérifier que le repère correspond encore au passage souhaité. Le compteur historique est recalculé en ouvrant l'œuvre ; il dépend des IDs de passages disponibles. La lecture classique d'archives et les fichiers HTML exportés ne disposent pas des nouvelles fonctions de suivi interactives.

## Installation
1. Remplacer les fichiers du projet Git existant sans remplacer .git ni le .env.local renseigné. Le ZIP contient toujours un modèle .env.local vide.
2. Aucun nouveau SQL ni changement Supabase n'est nécessaire pour V3.5. Ne pas relancer les anciens scripts.
3. `npm install`, `npm run dev`, puis vérifier sur mobile et ordinateur.
4. `npm run build`, `git add .`, `git commit -m "FaydaReads V3.5 - Lecture"`, `git push origin main`. Vérifier le nouveau déploiement Vercel.
5. Pour charger le nouveau lecteur hors connexion, ouvrir le site en ligne et actualiser après mise à jour du service worker. Les copies IndexedDB antérieures sont conservées.

## Recette
- Tests unitaires : `node scripts/test-reading.mjs` et `node scripts/test-reading-v35.mjs`.
- Build local et tests navigateur avec API simulée ; aucun accès au projet Supabase de production.

Résultats de recette : compilation Next.js et TypeScript réussie, ESLint ciblé sans erreur ni avertissement ; 14 vérifications existantes et 15 nouvelles vérifications unitaires réussies. Test navigateur mobile avec API simulée réussi : position distincte de la progression réelle, réglages séparés, recherche accent-insensible, favoris, notes, génération PNG, lien direct dans la bibliothèque, reprise des préférences et saisie d'une note/favori sans réseau avec récupération dans le lecteur en ligne.
