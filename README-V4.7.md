# FaydaReads V4.7 — lot cumulé V4.2 à V4.7
Ce paquet remplace les fichiers V4.1 sans réinitialiser la base. Il conserve les archives, le corpus, les comptes, la modération et les fonctionnalités précédentes.

## Installer
1. Sauvegarder la base et les fichiers Storage, idéalement tester sur un projet de recette distinct. Garder la copie précédente du code.
2. Dans SQL Editor du bon projet, exécuter intégralement `database/install-v4.7.sql`. Si V4.1 n'est pas encore installée, exécuter d'abord `database/install-audio-v4.1.sql`. Les migrations V2–V4.1 déjà installées ne doivent pas être rejouées. Les nouvelles tables ont les droits Data API explicites et RLS; vérifier leur exposition dans les réglages Data API si nécessaire. Ne pas désactiver RLS.
3. Remplacer les fichiers du projet en conservant `.git` et le vrai `.env.local` (celui du ZIP est vide). Ne jamais inclure la clé secrète/service_role.
4. `npm install`, `npm run build`, puis commit/push sur le dépôt GitHub voulu et vérifier le déploiement Vercel.

## Contenu et limites
- **V4.2 :** lecteur de la médiathèque conservé entre les navigations Next.js, listes audio locales séparées par compte, sauvegarde/récupération explicite dans le compte (remplacement confirmé, pas de fusion automatique). Les listes invitées restent séparées; seuls les titres publiés et chargés s'affichent. Audio hors connexion dans la bibliothèque dédiée : jusqu'à 20 copies, 150 Mio au total, 25 Mio par fichier; les données locales peuvent être effacées par le navigateur. Aucun fichier MP3 fourni. Le navigateur/OS peut interrompre la lecture en arrière-plan; un rechargement complet l'arrête. Une copie hors connexion autorisée ne peut pas être révoquée à distance. Les minutages et la répétition des vers du lecteur éditorial existant restent disponibles pour les récitations HTTPS déjà configurées; il n'y a pas de minutage automatique des MP3 importés.
- **V4.3 :** centre Mon apprentissage, calendrier des révisions basé sur les mémorisations existantes, accès direct au passage pour réviser. Les révisions restent locales, sans notifications programmées ni synchronisation serveur.
- **V4.4 :** accès rapide aux abonnements, aux clubs, aux auteurs et aux statistiques; filtre de langue dans les publications communautaires. Les commentaires, clubs, défis, fil et notifications existants sont maintenus.
- **V4.5 :** export JSON du brouillon ouvert, éditeur existant avec aperçu, ordre des chapitres, styles de couvertures, statistiques et publication progressive. Une publication programmée nécessite toujours une validation et une action de publication par un modérateur; aucun cron ajouté. L'export est une copie personnelle, pas une fonction de restauration de la base.
- **V4.6 :** sélecteur FR/EN/AR/WO sur la navigation principale et Mes espaces, RTL sur les zones traduites, filtre de langue, atelier de propositions FR/EN/WO pour œuvres publiées. Administration > Traductions : relecture et décision par un administrateur distinct. Acceptée signifie admissible pour intégration manuelle, pas publiée. Le corpus ne change pas. Les écrans secondaires demeurent en français et les libellés wolof sont à relire par un locuteur. Le lecteur conserve ses traductions FR/EN existantes; le wolof n'est pas ajouté automatiquement.
- **V4.7 :** journal des créations, modifications et suppressions de fiches audio, réservé aux administrateurs, export paginé JSON; contrôle de lancement mis à jour. Le journal ne couvre pas les accès ni les opérations Storage. Les anciens rôles et la MFA restent en place. Ce n'est pas un audit complet de sécurité en production.

## Sauvegarde et restauration manuelles
- Exporter la base selon la procédure Supabase et sauvegarder séparément le contenu réel du stockage, notamment le bucket privé fayda-audio-v41. Ne pas stocker de secrets dans Git.
- Vérifier la date, l'intégrité et l'accessibilité de ces copies. Tester une restauration dans un projet distinct, jamais directement en production.
- Contrôler : compte admin/MFA, droits de deux membres différents, accès anonyme aux seuls MP3 publiés, retrait, traductions, puis tests mobile.
- Pour un retour au code V4.1, redéployer le commit précédent; les nouvelles tables sont additives et peuvent rester présentes. Ne pas supprimer les tables sans sauvegarder les données nouvelles. Ne pas relancer les anciennes migrations destructrices.
