# FaydaReads V3.2 — Connexion par mot de passe

- Connexion directe par e-mail et mot de passe depuis le bouton Se connecter de l'accueil ou directement /admin.
- La connexion utilise Supabase Auth (signInWithPassword). Le mot de passe n'est pas stocké dans le code ou la configuration.
- Récupération du mot de passe : formulaire Mot de passe oublié, lien vers /auth/reset, puis nouveau mot de passe et confirmation.
- Le lien e-mail historique reste accessible dans le profil public pour la connexion ou l'inscription.
- Le contrôle des droits administratifs existant reste inchangé : RPC fayda_editorial_role et règles RLS. Un compte ordinaire ne peut pas accéder au tableau de bord.
- Aucun changement SQL, aucun changement de corpus, aucune exécution sur Supabase.

## Installation sur un projet existant
Copier components/PasswordAuth.tsx, components/PasswordAuth.module.css, components/FaydaHome.tsx, components/FaydaHome.module.css, components/AdminConsole.tsx et app/auth/reset/page.tsx. Si le correctif V3.1.2 n'a pas encore été appliqué, utiliser également les quatre fichiers corrigés de cette version (voir README-V3.1.2.md). Conserver .git et .env.local de son propre projet. Lancer npm run build avant git commit et git push.

## Configuration manuelle Supabase
- Le fournisseur Email doit être activé dans Auth.
- Authentication > Users : vérifier que le compte existe ; si absent, créer un utilisateur avec son e-mail et un mot de passe personnel. Si présent et mot de passe inconnu, utiliser la récupération du mot de passe, sans supprimer le compte.
- Dans Authentication > URL Configuration, définir Site URL sur https://fayda-reads-1ynw.vercel.app et ajouter https://fayda-reads-1ynw.vercel.app/auth/reset aux Redirect URLs. La réception du lien de récupération dépend de la configuration d'envoi d'e-mails.
- Attribuer le rôle si nécessaire dans SQL Editor, avec l'adresse du compte effectivement créée :
  ```sql
  insert into public.fayda_admins(user_id)
  select id from auth.users where email = 'ADRESSE_DU_RESPONSABLE'
  on conflict (user_id) do nothing returning user_id;
  ```
  Si aucune ligne n'est retournée, vérifier si le rôle existe déjà ou si l'utilisateur est absent.
- Se connecter ensuite depuis https://fayda-reads-1ynw.vercel.app/admin après déploiement.

Ne jamais écrire l'adresse et le mot de passe administrateur dans .env.local. Les seules variables nécessaires pour cette connexion sont NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY ; fichier modèle vide fourni. Ne pas publier .env.local sur GitHub. Pas de clé service_role ou secrète dans NEXT_PUBLIC_.

## Vérifications
Compilation Next.js et TypeScript réussies ; ESLint ciblé réussi. Tests locaux avec valeurs de test, sans accès au projet Supabase réel. La connexion réelle reste à vérifier après déploiement.

Test navigateur avec API Supabase simulée : identifiants invalides, connexion par mot de passe, rôle ordinaire refusé, rôle admin autorisé, persistance de session, demande de réinitialisation, lien invalide et formulaire mobile. Réussi.
