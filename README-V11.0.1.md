# FaydaReads V11.0.1 — Stabilisation

Version de maintenance de V11 Transmission. Charte indigo, cuivre et parchemin,
carrousels, hiérarchie éditoriale et parcours de lecture conservés.

## Corrections
- Couvertures : une URL de couverture corrigée peut être chargée après un échec
  antérieur ; chargement de secours si IntersectionObserver est absent.
- Ouvrage : bouton Réessayer après une erreur de chargement du sommaire,
  sans recharger la page entière.
- Accueil : suppression d'une mise à jour d'état redondante au montage.
- Lecteur : correction de la déclaration CSS de police des boutons.
- PWA : nouvelle version des caches de ressources publiques et refus de traiter
  les URL paramétrées dans le worker isolé. Aucun changement d'IndexedDB,
  de progression ou de clés de stockage des textes et audios.

## Vérifications
- Compilation Next.js de production et TypeScript : réussie.
- 31 suites locales existantes réussies, dont 2 tests SQL sur PGlite isolé ;
  nouveau test V11.0.1 passé (cache isolé et 8 contrastes de couvertures ≥ 4,5).
- Chromium avec 143 textes simulés : 320, 390 et 1440 px, carrousels, sommaire
  hiérarchique, pagination, recherche, ouverture/repli, reprise, erreur simulée
  puis réessai réussi, absence de débordement horizontal et d'erreur JS.
- ESLint ciblé (CoverArt, HomeDiscovery, PublicBook) : réussi.
- La vérification ESLint globale de V11 signalait 11 erreurs et 5 avertissements ;
  un des problèmes a été corrigé dans HomeDiscovery. Les autres diagnostics
  historiques restent à traiter (notamment composants admin et synchronisation).
- Pas de test sur la base de production, ni sur un iPhone physique ; pas de
  nouvelle validation des rôles réels, de RLS distante ou d'opérations admin.

## Déploiement
Sauvegarder le projet existant, conserver .env.local, .git et .vercel ;
copier le contenu du dossier FaydaReads-V11.0.1 dans le projet existant.
Exécuter depuis ce dossier :
    npm ci
    npm run build
    npx vercel --prod
Ou utiliser le pipeline Git habituel.
Aucune migration SQL et aucun réimport des ouvrages ne sont requis.
Vérifier après déploiement l'accueil, Al-Jamiu, la reprise de lecture et
le mode hors connexion. Pour un compte admin, contrôler les actions sur un
brouillon de test, sans supprimer de publication réelle.
