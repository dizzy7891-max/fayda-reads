# FaydaReads V10.7.1 — Maintenance et stabilisation

Cette version reprend la V10.7 complète et ses migrations inchangées. Elle ne modifie aucun texte source, identifiant d'œuvre, classement éditorial, compte ou configuration Supabase. Elle ne supprime aucune publication.

## Corrections
- Audio : annulation effective d'une répétition lorsqu'un autre lecteur démarre ; gestion des tentatives de lecture obsolètes ; contrôle des minutages dépassant la durée audio ; réinitialisation si le lien audio change.
- Apprentissage : une validation ou un passage ne peut être compté deux fois par double clic ; la langue de la séance reste fixe ; une date locale invalide ne bloque plus le calendrier.
- Classement : en l'absence de la migration 10.7, le bouton de 30 jours est sélectionné conformément à la période réellement affichée.
- Communauté : les réponses d'anciennes requêtes de chargement ne remplacent plus un fil actualisé ni le fil d'un autre compte ; les imports JSON asynchrones obsolètes sont ignorés.

## Installation sur le projet existant
1. Sauvegarder les fichiers du projet et la base. Conserver `.env.local`, `.git`, `.vercel` et les paramètres Vercel.
2. Extraire le ZIP par-dessus le projet existant (ne pas créer un deuxième projet).
3. Si la migration V10.7 est déjà installée, **aucun SQL supplémentaire**. Sinon, suivre les prérequis et l'installation décrits dans README-V10.7.md, notamment le script `database/install-v10.7-cumulative.sql`.
4. Dans Terminal, à la racine du projet : `npm ci`, puis `npm run build`. Si le build réussit, `npx vercel --prod` (ou utiliser le pipeline Git habituel).
5. Vérifier les parcours sur la production avant d'annoncer la version comme stable. Ne pas tester la suppression sur un véritable ouvrage : utiliser une publication de test.

## Tests locaux
- `node scripts/test-v1071.mjs` (Node 24) : dates et données de révision malformées.
- `node scripts/test-v107.mjs` : plages, mémorisation et import.
- Tests SQL locaux PGlite : `test-v992-rls.mjs`, `test-v994-rls.mjs`, `test-v10-rls.mjs`, `test-discovery-v107-local.mjs`. Le module PGlite doit être installé séparément ou référencé par PGLITE_MODULE.
- Les tests locaux utilisent des comptes, textes et données fictifs. Aucun test n'a touché la base de production.

Les droits réels Supabase, l'audio des récitations et les données du catalogue publié restent à vérifier sur la production après déploiement.
