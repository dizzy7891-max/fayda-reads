# FayḍaReads V2.4 — Administration et patrimoine éditorial

## Installation sur un projet de préproduction uniquement

1. Sauvegarder la base. Installer les scripts V2.1 et V2.2 selon leurs guides s'ils ne sont pas déjà installés. Configurer la clé API publique et l'URL Supabase dans .env.local ; ne jamais exposer de clé service_role.
2. Exécuter une seule fois database/install-admin-v2.4.sql dans SQL Editor du projet de test. Il ajoute les tables de rôles, de corpus, de catalogue publié et d'historique. **Il révoque également les droits d'écriture directs des rôles anon et authenticated sur works, verses, verse_revisions et verse_comments (si présents).** Cela rend l'ancien studio et les anciennes corrections en lecture seule. Aucune ligne historique n'est supprimée. Vérifier les droits éventuellement hérités d'autres rôles, fonctions RPC ou vues historiques et vérifier toutes les politiques SELECT historiques avant production.
3. Créer un compte Supabase Auth par e-mail, puis récupérer son véritable UUID dans Authentication → Users. Le propriétaire de base initialise le premier administrateur via SQL Editor :
   ```sql
   insert into public.fayda_admins(user_id) values ('UUID_REEL_DU_RESPONSABLE');
   ```
   Ne pas mettre cet UUID dans le client. L'administration ne peut pas créer d'autres administrateurs ; seul le propriétaire de base le fait. Les collaborateurs peuvent créer leur profil public depuis l'espace communautaire.
4. Installer les dépendances (`npm ci`), exécuter `npm run dev`, se connecter depuis le profil de la bibliothèque et ouvrir /admin. Attribuer les rôles éditeur, réviseur, modérateur communautaire à des comptes distincts. Supprimer un rôle révoque l'accès aux données par RLS, même si une interface était encore ouverte. Pour la modération communautaire, un administrateur doit recevoir ce rôle distinct s'il veut participer à cette file.
5. Importer explicitement imports/corpus-diwan.json depuis l'onglet Importer JSON. Le fichier est conservé en privé dans le ZIP et ignoré par Git. Ne pas le déplacer dans public/. Renseigner l'attribution vérifiée. Le rattachement aux recueils est à confirmer : les poèmes ne sont pas classés arbitrairement.

## Circuit éditorial
- Éditeur/admin : importer en brouillons privés, corriger phonétique et traductions, renseigner recueil et auteur, soumettre. Le texte arabe source et les métadonnées originales sont immuables. Import par lots de 15 et dédoublonnage des identifiants, jamais d'écrasement ; interruption partielle possible, relancer le fichier.
- Réviseur/admin distinct de l'importateur ET du dernier soumetteur : relire et valider, ou renvoyer à correction avec un motif. La validation ne rend pas l'œuvre publique, et ne génère aucune traduction manquante.
- Administrateur : publier seulement une œuvre validée et classée, ou la retirer. La projection publique est générée transactionnellement avec les champs nécessaires, sans les métadonnées privées; la copie source et l'historique restent privés.
- /patrimoine : catalogue du nouveau patrimoine publié, intégré au lecteur V2.3 et accessible depuis la bibliothèque. Le catalogue et les URL historiques restent accessibles en lecture seule. Un rapprochement et contrôle des doublons entre ancien catalogue et nouveau corpus est nécessaire avant publication réelle.
- Équipe : gestion des rôles des profils déjà existants (pas de création d'utilisateurs Auth ou lecture de leurs e-mails). Le tableau de bord affiche des comptages exacts des états du corpus, des profils publics et œuvres communautaires publiées; il ne s'agit pas d'analytics de fréquentation.
- Journal : import et transitions d'état horodatés avec acteur, pas un historique de chaque frappe/correction. Aucun effacement du corpus via l'interface. Les opérations sont soumises aux droits serveur Supabase.

## Sécurité et changements hérités
L'ancien système de code secret, de rôle sessionStorage, de publication directe et de génération IA non authentifiée est désactivé. /api/verify-admin et /api/generate renvoient HTTP 410. /publish dirige vers l'atelier communautaire ou l'administration. Sur le lecteur historique, le mode classique reste disponible en lecture seule ; les anciennes interfaces de correction et de commentaire sont retirées, sans effacer leurs données. Pour les suggestions sur les textes historiques, il faudra migrer les anciennes révisions vers un circuit vérifié.

Les nouveaux contrôles reposent sur Supabase Auth, les grants, RLS et fonctions/trigger à privilèges minimaux; le journal est alimenté par un trigger interne à schéma non exposé. L'installation ne force pas encore MFA/AAL2 et ne constitue pas un audit complet des fonctions, vues, rôles et politiques legacy existants. Vérifier l'activation MFA, les limites de requêtes et les paramètres d'authentification avant ouverture. Aucun accès service_role dans le client. Aucune modification de production.

## Vérifications locales
- `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-admin-rls.mjs` : 75 assertions cumulées V2.1–V2.4, import effectif des 254 poèmes en brouillon privé dans une base PostgreSQL embarquée simulant auth ; publication/retrait d'un texte fictif et permissions testées. Aucun texte réel publié.
- `node scripts/verify-corpus.mjs` : 254 poèmes, 4 116 vers et fichier source inchangé.
- `node --experimental-strip-types scripts/test-reading.mjs` : tests V2.3.
- Tests navigateur avec API simulée : refus du rôle falsifié dans sessionStorage, import JSON, publication, tableau de bord, équipe, nouveau patrimoine et lecture mobile à 390 px. Compilation Next.js réussie.
- Tester ensuite Supabase Auth/PostgREST réels avec quatre comptes (administrateur, éditeur, réviseur, lecteur), les permissions de l'ancien schéma, les URL d'e-mail et les transactions, avant déploiement GitHub/Vercel.
