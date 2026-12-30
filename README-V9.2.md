# FaydaReads V9.2 — mise à jour cumulative V8.1 à V9.2

## Installer depuis V8.0
1. Sauvegarder votre dossier de projet et conserver **.git** et **.env.local** existants. Le .env.local de l'archive est volontairement vide de valeurs. Ne jamais y mettre de mot de passe personnel ou de clé service_role.
2. Copier le contenu du dossier FaydaReads-V9.2 dans votre projet ; ne pas écraser les valeurs d'environnement et ne pas supprimer vos fichiers locaux personnels.
3. Exécuter `npm install`, puis `npm run build`, puis `npm run dev`.
4. Tester la connexion, le patrimoine publié, les recherches et les révisions. Sur iPhone, fermer puis rouvrir la PWA en ligne pour permettre l'actualisation du service worker.
5. Après recette, publier via `git add .`, `git commit -m "FaydaReads V9.2"`, `git push origin main`. Vérifier Vercel et ses variables publiques.

**Aucune migration nouvelle pour V9.2.** La fonction de recherche publique V6.0 et les migrations antérieures, dont V8.0 pour la synchronisation, restent nécessaires. Si V8.0 n'a pas été installée, suivre README-V8.0.md et les guides historiques. Ne rejouer aucune migration déjà appliquée. Aucun changement Supabase, GitHub ou Vercel n'a été effectué.

## V8.1 — Stabilisation
- Export des sauvegardes de lecture en JSON compact : évite le dépassement de taille causé par la mise en forme.
- Checklist de lancement actualisée et tests de non-régression RLS.
- La lecture de la source est séparée de l'exercice pour ne pas déplacer la position de lecture à l'insu du lecteur.

## V8.2 — Hors connexion
- Recherche dans le contenu des textes téléchargés : arabe, français, anglais, phonétique ou tous les champs, en plus du titre/auteur.
- Ouverture directe du premier passage correspondant ; saisie temporisée pour limiter les calculs.
- Renouvellement des caches des deux service workers, lesquels restent limités au shell public. Aucun nouveau cache de pages privées, API, sessions, notes ou flux Supabase.
- Les copies téléchargées sont des instantanés : elles peuvent être anciennes et ne remplacent pas une vérification de l'édition publiée.

## V9.0 — Assistant documentaire
- Accessible depuis Tous mes espaces, Recherche avancée et Mon apprentissage.
- Recherche exclusivement dans la projection publique fayda_heritage par la fonction fayda_search_library_v6, avec un client public sans session personnelle.
- Chaque extrait est celui du passage enregistré et renvoie à son vers ; la référence bibliographique est affichée si disponible. Pas de restitution inventée si aucun passage ne correspond.
- Aucune IA générative, interprétation automatique, traduction de substitution ou publication automatique. Le moteur déjà désactivé /api/generate reste désactivé. Ce choix préserve le circuit éditorial, sans coût de fournisseur IA ni partage de textes privés.

## V9.1 — Recherche multilingue
- Extraction de mots significatifs d'une question simple, normalisation des accents et voyelles arabes, recherche FR / EN / AR / phonétique, classement des passages par correspondances.
- Recherche lexicale (pas d'embeddings ni de traduction automatique de requête). Six requêtes maximum, 25 candidats chacune, 12 œuvres examinées maximum et 12 passages affichés. Si les limites sont atteintes, l'interface indique que la recherche est partielle. Il faut préciser les termes et la langue si nécessaire.
- Les archives et œuvres communautaires ne sont pas utilisées comme sources documentaires. Le statut publié ne garantit pas à lui seul une attribution ou une édition académique fiable : vérifier les références.

## V9.2 — Apprentissage
- Exercices de rappel du texte arabe original, de la traduction française ou anglaise uniquement lorsqu'elle est présente.
- Révélation volontaire de la réponse, autoévaluation et planification par répétition espacée dans Mon apprentissage.
- Réutilisation du calendrier et des données de mémorisation existantes, avec titre local de l'exercice. Pas de modification du texte, ni du suivi de lecture, et pas d'analyse automatique de récitation.
- Les exercices et calendriers sont locaux ; aucune notification automatique ou synchronisation des révisions.

## Recette
- `node scripts/test-documentary-v92.mjs` (Node avec prise en charge du TypeScript) : normalisation, langues, classement, limites et absence de résultat.
- Tests locaux RLS V5.1–V7.0 et V3.4–V8.0 : 84 + 63 contrôles réussis.
- Compilation production Next.js et TypeScript réussie avec configuration Supabase fictive.
- Les tests ne constituent pas une validation du compte, du corpus et de l'environnement de production réels. Procéder à une recette avant ouverture.

- Recette navigateur avec Supabase simulée : 390 px et 1440 px, recherche FR/AR/EN, source, exercice, calendrier, recherche de passage dans IndexedDB, sans débordement ni erreur JavaScript. Le test du shell local ne simule pas une panne réseau réelle sur iPhone.
