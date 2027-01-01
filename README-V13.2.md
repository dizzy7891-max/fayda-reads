# FaydaReads V13.2 — version cumulative V13.1.1 + V13.2

## Changements
- V13.1.1 : suppression des compteurs de textes sur les cartes de l'accueil. Les nombres dans les sommaires et le catalogue sont conservés.
- V13.2 : signalement depuis un vers (lecture normale et continue), un texte, une rubrique dépliée du sommaire ou l'ouvrage entier du patrimoine éditorial publié.
- Le lecteur connecté précise la nature de l'erreur, la correction proposée et, facultativement, sa source (édition, page, lien). Le vers publié est conservé dans le signalement comme référence.
- Administration → Patrimoine → Signalements du patrimoine : réception, ouverture de la vérification par l'équipe éditoriale, décision motivée par l'administrateur principal. Les statuts sont consultables dans Profil → Mes signalements.
- Table privée avec RLS, privilèges par colonne, contrôle des cibles publiques, limitation des doublons ouverts, dates et acteurs de vérification/décision. Un membre suspendu ne peut pas soumettre.
- Aucun chargement de signalements à l'accueil ou à l'ouverture d'un texte ; les requêtes du module sont effectuées sur action volontaire.

## Mise à jour manuelle obligatoire
1. Sauvegarder la base et tester la migration sur une copie. Si la base de production utilise déjà la V10.7 ou une version plus récente avec le schéma éditorial existant, exécuter **uniquement** `database/install-reports-v13.2.sql` dans Supabase SQL Editor. La migration est additive et transactionnelle, et ne réimporte aucun ouvrage.
2. Vérifier la réussite du SQL. Remplacer les fichiers du projet GitHub par ceux de cette archive cumulative en conservant les variables d'environnement et les paramètres Vercel existants.
3. Déclencher le déploiement seulement à ton initiative (attention : un push sur une branche liée à Vercel peut déclencher un build automatiquement).
4. Vérifier en production : signaler un vers en tant que lecteur connecté, vérifier dans l'administration, retenir ou rejeter avec un motif, puis consulter le statut dans le profil lecteur.

## Limites
Le module concerne les textes du patrimoine éditorial publié (dont Al-Jamiu et les Dawâwîn importés), pas les anciennes archives historiques ni les contributions. Le formulaire et le tableau de suivi sont actuellement en français. Les références textuelles sont possibles, pas les pièces jointes ni les notifications par email/push. Un signalement retenu n'est pas une correction publiée ; il faut traiter la révision éditoriale à partir d'une édition vérifiée sans contourner les protections du corpus V9.9. Aucun texte arabe n'est modifié par ce module. Aucun déploiement ni SQL exécuté en production.

## Tests locaux
- TypeScript, tests V10.8/V13.1.
- Test PostgreSQL local PGlite avec rôles et migrations réelles : `scripts/test-v132-rls.mjs` (PGLITE_MODULE si PGlite installé hors projet).
- 23 contrôles SQL locaux réussis (y compris lecteur suspendu, cible non publiée, doublons, transitions, confidentialité, corpus intact et réexécution de la migration).
- Compilation Next.js de production (Webpack) réussie ; SSR et référencement testés avec une fixture locale.
- Navigation mobile simulée (390 × 844) : formulaire du vers, lecture continue, formulaire de l'ouvrage, connexion requise et absence de requête d'insertion pour un invité. Pas de test sur iPhone physique ni de validation de bout en bout sur Supabase de production.
