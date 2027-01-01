# FaydaReads V13.4 — Apprentissage et mémorisation des qasidas

Mise à jour cumulative basée sur la V13.3.1. Elle conserve la charte indigo/cuivre, les ouvrages, les textes publiés, leur hiérarchie, les signalements et les fonctionnalités de lecture et d'écoute existantes.

## Parcours du lecteur
- Ouvrir un texte, puis « Mémoriser ce texte ». Choisir une série de passages, le texte entier, les nouveaux passages ou les révisions dues. Les séances sont limitées à 30 passages ; reprendre une série plus loin lorsque nécessaire.
- Choisir 1, 3, 5 ou 10 répétitions manuelles, puis compléter les mots masqués, réciter de mémoire (ou saisir une réponse facultative), révéler le passage et s'auto-évaluer. Le titre est masqué pendant l'exercice pour ne pas suggérer le premier vers. Passer sans évaluer est possible.
- Arabe vocalisé, traductions françaises ou anglaises selon les contenus disponibles ; en cas d'absence, la langue de remplacement est annoncée.
- Les évaluations alimentent le calendrier de révisions espacées existant. Les objectifs quotidiens sont partagés avec « Mon apprentissage », où figurent les résultats par texte et les échéances. Les évaluations n'affectent pas la progression de lecture ni les textes publiés.
- Les réponses libres ne sont pas conservées. Pas de reconnaissance vocale, de notation automatique, ni de nouveau système audio. Le lecteur audio existant demeure disponible hors de l'entraînement.
- L'entraînement utilise le stockage local et les mécanismes de révision/synchronisation déjà présents ; aucun nouvel appel réseau ni service externe n'est requis. Une perte du stockage local peut effacer les résultats non sauvegardés.

## Installation manuelle
1. Conserver les variables d'environnement existantes et sauvegarder le projet.
2. Remplacer le code avec cette version cumulative ; npm ci, puis npm run build et tester hors production.
3. Si V13.3/V13.3.1 est déjà installée, aucune migration SQL supplémentaire. Sinon, appliquer uniquement les migrations antérieures manquantes, dans l'ordre (voir README-V13.3.md).
4. Un nouveau déploiement Vercel est nécessaire pour la mise en ligne. Ne pas pousser sur une branche connectée à un déploiement automatique sans décision explicite. Aucun déploiement, push ni modification de Supabase en production n'a été effectué.

## Contrôles
- Tests locaux de sélection, masquage, progression et échéances : scripts/test-v134.mjs.
- Régression apprentissage : scripts/test-v97.mjs.
- Sécurité SQL : scripts/test-v133-rls.mjs (51 contrôles locaux, V13.2 incluse).
- Compilation Next.js de production et contrôle mobile Chromium avec API simulée : scripts/test-v134-mobile.mjs ; régression signalements scripts/test-v1331-mobile.mjs.
- Ces tests ne remplacent pas une recette sur iPhone/Safari physique et sur les véritables services Supabase et Vercel. Pas de mesure de coûts en production.
