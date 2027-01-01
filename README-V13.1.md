# FaydaReads V13.1 — économie de requêtes

Base : V13.0, sans nouvelle dépendance ni migration SQL. Aucun déploiement
automatique et aucun changement des textes, de leurs sources, de leurs
permissions ou de leur hiérarchie.

## Modifications
- Les liens de navigation n'effectuent plus de préchargement automatique
  de route. Un préchargement explicite reste possible hors mode économie
  de données. Cela réduit les requêtes spéculatives ; la première ouverture
  d'une page peut prendre un peu plus de temps.
- Accueil : recherche groupée des chapitres racines publiés, par lots de
  50 ouvrages, puis lecture des index nécessaires seulement, sans
  charger les titres, auteurs ni incipits des textes pour compter les
  chapitres. La pagination et les filtres publics sont conservés.
  L'identité des candidats est stable ; un changement de métadonnées
  ne déclenche pas de nouvelle lecture des index. En cas d'erreur, la
  carte de l'ouvrage reste accessible.
- Les recommandations volontaires réutilisent le catalogue déjà chargé
  sur l'appareil. Elles ne font plus de requête supplémentaire ; leur
  sélection peut donc être moins large sur l'accueil.
- Pas de cache persistant de données publiques : les retraits de publication
  continuent de prendre effet à une nouvelle lecture serveur. Les caches
  statiques PWA sont versionnés v1310, sans effacer la progression ni les
  favoris.

## Vérifications
Le scénario simulé de 8 ouvrages éligibles, dont un structuré, passe
de 11 à 4 requêtes d'index (7 requêtes évitées, environ 64 % dans ce scénario).
Ce chiffre ne représente ni l'ensemble des requêtes de la page ni une
réduction garantie de la facture. La pagination, les rubriques brouillon,
les doublons d'identifiants, et l'absence de migration sont testés.
Le test V10.8 vérifie les 7 chapitres et 197 textes d'Al-Jamiu dans son jeu
de données de référence.

## Mise en ligne manuelle
Sauvegarder la version actuelle. Reporter les modifications dans la copie
de travail en conservant .env.local, .git, .vercel et les données privées.
Ne pas exécuter de SQL ni réimporter les ouvrages.
Sur une copie locale :
```sh
npm ci
node --experimental-strip-types scripts/test-v131.mjs
npm run build -- --webpack
```
Puis déployer manuellement sur Vercel lorsque souhaité ; vérifier le
sommaire d'Al-Jamiu, les liens de lecture, la recherche et la reprise.
Comparer les métriques Vercel (requêtes, fonctions, transfert) et Supabase
(requêtes, egress) avant/après sur une période et un trafic comparables.
Les coûts réels et la vitesse sur iPhone ne sont pas mesurés ici.

Compilation Next.js 16.5.3 / TypeScript : réussie avec configuration de test.
Tests SSR locaux : catalogue, texte, ancien lien, ouvrage, bibliothèque,
sitemap, canonical, Open Graph et contenu absent réussis.
Tests Chromium 390 px, données simulées : chapitre visible, 4 appels
d'index, aucun préchargement de route observé au repos ; arabe seul,
alignement centré persistant, diagnostic et recherche patrimoniale OK.
