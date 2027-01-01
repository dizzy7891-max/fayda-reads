# FaydaReads V13.3.1 — stabilisation

Archive cumulative de la V13.3, incluant V13.1.1 et V13.2 ; les données, les textes, les 197 entrées d'Al-Jamiu déjà publiées en production et la charte existante ne sont pas modifiés par cette mise à jour.

## Corrections
- Mes signalements : observe les changements de compte, vérifie l'identité avec Supabase, efface les dossiers affichés à la déconnexion et annule les lectures obsolètes. Pagination par 25, chargement des seuls dossiers du lecteur. Liens directs réactifs aux changements de paramètres d'URL ; UUID validé.
- Interface du lecteur : libellés et erreurs du module de signalement, historique, photos et notifications en français, anglais et arabe. Les contenus saisis ne sont pas traduits automatiquement. L'administration éditoriale conserve certains libellés français.
- Modal : focus rendu au bouton, champs verrouillés pendant l'envoi, protection des envois simultanés ; ajustements petits écrans et zones sûres.
- Historique : requête uniquement à l'ouverture, réutilisation de la page chargée en mémoire pendant que la carte reste montée ; bouton Actualiser. Une fermeture/réouverture ne relance pas le téléchargement.
- Photos : erreurs de décodage compréhensibles, verrouillage des opérations simultanées, suppression de l'aperçu et libération de son URL locale à la fermeture/démontage. Pas de remplacement après confirmation. Pas de téléchargement automatique.
- Administration et notifications : protection des réponses concurrentes, sélection réduite des champs de notification. Aucun polling ajouté.
- Les modifications ne touchent ni le corpus ni les migrations SQL ni le lecteur audio existant. Aucun nouveau service externe.

## Installation manuelle
- Si la V13.3 est déjà installée : **aucune nouvelle migration SQL**. Remplacer le code par cette archive cumulative, préserver les variables d'environnement existantes et les données de production.
- Sinon : consulter README-V13.3.md et appliquer manuellement les migrations manquantes dans l'ordre après sauvegarde et validation sur une copie de la base.
- Tester hors production. Attention aux branches GitHub connectées à Vercel : ne pas pousser sur une branche déclenchant un déploiement sans décision explicite.
- Un nouveau déploiement du code est nécessaire pour rendre les corrections publiques. Aucun push ou déploiement n'a été effectué.

## Contrôles réalisés
- Compilation Next.js de production (Webpack), TypeScript : réussie.
- 51 contrôles SQL PostgreSQL locaux PGlite V13.3 (V13.2 incluse) : réussis.
- Régressions V13.0 et V13.1 : réussies.
- Chromium avec API Supabase simulée : 390 × 844, signalement/PNG réencodé, photo, historique, notifications et marquage lu ; aucune requête anticipée du module. À 320 × 650 : page arabe RTL sans débordement horizontal, réouverture historique sans nouvelle requête, disparition du dossier à la déconnexion inter-onglets.
- Tests reproductibles : scripts/test-v133-rls.mjs, scripts/test-v130.mjs, scripts/test-v131.mjs, scripts/test-v1331-mobile.mjs (fixture scripts/test-v125-server.cjs).
- Limites : navigateur simulé et base locale, pas de recette Safari/iPhone physique ni de vérification Supabase/Vercel réels. Pas de mesure de coût réel en production. Les fonctionnalités audio et la bibliothèque n'ont pas fait l'objet d'une refonte dans cette version ; recette manuelle recommandée avant déploiement.
