# FayḍaReads V2.3 — Lecture confort

Cette version complète V2.2 par un nouveau lecteur, activé par défaut sur /read/[slug] (patrimoine) et sur les œuvres communautaires publiées. Le bouton « Lecture classique » conserve les fonctions historiques de correction, suggestion et Sharh sur les poèmes du patrimoine. Les œuvres communautaires en attente de validation conservent leur lecteur existant.

## Fonctionnalités
- Thème clair, sépia ou nuit ; cinq tailles de texte, choix de l'arabe et de la phonétique, traduction française/anglaise/masquée lorsque disponible. Aucun texte ou traduction manquante n'est inventé.
- Navigation au passage (vers ou chapitre), reprise exacte sur le dernier passage consulté, raccourci de reprise depuis l'accueil.
- Marquer un passage lu et continuer ; objectif quotidien configurable de 1 à 100 passages distincts, sans compter deux fois un même passage le même jour. Le jour suit l'horloge locale de l'appareil.
- Surligner un passage entier, notes personnelles modifiables, liste des repères.
- Export PNG d'une citation avec attribution d'après les métadonnées existantes et mention de relecture pour les vers non vérifiés. La carte s'adapte à la longueur ; les passages très longs sont refusés.
- Téléchargement d'une œuvre sous forme de fichier HTML autonome, à ouvrir dans le navigateur depuis les téléchargements du téléphone/ordinateur. Aucun serveur, script ou CDN nécessaire à la lecture du fichier. Arabe, phonétique et traductions disponibles sont inclus. Le fichier est une copie datée et non synchronisée ; ce n'est pas une PWA hors connexion intégrale. Le navigateur doit permettre l'ouverture d'un fichier HTML local.
- Les exportations récupèrent les données via un client anonyme sans session et ne concernent que le contenu effectivement lisible publiquement ; le corpus en relecture n'est pas publié. L'accès public du patrimoine reste dépendant des règles historiques actuelles à auditer.

## Installation
Aucune nouvelle table ni migration SQL. Reprendre le projet de préproduction existant et conserver sa configuration. Sur une installation neuve, suivre les guides README-V2.1.md et README-V2.2.md pour les deux scripts SQL communautaires. Exécuter npm ci puis npm run dev.

## Stockage personnel
Les notes, repères, position, objectifs et préférences sont stockés dans localStorage du navigateur ; ils ne sont pas synchronisés ni chiffrés par FayḍaReads. Sur un appareil partagé, ils restent visibles aux personnes qui utilisent le même navigateur. Effacer les données du site les supprime. Les PDF/PNG/HTML téléchargés restent des fichiers indépendants ; la suppression ou correction future d'une œuvre ne les retire pas. Le lecteur de fichiers HTML hors connexion n'enregistre pas les notes ni la progression.

## Tests et limites
- node --experimental-strip-types scripts/test-reading.mjs (Node 22.6+).
- node scripts/verify-corpus.mjs : contrôle de structure du corpus 254 poèmes, 4 116 vers, inchangé par rapport à V2.2.
- La compilation Next.js nécessite les variables Supabase (valeurs fictives de compilation acceptées pour un test local).
- Tests Chromium (API simulée) : reprise après actualisation, thème nuit, note, surlignage, objectif, téléchargement PNG, ouverture HTML avec réseau désactivé, lecture arabe et retour au mode classique, largeur mobile de 390 px.
- Avant production : tester le catalogue et les exportations avec le vrai projet Supabase, contrôler les permissions historiques et AdminGuard hérités et tester les fichiers hors connexion sur les téléphones utilisés par les condisciples. Aucune donnée ou configuration de production modifiée.
