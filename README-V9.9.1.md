# FaydaReads V9.9.1 — Finitions du patrimoine et du lecteur

## Changements
- Sur l'accueil, « Le patrimoine de la Fayḍa » remplace « Le patrimoine validé » ; les archives du patrimoine, recueils et ouvrages, Plumes de la Fayḍa et les voix de la Fayḍa sont mieux distingués.
- Les recueils structurés apparaissent après le patrimoine publié, avant les archives. L'invitation à écrire et les liens secondaires suivent les contenus.
- Le titre de l'extrait pilote de Rûḥ al-Adab s'affiche en arabe et en caractères latins ; les vers 1–10 sont signalés comme extrait. Les bornes explicites du titre sont séparées du titre d'affichage. L'absence de bornes n'est pas une preuve qu'un ouvrage est intégral.
- Le catalogue propose un filtre pour les extraits identifiés. Les titres, identifiants et vers stockés dans la base restent inchangés. Le nom d'auteur mal ponctué du pilote est corrigé à l'affichage.
- Le sélecteur de présentation du texte est placé dans Réglages sur le lecteur du patrimoine publié. La présentation ne change pas l'arabe source ni la progression.
- Zone système mobile : viewport-fit contain et masque de secours opaque pour l'espace supérieur réservé. Le résultat doit encore être confirmé sur un véritable iPhone en mode application autonome.
- La copie HTML et les nouveaux téléchargements hors connexion conservent la mention d'extrait.

## Installation
Si la V9.9 est déjà installée, aucun nouveau script SQL n'est nécessaire. Les migrations existantes sont identiques. Si l'installation V9.9 n'a pas encore été faite, suivre README-V9.9.md pour la migration de l'administrateur principal.

1. Sauvegarder le projet, la base et les brouillons/favoris locaux importants.
2. Reporter les fichiers dans le dépôt existant, sans écraser .git ni le fichier .env.local renseigné.
3. Dans le projet : `npm install`, puis `npm run build`, puis `npm run dev`.
4. Vérifier l'accueil, l'extrait de Rûḥ al-Adab, les réglages du lecteur, la traduction anglaise, la reprise de lecture et l'accès administrateur.
5. Mettre à jour le dépôt connecté à Vercel et contrôler le déploiement. Aucune mise en ligne n'a été effectuée depuis cet espace de travail.
6. Sur iPhone, fermer et rouvrir l'application installée après le déploiement. Ne pas supprimer l'application ou ses données avant sauvegarde : les brouillons et autres données locales pourraient être perdus.

## Vérifications
Le build Next.js et TypeScript passent avec des paramètres Supabase fictifs. Le test `node scripts/test-v991.mjs` vérifie la transformation d'affichage du pilote. Les dossiers database, imports et data n'ont pas changé par rapport à V9.9.

Aucun accès à la base de production n'a été utilisé. Les dispositions réelles d'iOS et les contenus publiés doivent être contrôlés après déploiement.

Tests navigateur Chromium, données fictives : 320, 390 et 1440 px ; ordre accueil, titre bilingue, filtre visuel extrait, déplacement des réglages, traduction anglaise, reprise après rechargement et absence de débordement horizontal. Tous réussis.
