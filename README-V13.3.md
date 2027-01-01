# FaydaReads V13.3 — suivi éditorial et justificatifs privés

Archive cumulative, comprenant V13.1.1 et V13.2 (compteurs retirés de l'accueil, signalements du patrimoine).

## Nouveautés
- Dans le lecteur et les sommaires, signalement avec photo facultative d'une page de référence. Un seul JPEG par signalement, limité à 800 000 octets par le bucket. L'interface accepte JPEG/PNG/WebP jusqu'à 10 Mo, réencode et réduit la taille. Si l'envoi de photo échoue, le signalement reste enregistré ; le lecteur peut réessayer dans « Mes signalements » tant que la vérification n'a pas commencé. Pas d'écrasement.
- Historique chronologique consultable à la demande dans « Mes signalements » et Administration → Patrimoine → Signalements. Réception, vérification, décision motivée et notes de suivi (administrateur principal seulement, sur proposition retenue, référence obligatoire). Les événements antérieurs sont repris sans notification non lue rétroactive.
- Cloche → Suivi des signalements : nouvelles vérifications, décisions et notes, accès direct au dossier et marquage de la page comme lue. Notifications internes uniquement, sans email ni push. Le badge général existant de la communauté n'inclut pas ce nouveau compteur.
- Aucun nouveau polling, pas de requêtes d'historique ni de stockage au chargement du catalogue ou d'un texte. Pages de 25 événements. Photo chargée seulement à la demande. Conserve SSR/ISR et la charte des versions précédentes.
- Les décisions et notes ne changent ni l'arabe original ni la publication. « Retenu » ne signifie pas « corrigé ». Aucune révision automatique.
- Sécurité : RLS, droits par colonne, événements append-only (seul l'accusé de lecture peut changer, par le lecteur concerné), bucket privé, accès par JWT selon les RLS du signalement, blocage du remplacement et de la suppression depuis le client. Un destinataire autorisé peut toujours copier ou partager une image ; aucune garantie DRM.

## Installation manuelle
1. Sauvegarder la base, tester les migrations sur une copie. Avec les migrations éditoriales précédentes déjà installées, si V13.2 n'est pas appliquée, exécuter `database/install-reports-v13.2.sql` dans Supabase SQL Editor. Puis exécuter `database/install-reports-v13.3.sql` (transaction additive et réexécutable). Si le bucket existe avec une configuration différente, la migration s'arrête : vérifier avant de continuer.
2. Confirmer que le bucket `fayda-report-evidence-v133` est privé, limité à 800 000 octets et MIME image/jpeg, et que la RLS de storage.objects est active. Aucune clé service_role côté client. Les tests locaux reproduisent les politiques Storage, mais pas le service Storage distant.
3. Remplacer les sources avec l'unique archive, conserver les variables et paramètres existants. **Déploiement manuel uniquement**, à l'initiative du propriétaire ; attention aux branches GitHub liées à un déploiement Vercel automatique.
4. Recette sur un environnement de test : signaler avec photo mobile, consulter côté lecteur, ouvrir la vérification côté éditeur, décider côté administrateur, ajouter note référencée, vérifier cloche et reçu de lecture. Avec un autre lecteur, confirmer l'absence d'accès aux dossiers et photos d'autrui. Vérifier aussi que les avatars/audio fonctionnent.
5. Les photos sont conservées sans modification. En cas de suppression de compte, le signalement et les événements associés sont supprimés par cascade ; l'objet Storage devient inaccessible mais peut rester stocké. Nettoyage manuel via l'API/console Storage par un administrateur autorisé si nécessaire, jamais par suppression SQL directe d'objets. Prévoir une politique de rétention avant l'ouverture à grande échelle.

## Tests et limites
- TypeScript réussi ; 51 contrôles PostgreSQL locaux PGlite sur migrations et RLS (dont V13.2, reprise, transitions atomiques, notes, accès, reçu, politiques de stockage simulées et corpus intact).
- Aucun changement en production. Aucun test réel sur iPhone ni sur Supabase Storage distant.
- Formulaire et suivi en français ; module limité au patrimoine éditorial publié, hors archives historiques et contributions.
- Compression locale par canvas : certains HEIC doivent être convertis avant envoi. La limite et le type MIME sont configurés au niveau Storage ; le client valide et réencode, mais n'est pas une garantie de validation binaire côté serveur.
- Parcours mobile simulé (390 × 844, navigateur Chromium, API factice) réussi : formulaire avec fichier PNG, compression avant upload JPEG, suivi direct, ouverture à la demande de l'historique et de la photo, notifications et marquage lu, absence de requête de ce module avant interaction. Test reproductible via `scripts/test-v133-mobile.mjs`, Playwright installé séparément et serveur de fixture local `scripts/test-v125-server.cjs` (jamais en production).
- Compilation de production Next.js (Webpack) de la version finale réussie ; parcours mobile simulé rejoué avec succès après la dernière correction.
