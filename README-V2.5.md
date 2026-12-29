# FayḍaReads V2.5 — Catalogue unifié

## Démarrer dans VS Code
1. Décompresser le ZIP et ouvrir le dossier contenant package.json.
2. Ouvrir le fichier .env.local déjà présent et renseigner les deux variables publiques du projet Supabase (URL et clé anon/publishable). Aucune clé réelle n'est incluse.
3. Exécuter npm install puis npm run dev. Redémarrer le serveur après modification de .env.local.
4. Sur Mac, les fichiers commençant par un point sont masqués dans Finder : Cmd + Shift + point. VS Code permet d'ouvrir directement .env.local. Ne jamais versionner les clés ; .env.local est ignoré par Git.
5. Sur Vercel, renseigner les variables d'environnement du projet avant de reconstruire ; ne jamais envoyer .env.local dans GitHub.

## Changements
- Accueil, Découvrir, /catalogue et la liste /patrimoine partagent la même présentation.
- Les trois sources restent indépendantes : archives historiques (works), patrimoine publié après validation (fayda_heritage), écrits communautaires publiés (fayda_stories). Les liens conduisent au lecteur correspondant.
- Recherche multilingue sur les métadonnées disponibles, filtres par source, recueil, ouvrage et section lorsque celle-ci existe. Les titres arabes et les attributions ne sont pas inventés.
- Cartes de livres compactes, 5–6 colonnes sur grand écran, 2 sur mobile. Affichage par lots de 48 résultats.
- Les fiches historiques à titre de lettre arabe et à un seul vers sont des rubriques possibles : elles restent accessibles avec la case dédiée, sans suppression. Les favoris anciens restent compatibles.
- Administration > Contrôle du catalogue : rapprochements de titres normalisés, rubriques possibles, auteurs manquants et classification absente. Ce sont des signaux à examiner, pas des preuves de doublon. Le contrôle porte sur les sources accessibles, pas sur les brouillons privés.
- Aucune migration supplémentaire. Si les modules communautaires ou éditoriaux ne sont pas installés, les autres sources restent accessibles et un message indique que le catalogue est partiel. Pour les installations précédentes, voir README-V2.1, README-V2.2 et README-V2.4.
- Le corpus local de 254 poèmes reste réservé au flux de relecture/importation. Aucune publication automatique, aucune modification de la base en ligne.

## Vérification
La V2.5 conserve les scripts SQL précédents. Les recettes de l'interface utilisent une API de test simulée ; une vérification dans le vrai projet Supabase reste nécessaire.
