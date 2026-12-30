# FaydaReads V6.2 — Classification bibliographique vérifiée
Version cumulative depuis V6.1.

## Installation
- Sauvegarder la base et le code ; tester d'abord en recette.
- Si V6.0 est installée, exécuter entièrement et une seule fois dans SQL Editor `database/install-library-v6.2.sql`. V6.1 n'avait pas de migration. Si V6.0 ou V5.1 manque, suivre leurs guides d'installation avant celle-ci.
- Copier les fichiers du ZIP sans écraser le vrai .env.local ni .git. Le .env.local livré est vide.
- npm install ; npm run build ; npm run dev. Vérifier les droits et le classement en recette avant de pousser sur GitHub et déployer Vercel.

## Circuit de classement
1. Importer les textes avec « Préparer le corpus » (V6.1), comme brouillons privés non rattachés. Ne pas attribuer un diwan faute de preuve.
2. Dans Ouvrages, créer la fiche de l’ouvrage et saisir l’édition vérifiée ; créer les rubriques attestées, puis les publier (parents avant enfants).
3. Administration éditoriale → Classification. Choisir l’ouvrage et une rubrique publiée. L’atelier liste uniquement les brouillons non rattachés (maximum 10 000 ; 20 textes par lot).
4. Le nom d’auteur doit correspondre exactement à celui de la fiche ouvrage. Le recueil du brouillon doit être Non classé ou correspondre au recueil choisi. En cas d’écart vérifier l'attribution et corriger explicitement le brouillon dans Corpus, jamais par un remplacement automatique.
5. Consulter la source (premier passage, incipit, rubrique d’origine) et le texte complet via Ouvrir. Sélectionner les textes confirmés pour cette rubrique. Saisir la position absolue de chaque poème dans l'ouvrage et sa référence (édition/tome/page ou folio). Vérifier les positions occupées.
6. Cocher la confirmation bibliographique et classer. Le lot est atomique : une collision, une modification concurrente, une référence vide ou un état incompatible annule la totalité.
7. Les textes demeurent au statut brouillon, avec le même identifiant, arabe original et versions dérivées. Ils ne sont pas visibles du public. Soumettre à relecture et suivre le circuit éditorial habituel. Pour un brouillon rejeté, le remettre en brouillon dans Corpus avant classement ; les textes déjà attachés utilisent l’atelier Ouvrages existant.

La migration ajoute une fonction RPC security invoker, appelée seulement par le rôle admin effectif, avec les droits et triggers existants et sans nouveau privilège sur les tables. Aucun nouveau tableau ni changement de statut ou de contenu n'est effectué par son installation. Le formulaire exige une preuve saisie par l’administrateur mais ne certifie pas en lui-même l’authenticité de la source. Aucune correspondance entre les 254 poèmes et les diwans n’a été inventée. Les références d'édition et droits de reproduction restent à vérifier.

## Vérifications
- Logique : validation des positions, références, compatibilité et doublons.
- 59 contrôles du schéma éditorial local (PGlite) couvrant les migrations V5.1, V6.0 et V6.2, y compris interdiction pour les rôles non-admin, conflits, atomicité, préservation des passages et non-publication.
- Build Next.js réussi et tests navigateur à 390 et 1440 px sur données simulées. La recette du véritable projet Supabase reste à effectuer par le propriétaire. Aucun accès à la base distante, aucun déploiement.
