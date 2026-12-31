# FaydaReads V10.3 — Lecture et recherche intelligente

Mise à jour de la V10.2. Elle conserve les publications, les identifiants, les sources, les parcours de lecture, les favoris, les notes, et les contrôles administratifs.

- Recherche publique par titre, auteur, recueil, incipit, arabe, phonétique, français et anglais. Tolérance aux accents, signes voyelles arabes, ponctuation et ordre des mots. Classement lexical (expression exacte avant mots dispersés), sans IA générative ni synonymes inventés. Un résultat par passage, avec extrait source et lien direct, pagination de 20 résultats.
- La recherche de l'accueil reste une recherche de catalogue. Un lien « Rechercher aussi dans les vers » transmet la requête au moteur du patrimoine publié. Les archives et les textes communautaires restent dans leur catalogue, sans intégration à ce moteur global.
- Recherche interne à l'œuvre avec filtres de langue, nombre de correspondances et extraits ; liste chargée par lots de 20.
- Bouton « Aller à… » près de la progression : numéro de passage de 1 au nombre total affiché (chiffres latins ou arabes), sans marquer lu. Les numéros correspondent aux positions dans le texte courant, et les liens restent fondés sur les identifiants stables.
- Le mode de mémorisation, l'audio, les classements populaires et les actions d'administration existants sont conservés ; leurs améliorations dédiées restent prévues dans les prochaines versions.

## Installation (après V10.1 / V10.2)
1. Faire une sauvegarde de la base et du projet. Dans Supabase → SQL Editor → New query, exécuter le contenu de database/install-search-v10.3.sql. Ce script ajoute trois fonctions en lecture seule (security invoker) qui respectent la RLS et le filtre de retrait existant ; il ne modifie aucun texte. Il est réexécutable.
2. Copier les fichiers dans le projet existant en conservant .env.local, .vercel, .git et les paramètres Vercel. `npm install`, `npm run build`, puis `npx vercel --prod`.
3. Tester la recherche publique, l'accès direct à un vers, la reprise, et l'exclusion des contenus retirés sur la production.

Si la nouvelle fonction n'est pas encore installée, la recherche classique V6 reste disponible avec une indication explicite. Les nouvelles fonctions SQL n'ont pas été exécutées sur la production. Aucune réimportation de JSON n'est nécessaire.

Le moteur SQL analyse les champs des textes publiés lors de la recherche. Il est paginé mais ne dispose pas encore d'un index textuel dédié ; mesurer les temps de réponse sur la base réelle avant d'élargir encore le corpus.

## Vérifications locales
- Compilation Next.js et TypeScript réussies.
- Tests unitaires V10.3, lecteur et navigation V9.9.6 réussis.
- PGlite : normalisation arabe/latine, multi-passages, filtres de langue, ordre des mots, exclusion RLS et retrait simulé sur une base de test.
- Navigateur : 320, 390 et 1440 px, résultats et liens, saut numérique (chiffres arabes), validation d'entrée, recherche interne et absence de marquage lu involontaire. Service Supabase simulé.
- À vérifier après déploiement : performances SQL et données réelles, droits et caches en production.
