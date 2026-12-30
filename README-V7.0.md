# FaydaReads V7.0 — livraison cumulative V6.3 à V7.0

## Installation manuelle (depuis V6.2)
1. Faire une sauvegarde du projet et de la base. Tester d'abord en recette.
2. Exécuter **une seule fois**, en entier, dans Supabase SQL Editor :
   `database/install-library-v7.0.sql`. Si V6.2 n'est pas déjà installée,
   suivre d'abord README-V6.2.md et ses prérequis. La migration est additive,
   transactionnelle ; elle ne modifie ni ne publie les textes existants.
3. Copier les fichiers dans le projet local, en conservant .git et le vrai .env.local.
   Le ZIP contient un .env.local vide de valeurs. Ne jamais pousser des secrets.
4. npm install ; npm run build ; npm run dev (dans le dossier du projet).
5. En recette, tester la connexion de deux comptes éditoriaux distincts et les parcours
   ci-dessous. Ensuite seulement pousser sur GitHub pour déclencher Vercel.

## V6.3 — Sources et éditions
Administration → Sources & éditions. Choisir un ouvrage déjà enregistré.
Créer une source privée (édition, manuscrit ou document numérique), saisir la référence
attestée, le détenteur, la date lorsqu'elle est connue, la provenance et les droits.
Le rôle admin confirme la référence ; la fiche vérifiée est figée. Une vérification de
référence ne signifie pas une autorisation de reproduction. Rattacher une source vérifiée
à un brouillon **déjà classé dans le même ouvrage**, avec la page ou le folio. Le rattachement
est conservé ; le changement d'ouvrage est bloqué lorsqu'un lien existe. Les liens et
fiches sont privés, sans fichier de scan importé. Si une fiche est erronée, créer une fiche
correcte ; aucune interface de suppression/correction de lien n'est incluse à ce stade.

## V6.4 — Traductions collaboratives
Administration → Atelier de traduction. Éditeur, relecteur et admin peuvent proposer une
correction FR, EN ou de translittération pour un passage d'un brouillon. Saisir la preuve
et la justification. Le texte actuel est capturé en base. Seul un **autre administrateur**
peut accepter/rejeter, avec justification. Une acceptation applique uniquement le champ
choisi si le brouillon et sa valeur sont toujours compatibles. En cas de modification
concurrente une nouvelle proposition est nécessaire. L'original et le circuit éditorial
restent intacts ; aucune publication automatique. Si tu es seul administrateur, confier
la proposition à un compte éditeur/relecteur distinct. L'atelier liste les 100 propositions
les plus récentes, les 500 premiers ouvrages et les brouillons par pages de 20.

## V6.5 — Synchronisation audio
Corpus → Synchronisation de la récitation. Les outils existants sont conservés :
capture début/fin, URL HTTPS autorisée et validation chronologique. Ajouts : progression
des minutages, accès au premier vers non minuté, écoute depuis un repère, suivi du
vers actif à l'écoute, durée du média chargé et avertissement si un repère la dépasse.
La vérification de durée est indicative, dans le navigateur ; vérifier le média réel
avant de sauvegarder/publier. Aucun MP3 ni transcription n'est généré ou ajouté.

## V7.0 — Explorer
Découvrir → Explorer les espaces, ou /explorer. Un accès aux ouvrages validés, à l'audio,
aux écrits communautaires et aux apprentissages, avec recherche et filtre par source et
recueil/catégorie. Aperçu limité à 60 entrées par source ; le catalogue complet et la
recherche avancée demeurent accessibles. Le registre bibliographique reste privé.
L'interface nouvelle est en français ; les traductions FR/EN et la translittération
des textes restent distinctes de la langue d'interface.

## Vérification
Test SQL local PGlite : `scripts/test-library-v70-rls.mjs`, 84 contrôles réussis.
Build Next.js réussi (26 pages générées), tests navigateur à 390 et 1440 px sur données simulées : création et vérification de source, proposition EN, absence de bouton d’auto-approbation, filtre Explorer, pas de débordement horizontal.
Les migrations précédentes ne sont pas remplacées. Aucun texte n'a reçu une attribution,
une édition ou une traduction inventée. Les données de test sont fictives.
Aucun accès Supabase distant, aucun push GitHub, aucun déploiement.
