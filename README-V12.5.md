# FaydaReads V12.5 — Performance, référencement, identité et ergonomie

Version cumulative V12.1–V12.5 issue de V12.0. Aucun changement des données
éditoriales, de l'ordre des chapitres, des identifiants ou des règles de validation.
La charte indigo, cuivre et parchemin est conservée.

## V12.1 — Chargement serveur
- L'accueil et le catalogue reçoivent une sélection publique anonyme rendue côté
  serveur (18 et 60 entrées par source, avec le RPC de sélection existant).
- Le catalogue complet reste chargé côté navigateur si le mode économie l'autorise.
  La sélection reste visible pendant cet élargissement, avec un compteur partiel.
- Les sommaires d'ouvrages et les textes éditoriaux sont rendus côté serveur.
  Le lecteur affiche le titre et le premier passage avant l'initialisation des
  préférences locales ; les autres passages restent accessibles après hydratation.
- Rendu à la demande sans stockage persistant des textes dans un cache serveur.
  Déduplication sur une requête, délai maximal de 3,5 s par appel de données
  serveur, retour au chargement client si la source est indisponible.
  Ce choix évite d'indexer longtemps un texte retiré ; le coût et les gains
  doivent être mesurés en production. Il ne s'agit pas d'un ISR persistant.

## V12.2 — SEO
- URL canonique /texte/[id] pour les textes éditoriaux publiés ; les anciens
  liens /patrimoine?oeuvre=... et les liens directs vers les passages restent valides.
- Métadonnées par titre et ouvrage, Open Graph et Twitter avec icône de marque.
- Sitemap généré à la demande sur la table publique fayda_heritage, uniquement
  textes et ouvrages visibles pour un visiteur anonyme, plus pages publiques.
  Les brouillons, outils d'administration et contenus retirés ne sont pas listés.
- En cas d'indisponibilité des données, métadonnées noindex et absence de liens
  individuels dans le sitemap. Aucun référencement garanti sans suivi Google.

## V12.3 — Provenance éditoriale
- Chaque résultat compact ou en grille distingue clairement patrimoine publié,
  archive et Plumes de la Fayḍa par un libellé et une couleur.
- Aucun changement des droits de publication ni certification automatique
  de l'authenticité scientifique des textes.

## V12.4 — Langues et accueil
- Direction RTL globale en arabe, retour LTR en français/anglais ; les
  contrôles des carrousels suivent le sens de navigation.
- Traduction des commandes principales du sommaire et du lecteur ; phonétique
  conservée en LTR. Plusieurs écrans secondaires et commandes avancées restent
  à traduire — ne pas considérer cette version comme une localisation intégrale.
- Accueil moins long : espaces et services secondaires regroupés dans un panneau
  dépliable ; accès rapides et sections patrimoniales conservés.

## V12.5 — Stabilisation
- Cache statique PWA v1250, sans cache de pages privées, données Supabase ou médias.
- Aucun changement des clés de stockage des favoris, notes, préférences, progrès
  et téléchargements existants.

## Tests
Compilation production avec Next.js 16.5.3 / webpack et TypeScript réussie.
Tests locaux : cache hors connexion, contraste des couvertures, sommaire,
recherche multilingue et script SSR avec données fictives. Le script SSR vérifie
le HTML, les métadonnées, l'ancien lien, le sitemap et l'absence de contenu
pour un identifiant inconnu. Pour reproduire :
```sh
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key npm run build -- --webpack
NODE_OPTIONS="--require=$PWD/scripts/test-v125-server.cjs" NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key npm run start -- -H 127.0.0.1 -p 3316
# Autre terminal
node scripts/test-v125-ssr.mjs
```
Le préchargement de données fictives est exclusivement réservé aux tests.
Ne jamais définir NODE_OPTIONS avec ce fichier sur Vercel.
Validation non effectuée sur la vraie base distante ou un iPhone physique.

## Mise en ligne (manuelle uniquement)
1. Sauvegarder le projet, conserver .env.local, .git et .vercel existants.
2. Intégrer le contenu du ZIP dans le projet (pas de suppression des autres
   fichiers personnels), npm ci, npm run build.
3. Vérifier NEXT_PUBLIC_SITE_URL : utiliser le domaine public HTTPS effectif.
   Vérifier aussi les deux variables NEXT_PUBLIC_SUPABASE_* déjà configurées,
   sans jamais placer de clé service_role dans les variables publiques.
4. Vérifier la prévisualisation et seulement ensuite décider de déployer.
   Le déploiement de cette version sera nécessaire pour la rendre disponible
   au public, mais aucun déploiement n'a été lancé.
5. Après déploiement, déposer /sitemap.xml dans Search Console et mesurer les
   Core Web Vitals et l'utilisation Vercel/Supabase avant d'ajuster les caches.

Aucune migration SQL, aucun réimport d'Al-Jamiu, aucune modification de la base
de production. L'accès anonyme dépend des règles Supabase installées.

Tests Chromium (données simulées) : 320, 390 et 1440 px, filtres repliables,
liste/grille, lecture continue, retour au catalogue, recherche dans les vers,
navigation par numéro de passage et conservation de la progression : OK.
Basculement RTL arabe et retour LTR français à 390 px : OK.
