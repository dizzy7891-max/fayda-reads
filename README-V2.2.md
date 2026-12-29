# FayḍaReads V2.2 — Découverte, fidélisation et modération

La V2.2 est une extension de la V2.1 : aucune suppression ni modification du patrimoine ou du corpus de 254 poèmes. Les nouvelles fonctionnalités concernent exclusivement les publications communautaires.

## Installation (préproduction d'abord)

- Projet neuf : suivre README-V2.1.md, configurer Supabase et exécuter une fois database/install-community-v2.1.sql, puis database/install-discovery-v2.2.sql.
- Projet où V2.1 est déjà installée : sauvegarder la base, puis exécuter seulement database/install-discovery-v2.2.sql, une fois, dans SQL Editor du projet de TEST.
- Vérifier les droits d'accès Data API du projet et les règles RLS. Utiliser uniquement la clé publique dans NEXT_PUBLIC_SUPABASE_ANON_KEY ; jamais de clé service_role dans le navigateur.
- Installer les dépendances : npm ci ; lancer npm run dev ; ouvrir /communaute. Créer des comptes auteur, lecteur et modérateur distincts, comme dans README-V2.1.md. Faire une recette sur Supabase réel avant de déployer.

## Nouveautés

- Classements : jusqu'aux 100 œuvres publiées les plus appréciées, départagées par les commentaires puis par la date ; aucun chiffre inventé ni compteur de vues.
- Pour toi : suggestions parmi les œuvres classées, selon les auteurs suivis et les catégories des œuvres enregistrées. Les suggestions excluent ses œuvres et les œuvres déjà enregistrées.
- Collections : créer une liste par son nom lors de l'enregistrement d'une œuvre, ajouter la même œuvre à plusieurs listes, retirer une œuvre. Les collections sont privées et synchronisées ; une liste vide disparaît. Aucun partage public.
- Notifications internes : décisions de modération, appréciations, commentaires, nouvelles œuvres des auteurs suivis postérieures à l'abonnement. Actualisation à l'ouverture et bouton Actualiser ; marquage global comme lu synchronisé. Ce flux dérive des événements encore présents ; il ne s'agit pas d'un journal immuable, ni de notifications push/e-mail. Les notifications anciennes peuvent disparaître si le contenu ou l'interaction est retiré.
- Statistiques auteurs : appréciations et commentaires des 100 dernières œuvres publiques de son propre compte.
- Signalement : motifs et texte facultatif sur les œuvres et commentaires ; file privée des modérateurs, clôture manuelle après examen. Clôturer un rapport ne retire pas le contenu. Le retrait se fait via la modération V2.1. Les rapports sont conservés tant que le contenu associé existe ; la suppression du contenu entraîne leur suppression en cascade. Pas encore de journal d'audit permanent ni d'anti-spam avancé.

## Sécurité et recette

Les trois nouvelles tables ont RLS, les fonctions de lecture sont SECURITY INVOKER et les permissions sont explicites. Les rapports n'exposent pas leur auteur au public, et les liens d'abonnement restent privés. Les 53 assertions cumulées V2.1+V2.2 s'exécutent avec PGlite et un schéma auth simulé via scripts/test-discovery-rls.mjs. Voir README-V2.1.md pour PGLITE_MODULE.

Recette réelle indispensable : authentification par e-mail ; création de profils ; approbation ; appréciations/commentaires ; sauvegarde sur deux appareils ; signalement/traitement ; contrôle des accès depuis des comptes différents. L'ancienne interface AdminGuard ne constitue pas une protection serveur et nécessite toujours un audit avant ouverture publique. Aucun déploiement ni modification de la base de production dans cette livraison.
