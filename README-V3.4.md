# FaydaReads V3.4 — Sécurité et gestion des membres

Mise à jour additive, sans changement de corpus. Aucun SQL ne doit être relancé des versions antérieures.

## 1. Déployer la version

Conserver le dossier .git et le fichier .env.local déjà renseigné sur le Mac. L'archive contient un modèle .env.local vide ; ne pas écraser les valeurs locales existantes. Aucune clé secrète ni mot de passe dans ce fichier ou sur GitHub. Continuer à utiliser le même projet Supabase et Vercel.

- Copier les fichiers de la nouvelle version dans le dossier du dépôt local.
- `npm ci`, puis `npm run dev`.
- Vérifier le site local, puis `git add .`, `git commit -m "FaydaReads V3.4"`, `git push origin main`.
- Vérifier que le déploiement Vercel est Ready et correspond au nouveau commit.

## 2. MFA TOTP (facultative au départ, recommandée)

Depuis Profil > Sécurité du compte, ou Administration > Sécurité, configurer une application TOTP. Scanner le QR, confirmer les six chiffres, puis tester une déconnexion et une reconnexion dans une fenêtre privée. Conserver l'accès à l'authentificateur ; ne pas diffuser le QR ni la clé manuelle. L'application ne propose pas de suppression directe d'un facteur vérifié, ni de codes de secours. En cas de perte, contacter le propriétaire du projet Supabase pour une récupération vérifiée ; garder accès au tableau de bord Supabase.

Si le facteur est déjà activé, l'administration exige sa vérification à la connexion. À ce stade, ce blocage d'interface n'est pas une garantie contre les appels directs à la base : l'étape 4 permet de l'imposer aux opérations qui dépendent du rôle administrateur. Les suspensions, elles, exigent AAL2 en SQL dès l'étape 3.

Documentation officielle : https://supabase.com/docs/guides/auth/auth-mfa/totp

## 3. Gestion des membres (SQL manuel)

Exécuter une seule fois `database/install-members-v3.4.sql` dans SQL Editor, après la mise en place des installations communautaires V2.1 à V3.0. Le script est transactionnel ; si une erreur apparaît, arrêter et examiner le message. Il ne crée aucun compte, ne supprime aucune donnée et ne change pas les mots de passe.

Le menu Membres permet de rechercher les profils publics inscrits, voir leur statut, suspendre et réactiver avec un motif et une confirmation. Seuls les administrateurs à AAL2 peuvent modifier la suspension. L'équipe éditoriale et les modérateurs sont protégés ; retirer leurs rôles avant de pouvoir suspendre un membre non admin. Le contrôle exclut le compte administrateur lui-même et les autres administrateurs. Les rôles nouveaux ne peuvent pas être attribués à un membre suspendu via l'interface.

Une suspension n'est pas un bannissement Supabase Auth : connexion, lecture, signalements et collections personnelles restent accessibles. Les nouveaux textes, modifications et suppressions de textes, commentaires, likes, abonnements, clubs, profils et éditions communautaires sont bloqués par des politiques RLS restrictives. Les textes publiés restent visibles. Les avatars (si installés), notifications et collections privées ne sont pas suspendus. La liste ne contient pas les comptes sans profil public ; pas de consultation de leurs données Auth privées, ni de suppression de compte. Les motifs sont visibles par le membre concerné et les administrateurs.

## 4. Seulement après un test MFA réussi : enforcement SQL facultatif

NE PAS lancer immédiatement `database/OPTIONAL-enforce-admin-mfa-v3.4.sql`. Attendre que chaque administrateur dispose d'un authentificateur TOTP vérifié et ait retesté une nouvelle session. Le script refusera l'installation si un administrateur n'a pas de facteur TOTP vérifié. Il exige AAL2 au niveau des fonctions de contrôle du rôle administrateur ; les autres rôles éditoriaux restent inchangés. Un administrateur qui possède séparément un rôle modérateur conserve les permissions propres à la modération (distinctes du rôle admin).

Après activation, à AAL1 le bouton d'administration du profil peut disparaître : ouvrir Sécurité du compte puis vérifier le code et retourner à l'administration. Si un problème survient, le propriétaire du projet peut restaurer l'ancien contrôle de rôle en exécutant `database/ROLLBACK-admin-mfa-v3.4.sql` dans SQL Editor. Le rollback n'enlève pas les facteurs MFA individuels et ne désactive pas l'exigence AAL2 des suspensions.

## 5. Vérifications

`scripts/test-members-rls.mjs` : tests PostgreSQL locaux avec PGlite et simulation des rôles/JWT, pas de connexion au Supabase de production. Avant l'activation réelle, tester sur un compte non administrateur dédié, ne pas suspendre un vrai membre comme test. Vérifier la connexion réelle et AAL2 avec le propre authentificateur de l'administrateur.

Résultats de la recette locale : compilation Next.js et TypeScript réussie ; ESLint ciblé sans erreur ni avertissement ; 25 assertions SQL réussies avec PGlite ; parcours navigateur mobile AAL1/AAL2 simulé réussi (accès initial, challenge TOTP, réouverture de l'administration, verrouillage/déverrouillage du bouton Suspendre). Les essais n'utilisent aucun vrai mot de passe ni projet Supabase. L'enrôlement réel TOTP, les paramètres Auth et les migrations en production restent à vérifier manuellement.
