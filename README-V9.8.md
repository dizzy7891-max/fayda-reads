# FaydaReads V9.8 — Stabilisation mobile

Mise à jour de la V9.7, sans modification du corpus arabe ni des traductions existantes.

## Changements
- Zones de sécurité mobile et barre d'état : fond opaque pour éviter le chevauchement visible du contenu, espacement adapté aux écrans avec encoche.
- Accueil : présentation plus compacte, reprise de lecture prioritaire, recherche limitée aux espaces pertinents.
- Profil : identité publique séparée des coordonnées privées, réglages regroupés, accès administrateur conditionné au rôle, déconnexion en fin de page.
- Administration : navigation regroupée, indicateurs plus compacts et distinction entre données indisponibles et vrais zéros.
- Lecteur : confort sur petit écran, compteur de passages réellement marqués, accès aux modes de lecture et traductions existantes, information de sauvegarde repliable.
- Synchronisation : vérification de la sauvegarde privée, résumé des données, export et restauration JSON moins encombrants. La sauvegarde reste volontaire.
- Atelier communautaire : parcours en quatre étapes (informations, couverture, chapitres, publication), brouillon local, gestion des chapitres et aperçu du texte. Validation éditoriale conservée.
- Avatar : import PNG/JPEG/WebP, HEIC si décodable par le navigateur, limite source de 20 Mo, recadrage carré automatique à 512 px, compression WebP avec repli JPEG. Messages d'erreur plus précis.

## Installation manuelle
1. Sauvegarder le projet actuel et les brouillons locaux importants. Extraire l'archive.
2. Reporter les fichiers dans le dépôt existant, sans écraser le fichier .env.local renseigné ni le dossier .git. Le .env.local fourni contient des valeurs vides et l'IA désactivée par défaut.
3. Si les migrations V9.7 et antérieures sont déjà installées, le seul SQL nouveau est database/install-avatars-v9.8.sql. Depuis le SQL Editor Supabase, l'exécuter manuellement pour autoriser le repli JPEG dans le bucket d'avatars existant. Il vérifie les réglages historiques et ne change pas les politiques RLS.
4. Exécuter dans le terminal :
   npm install
   npm run build
   npm run dev
5. Contrôler l'application locale puis publier via le processus GitHub/Vercel habituel. Ne jamais publier les secrets .env.local.
6. Après déploiement, fermer et rouvrir la PWA pour récupérer la nouvelle version du cache. Ne pas effacer ses données locales sans exporter les brouillons et la progression.

## Vérifications réalisées
- Compilation Next.js réussie avec des variables publiques fictives.
- Tests locaux V9.7, atelier auteur et lecture réussis.
- Chromium avec API Supabase simulée : largeurs 320, 390 et 1440 px, parcours profil/admin, édition et conservation du brouillon, avatar WebP, repli JPEG, vérification de la sauvegarde, navigation et progression de lecture, absence de débordement horizontal dans les vues testées.

## Limites
- Aucun accès ni changement réalisé sur Supabase, GitHub ou Vercel. Les tests ne valident pas les politiques RLS ou les sauvegardes sur le vrai serveur.
- Validation finale nécessaire sur l'iPhone en mode autonome et avec un véritable compte.
- HEIC dépend du décodeur du navigateur : exporter en JPEG si non décodable.
- Le recadrage d'avatar est automatique, pas un outil de recadrage manuel.
- Pas de nouvel éditeur WYSIWYG complet ni d'envoi de couverture personnalisée ; les thèmes de couverture existants et le rendu de prévisualisation sont conservés.
- Pas d'envoi automatique des données de lecture ; l'utilisateur conserve le contrôle. Traductions existantes conservées, pas de nouvelle traduction intégrale de l'interface.
