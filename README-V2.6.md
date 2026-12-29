# FayḍaReads V2.6 — Gestion des ouvrages

## Installation (projet Supabase de test d'abord)
1. Sauvegarde la base, puis vérifie que les scripts V2.1, V2.2 et V2.4 sont déjà installés dans le bon projet. Ne relance pas les scripts déjà installés.
2. Dans Supabase > SQL Editor, exécute une seule fois `database/install-books-v2.6.sql`. Migration additive, sans suppression ni import automatique. Vérifie que la Data API expose la nouvelle table pour les rôles autorisés si ton projet limite l'exposition. Toutes les nouvelles permissions sont explicites et protégées par RLS.
3. Ouvre le dossier dans VS Code, remplis le fichier `.env.local` déjà inclus avec URL Supabase et clé publique anon/publishable. Ne saisis jamais de clé service_role ou secrète. Le fichier est ignoré par Git.
4. Lance `npm install`, puis `npm run dev`. Si le serveur est déjà lancé, arrête-le puis relance-le après la configuration.
5. Connecte-toi dans Profil puis ouvre /admin. Si aucun administrateur n'existe, suis README-V2.4.md (initialisation via SQL Editor par le propriétaire).

## Créer et publier
- Administration > Ouvrages > Créer un ouvrage : recueil, titre, titre arabe facultatif, auteur vérifié, référence de l'édition, lien HTTPS facultatif d'une couverture dont tu as les droits.
- Sélectionner l'ouvrage créé. Ajouter au choix un texte par saisie manuelle (arabe, phonétique, FR, EN), importer un JSON de poèmes conforme au format existant, ou rattacher un brouillon déjà importé via son identifiant source. L'import JSON conserve les identifiants et ne réécrit pas les existants.
- Renseigner le chapitre, la section/rime, la position unique dans l'ouvrage et, si disponible, une référence de page. Pour un import de plusieurs poèmes, les positions sont successives ; tous partagent la section et la référence saisies. Répartir les fichiers en lots si des sections diffèrent. Un conflit de position arrête le lot ; aucune écriture n'écrase un texte existant.
- Ajouter éventuellement un lien HTTPS de récitation autorisée pour un texte (saisie/rattachement). Les médias restent hébergés ailleurs : pas de stockage ni de génération audio dans cette version. Un lien doit être public, direct, stable et autorisé ; pas d'URL signée contenant un secret. Une couverture externe est chargée lors de l'affichage public ; l'audio ne démarre pas automatiquement.
- Cliquer sur un texte dans la liste de l'ouvrage pour ouvrir son écran Corpus. Enregistrer ou soumettre à relecture. Le texte arabe source reste immuable. Un réviseur distinct de l'importateur et du soumetteur doit valider. L'administrateur peut publier un texte validé ou publier en une opération les textes validés de la page courante (100 maximum).
- L'accueil affiche les ouvrages comportant au moins un texte publié. /ouvrage/[id] affiche le sommaire et les références, le lecteur affiche la source et l'audio si disponible. Les brouillons et ouvrages vides restent privés.

## Limites et décisions
- Les métadonnées du contenant ouvrage sont immuables après création pour éviter qu'une attribution validée change silencieusement. Vérifier les références avant de créer. Les métadonnées d'un poème lié peuvent être corrigées par rattachement tant qu'il est brouillon ou rejeté ; les textes validés ne peuvent pas être reclassés directement. Le classement des 254 poèmes n'est pas automatisé.
- Les chapitres et sections sont des libellés attachés aux textes ; leur ordre suit la position globale. Il ne s'agit pas encore de tables de chapitres indépendantes, ni d'un éditeur de livres entiers hors structure en vers.
- Les 3 sources du catalogue V2.5 restent séparées et les publications antérieures restent visibles, y compris sans nouveau rattachement. Aucune migration ou publication n'a été effectuée sur ton projet réel.
- Test RLS local PGlite : `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-books-rls.mjs` (93 vérifications cumulées). Les comptes et contenus de test ne sont pas publics. Tester Supabase Auth et le vrai projet de préproduction avant déploiement.

- Compilation Next.js et ESLint ciblé réussis ; recette navigateur API simulée : création, saisie, brouillon, publication groupée, sommaire, lecteur mobile. Le corpus source garde son empreinte SHA-256 initiale.
