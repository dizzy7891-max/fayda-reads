# FaydaReads V9.9.2 — Retrait et suppression

## Installer (après V9.9 / V9.9.1)
1. Sauvegarder la base Supabase et le projet. Tester sur un projet de préproduction avec une copie de la structure réelle (notamment les anciennes tables works, verses et éventuelles dépendances).
2. Dans Supabase > SQL Editor > New query, ouvrir/copier le fichier database/install-removal-v9.9.2.sql en entier et exécuter. La migration est transactionnelle et n'efface aucun ouvrage lors de son installation. Si erreur, ne pas poursuivre le déploiement : transmettre l'erreur.
3. Reporter les fichiers dans le dépôt en conservant .git et .env.local. Exécuter npm install, npm run build, npm run dev.
4. Tester le retrait, la restauration et la suppression sur un ouvrage de test sans valeur patrimoniale. Vérifier les lectures publiques avec un autre compte et sans connexion.
5. Envoyer les modifications au dépôt GitHub relié à Vercel. Vérifier le deployment de production. Aucun changement n'a été appliqué à la base réelle ni à Vercel ici.

## Utilisation
Profil > Tableau de bord administrateur > Modules de gestion > Pilotage > Retrait et suppression (également accessible sur la vue globale).
Choisir la catégorie, rechercher le titre ou l'identifiant et cliquer sur Gérer.
- Retirer : motif obligatoire, saisir RETIRER, puis confirmer. La visibilité publique est désactivée sans supprimer le texte ni changer l'état éditorial.
- Restaurer : motif obligatoire, saisir RESTAURER et confirmer. Si le recueil est retiré, le restaurer aussi pour réafficher les textes. Restaurer ne publie jamais un brouillon.
- Supprimer : télécharger la sauvegarde JSON, vérifier le fichier, cocher l'attestation, indiquer un motif, saisir SUPPRIMER et confirmer. Si la sauvegarde est périmée, recommencer depuis le téléchargement.
- Un collaborateur peut transmettre une demande et consulter ses demandes ; seul le rôle principal de la base peut décider. Les demandes peuvent être refusées avec un motif. Le journal conserve les identifiants, les titres, dates, comptes et motifs, pas le texte.
- Le mode complet d'un ouvrage supprime tous les textes du corpus rattachés, sections, sources et liens ; un texte seul ne supprime pas le recueil. Les archives effacent l'œuvre et ses vers. Les écrits communautaires publiés et leurs relations en cascade sont supprimés ; les brouillons privés des autres auteurs ne sont pas exposés par le module.

## Limites importantes
Les contenus enregistrés hors connexion, copies exportées, favoris et positions locaux ne peuvent être effacés à distance. Un lien de reprise local peut subsister et mener à un texte indisponible. Les médias (MP3, couvertures, fichiers externes) ne sont pas détruits : une fiche audio liée au corpus est détachée lors de la suppression, à gérer séparément dans Audio & Zikr. Les données sociales liées à une œuvre communautaire (commentaires, clubs, etc.) peuvent être supprimées par les contraintes de cascade mais ne sont pas incluses dans le JSON éditorial. La sauvegarde JSON est une archive de sécurité, pas un format de réimportation directe. Les journaux éditoriaux sont conservés (la contrainte FK du journal corpus est supprimée pour permettre cela).
Le script ajoute des restrictions de lecture sur les tables des archives, sans ouvrir les droits existants si RLS était déjà active. Si RLS était inactive, il active RLS avec uniquement une politique de lecture respectant les privilèges existants ; les écritures historiques passent désormais par la base/administration selon les politiques existantes. Vérifier toute intégration ancienne qui dépend d'écritures publiques.
Les dépendances réelles ajoutées manuellement dans la base peuvent bloquer la suppression : une erreur annule toute la transaction ; ne pas désactiver les contraintes pour contourner ce blocage.
