# FaydaReads V8.0 — livraison cumulative V7.1 à V8.0

## Installation depuis V7.0
1. Sauvegarder le code et la base Supabase et prévoir un environnement de recette.
2. Dans SQL Editor, exécuter **une seule fois en entier** database/install-library-v8.0.sql.
   Prérequis : V7.0 et gestion des membres V3.4 déjà installées. Si une migration précédente
   manque, suivre les guides historiques dans le ZIP. Cette migration ne contient que deux
   nouveaux tableaux privés, leurs règles RLS et les fonctions associées ; elle n’importe
   ni ne retire aucun texte existant lors de son installation.
3. Remplacer le code local sans remplacer .git ni les vraies valeurs de .env.local.
   Le fichier fourni ne contient aucune clé réelle. Éventuellement configurer NEXT_PUBLIC_SITE_URL
   avec l'origine HTTPS du domaine officiel ; par défaut, l'adresse Vercel existante est utilisée.
4. Dans le terminal du projet : npm install, npm run build, npm run dev.
5. Tester en recette, puis git add ., git commit -m "FaydaReads V8.0", git push origin main.
   Vercel doit être relié au dépôt et disposer des mêmes variables publiques Supabase.

## V7.1 — Stabilisation et sécurité
- Les accès aux nouvelles tables sont explicitement limités via RLS et droits SQL.
- Aucun administrateur ne peut lire les sauvegardes de lecture d'autrui via le client.
- Les signalements ne sont accessibles qu'à l'auteur du signalement et aux modérateurs/admin.
- Les actions indépendantes sont protégées côté base ; aucun secret ni service_role dans le client.
- Aucun changement des textes, des clés d'authentification ou de la chaîne de validation précédente.

## V7.2 — Synchroniser les lectures
Profil → Synchroniser mes lectures (également dans Mes espaces).
Connecte-toi sur les deux appareils au même compte. Sur le premier, Vérifier la sauvegarde puis
Envoyer cet appareil ; sur le second, Vérifier la sauvegarde puis Restaurer sur cet appareil.
Une sauvegarde privée par compte, six catégories : œuvres favorites, positions, notes/surlignages,
passages favoris, passages lus, préférences. Export et restauration JSON locaux inclus.
Les brouillons, mémorisation, activité quotidienne, audio, identifiants et mots de passe sont exclus.
La synchronisation est **volontaire et manuelle**, pas automatique en arrière-plan : elle remplace
le snapshot complet, sans fusion automatique. Les confirmations explicites et la version + génération
protègent contre l'écrasement distant après un changement concurrent ou une suppression/recréation.
Exporter les données locales avant toute restauration ou tout remplacement. Sur un appareil partagé,
les notes locales ne sont pas séparées par compte : ne pas les envoyer si elles ne t'appartiennent pas.
Les données locales restent après déconnexion ; l'espace cloud est isolé par compte et supprimable.
Limite applicative 450 Ko, serveur 500 Ko ; les données trop grandes sont refusées sans envoi.
Ces notes ne sont pas chiffrées de bout en bout : elles sont privées via les droits de la base,
pas inaccessibles au propriétaire technique de la base. Les réglages historiques restent locaux.

## V7.3 — Suggestions de lecture
Découvrir → Explorer les espaces → Suggestions de lecture. Activation volontaire ; favoris, lectures et
thèmes choisis localement déterminent les suggestions. L'algorithme donne une priorité aux recueils et
auteurs déjà lus, puis aux publications patrimoniales validées. Aucun tracking ni service extérieur.
Aperçu limité à 60 œuvres par source ; les suggestions ne garantissent pas l'exhaustivité. Aucun texte
nouveau ni traduction générés. Les anciennes recommandations et les filtres restent disponibles.

## V7.4 — Communauté
Les profils auteurs, abonnements, commentaires, notifications internes et clubs sont conservés.
Nouvelle action « Signaler cette œuvre » sur les œuvres communautaires publiées (hors ses propres textes).
Catégorie et détail facultatif. Un signalement par compte/œuvre ; compte actif requis.
La modération voit une file paginée, motif, contenu signalé et note de décision. Le modérateur peut
marquer examiné, classer sans suite, ou explicitement retirer l'œuvre publiée et traiter le signalement
dans une transaction unique. Le rôle admin éditorial non modérateur consulte et traite les signalements
sans retrait automatique. Les auteurs/reporteurs ne peuvent pas décider sur les conflits d'intérêts.
Le signalement n'est pas publié ; le retrait n'efface pas le texte et permet la révision par son auteur.
L’auteur du signalement peut consulter l’état via les droits SQL ; pas de nouvel écran de suivi ni
de notification push de signalement dans cette version.

## V7.5 — Pilotage
Administration → Pilotage : textes patrimoniaux publiés, sources vérifiées, propositions ouvertes,
signalements ouverts, en plus des indicateurs communautaires et journaux déjà présents.
Les valeurs sont de vrais comptages selon les droits actuels. Pas de compteur fictif, analyse de trafic,
ou statistiques de visiteurs uniques. Les compteurs sont des instantanés, pas des séries historiques.

## V8.0 — Préparation à l'ouverture
Sitemap statique des 10 espaces publics, robots.txt (exclusion des routes privées), métadonnées
et cache de shell PWA versionné. Les pages privées ne sont pas mises en cache par le service worker.
Administration → Lancement : liste V8.0 à cocher après test réel sur la production et sondes de lecture
seule invité/admin sur sauvegardes, signalements, sources et propositions. Le référencement des œuvres
individuelles et la mesure de trafic restent à développer. Les sondes ne constituent pas un audit complet.

## Validation
- 84 contrôles SQL V5.1–V7.0 ; 63 contrôles SQL du module V3.4–V8.0 sur PGlite.
- Build de production Next.js / TypeScript, 28 pages générées.
- Navigateur sur données fictives à 390 et 1440 px : sauvegarde, restauration, conflit, recommandations
  et traitement d'un signalement, pas de débordement horizontal sur les nouveaux parcours.
- robots.txt et sitemap.xml vérifiés sur la production locale.
- Le retrait de publication est testé en SQL ; la base Supabase réelle et Vercel ne sont pas modifiés.
- Aucun scan, MP3, traduction ni attribution d'auteur n'a été inventé.
- Tests réels sur plusieurs comptes, Safari/iOS, Android, réseau faible et sauvegardes distantes
  indispensables avant de déclarer le service officiellement ouvert.
