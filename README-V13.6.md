# FaydaReads V13.6 — Enrichissement des ouvrages existants

Version cumulative de V13.5. Le mode d'ajout hiérarchique reste inchangé. Le mode de mise à jour ne crée aucune rubrique, aucun texte, aucun passage. Il conserve l'identifiant source, l'identifiant de base, la position, l'édition source originale, la classification, les données audio et le statut. Les favoris, notes et progressions liés aux identifiants ne sont pas supprimés.

## Installation manuelle
1. Sauvegarder la base Supabase et conserver une copie du projet déployé.
2. Vérifier que les migrations antérieures sont appliquées, puis exécuter uniquement database/install-enrichment-v13.6.sql dans SQL Editor. Cette migration installe les fonctions et l'historique sans réécrire les œuvres.
3. Intégrer la version cumulative dans le dépôt, conserver les variables Vercel existantes. Compiler et tester avant déploiement. Déployer manuellement une seule fois lorsque prêt. Ne pas exécuter les anciens scripts à nouveau.

## Enrichir Kâshif al-Ilbâs
Administration > Ouvrages et recueils > ouvrir l'ouvrage déjà rempli > Import hiérarchique JSON.
Sélectionner « Mettre à jour les textes existants », choisir le fichier multilingue v6, laisser la correction arabe désactivée (sauf édition vérifiée), puis prévisualiser. Chaque ID et position de texte, et chaque ID et position de passage, doivent correspondre. Les titres arabes et le nombre de passages sont également vérifiés. Les rubriques du fichier ne sont pas appliquées.
Vérifier chaque différence avant/après, renseigner le motif et la référence, confirmer et appliquer. Les textes existants publiés sont alors actualisés immédiatement ; les brouillons, textes à corriger ou approuvés ne changent pas de statut. Les textes en relecture ou retirés sont refusés. Les champs vides ou nuls sont ignorés. Une modification concurrente rend la prévisualisation périmée. Aucun changement si l'une des vérifications échoue.
L'administrateur peut autoriser explicitement la correction du texte arabe des passages ; l'arabe source n'est jamais écrasé. Les traductions déjà présentes sont conservées si les nouveaux champs sont vides : vérifier leur cohérence avec l'arabe révisé. Ni les titres, ni les divisions, ni les références bibliographiques ne sont modifiés par ce mode.
Journal de décisions visible dans le corpus ; instantanés avant/après conservés dans une table interne non exposée (pas d'outil de restauration automatique).

## Vérifications et limites
- scripts/test-v136-rls.mjs : tests PostgreSQL locaux via PGlite, migrations réinstallables, interdiction anonyme/éditeur, identité et statuts conservés, source immuable, valeurs vides, validation explicite, conflits, prévisualisation périmée, publication existante et audit.
- KASHIF_DIR=/chemin/vers/fichiers permet le test optionnel des dix fichiers d'import et du manifeste cumulatif réel. Les 12 identifiants ont été reconnus ; le fichier de travail disponible contient des changements sur 5 passages du préambule, 10 champs. Il ne contient pas encore une traduction intégrale validée.
- Les fonctions privilégiées sont limitées à l'administrateur, avec search_path vide et autorisations explicites ; la base réelle n'a pas été interrogée ni modifiée.

Tests : 30 contrôles réussis (dont le fichier réel), TypeScript vérifié localement.
