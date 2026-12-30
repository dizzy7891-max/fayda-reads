# FaydaReads V6.0 — bibliothèque structurée
Version cumulative issue de V5.1.

## Installation (manuelle)
1. Sauvegarder base, stockage, code et vrai .env.local. Tester d'abord en recette.
2. Si la V5.1 n'a pas encore été installée, exécuter **en entier** database/install-library-v5.1.sql dans SQL Editor. Puis exécuter **en entier et une seule fois** database/install-library-v6.0.sql. Ne pas sélectionner un fragment du SQL. Aucun SQL distant n'a été exécuté.
3. Copier les fichiers de la nouvelle version dans le dépôt local, sans supprimer .git ni écraser le fichier .env.local déjà rempli. Le modèle .env.local livré est vide. Ne jamais y mettre de mot de passe administrateur ni clé secrète publique.
4. npm install ; npm run build ; npm run dev. Tester la lecture, l'administration et la recherche. git status ; git add . ; git commit -m "FaydaReads V6.0" ; git push origin main. Vérifier Vercel et les variables publiques de production.

## Fonctionnalités
- V5.2 : table des matières filtrable, chemin des rubriques, nombre de textes, navigation vers le premier résultat ; anciens chapitres toujours utilisables.
- V5.3 : choix de présentation poésie, prose, tafsir, récit de voyage ; numérotation de passage adaptée et alignement de la prose. Les sections sourate/étape peuvent présélectionner le mode. Ce n'est pas un découpage bibliographique automatique ; les identifiants et passages restent inchangés.
- V5.4 : Administration > Ouvrages > choisir l'ouvrage > Import hiérarchique JSON. Prévisualisation puis import atomique par l'administrateur ; sources obligatoires. Les rubriques et textes sont privés en brouillon. Publier les rubriques parents avant enfants ; suivre l'ancien circuit de relecture et validation pour les textes. Un import en conflit (position, identifiant, parent, source) est entièrement annulé. Le format de vers existant sert de conteneur générique pour les passages.
- V5.5 : recherche dans le patrimoine publié (titres, auteurs, recueils, arabe, phonétique, FR, EN). Insensible à certains diacritiques arabes/français, 25 résultats/page, un résultat par texte. Le lien mène au passage correspondant. Les archives et écrits communautaires conservent leur recherche existante.
- V6.0 : accueil > Patrimoine, vue par recueil et ouvrage, accès recherche avancée, archives et communauté. Aucune structure bibliographique ni traduction inventée. Les rubriques publiées restent immuables.

## Import
Voir imports/FORMAT-HIERARCHIQUE-V6.md. Le fichier doit contenir 1 à 100 rubriques, 1 à 200 textes, moins de 1,9 Mo et des parents placés avant les enfants. Chaque texte a une position absolue unique dans l'ouvrage. Les identifiants source sont uniques dans le corpus. Sections en conflit avec une rubrique existante : utiliser l'atelier manuel pour rattacher les textes plutôt que réimporter.
Les sources et les titres réels sont à vérifier dans l'édition utilisée ; aucun corpus fictif n'est livré comme patrimoine.

## Vérifications
Build Next.js/TypeScript réussi ; tests navigateur sur 390 px et 1440 px avec API simulée ; 35 contrôles SQL PostgreSQL local PGlite (voir scripts/test-library-v60-rls.mjs). Ne remplacent pas une recette sur le projet Supabase réel. La recherche est une recherche littérale, non une recherche sémantique ; pour de très gros corpus, prévoir indexation dédiée. L'interface des nouveaux écrans est en français. Les fonctions précédentes (arabe, phonétique, français et anglais dans les passages, audio existant, favoris, etc.) sont conservées.
