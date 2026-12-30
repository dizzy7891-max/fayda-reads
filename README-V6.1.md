# FaydaReads V6.1 — Préparation et recette éditoriale du corpus

Version cumulative issue de V6.0. Aucun changement du schéma SQL ni des droits. Aucun appel à Supabase distant pendant le développement.

## Mise à jour
- Si V6.0 est déjà installée : aucune migration SQL supplémentaire. Sinon, appliquer les migrations V5.1 puis V6.0 selon leurs guides, après sauvegarde et test en recette.
- Copier le nouveau code sans écraser .git ni le vrai .env.local. Celui du ZIP est vide.
- npm install ; npm run build ; npm run dev. Ensuite commit et push après vérification.

## Atelier
Administration éditoriale → Préparer le corpus → Charger un corpus JSON → sélectionner `imports/corpus-diwan.json`.
- Résumé de couverture des textes, phonétiques et traductions ; filtres par rubrique source, incipit, lacunes et numérotation.
- « Comparer les identifiants avec Supabase » effectue une lecture de la base uniquement sur action explicite. Le même identifiant n'est pas une preuve d'identité textuelle ; vérifier les collisions et les éditions avant de rattacher des textes.
- Sélectionner les textes ; aperçu par passage ; exporter la fiche CSV ou le JSON de sélection sans perdre le texte source ni les identifiants.
- « Préparer l'import privé » transfère la sélection vers l'importateur existant sans écrire dans la base. Renseigner l'attribution vérifiée et laisser Non classé tant que le diwan n'est pas établi. Confirmer pour créer des brouillons seulement. Le champ source_provenance conserve les métadonnées d'origine dans les originaux privés des nouveaux brouillons issus de l'atelier.
- La fiche de relecture `imports/Fiche-relecture-corpus-V6.1.csv` est également fournie : identifiants, données originales, couverture, colonnes vides pour diwan/rubrique vérifiés, référence/page, droits et note. Elle sert à documenter le travail ; elle n'est pas importée automatiquement dans la base.
- Rattacher les brouillons à un ouvrage et aux rubriques vérifiées via les outils V5.1/V6.0. Soumettre à relecture, valider puis publier séparément. Aucune affectation automatique d'un diwan sur la seule lettre, aucune traduction générée.

## Audit du corpus fourni
| Indicateur | Valeur |
|---|---:|
| Poèmes | 254 |
| Passages | 4116 |
| Arabe présent | 4116 |
| Phonétique présente | 4111 |
| FR présente | 1314 |
| EN présente | 1313 |
| Poèmes sans diwan renseigné | 254 |
| Poèmes à numérotation source non séquentielle | 3 |

Identifiants à contrôler : livre-116, livre-204, livre-215. Le fichier source signale lui-même une édition inconnue et une attribution à vérifier. Ces statistiques mesurent la présence, pas l'exactitude des traductions. Conserver la source et contrôler les droits de reproduction avant publication. Les données ne sont pas sorties de l'espace privé ni publiées automatiquement.

Tests : scripts/verify-corpus.mjs et scripts/test-corpus-v61.mjs (Node 24 recommandé). Générer la fiche CSV avec `node --experimental-strip-types scripts/test-corpus-v61.mjs --export`. Vérification du build et des écrans via API simulée ; tester dans le vrai projet avant mise en production.
