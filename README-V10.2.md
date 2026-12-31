# FaydaReads V10.2 — Fiche ouvrage et sommaire

Suite de V10.1. La fiche publique de chaque ouvrage est désormais compacte et dédiée à la lecture, indépendamment des styles administratifs.
- Couverture configurée par l'administration si disponible ; couverture typographique vert et or de remplacement, sans prétendre reproduire une édition originale. Les images externes restent désactivées en mode économie de données et en cas de chargement échoué.
- Titre arabe et titre de catalogue, auteur, collection, nombre de textes publiés. La source est conservée dans un volet consultable.
- Reprendre la lecture, lire depuis le début et commencer la lecture gardent les routes et les positions existantes.
- Un seul sommaire compact, avec recherche arabe ou phonétique (sans diacritiques), filtre par rubrique et arborescence. Les titres sont séparés des numéros, avec direction RTL explicite. Les sections et numéros de la source sont conservés ; les résultats restent dans l'ordre de lecture.
- La transcription est tirée des métadonnées publiques ou du premier hémistiche uniquement si celui-ci correspond au titre. Aucun texte ou translittération manquant n'est inventé ; aucun poème entier n'est téléchargé pour le sommaire.
- La gestion des retraits et suppressions V10.1 reste inchangée. Voir README-V10.1.md pour toutes les règles éditoriales, les ouvrages préparés et les copies privées des JSON.
- Pas de migration SQL supplémentaire si V10.1 est déjà installée. Ne pas réimporter les ouvrages existants.

## Déploiement
Copier dans le projet existant sans éliminer les paramètres (.env.local, .vercel et .git), puis npm install, npm run build et npx vercel --prod. Préserver les sauvegardes et les migrations existantes.

## Vérifications locales
Compilation de production et TypeScript réussis. Régressions unitaires de lecture et de sommaire réussies. Tests navigateur à 320, 390 et 1440 px : fiche, recherche, filtre, navigation et reprise. Gestion administrative : ouverture du dialogue, retrait, restauration, sauvegarde et suppression simulée vérifiés avec un service de données de test. Aucune modification de la base de production ni déploiement réel.
