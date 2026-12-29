# FaydaReads V3.3 — Comptes, profils et atelier

Cette version conserve le correctif PGRST201 de V3.1.2, la connexion V3.2, le corpus et les règles d'administration existantes.

## Nouveautés
- Inscription e-mail/mot de passe avec confirmation du mot de passe et confirmation par e-mail selon la configuration Supabase. Aucun rôle privilégié n'est attribué à l'inscription.
- Bouton d'accès Administration ou Espace éditorial visible uniquement après réponse du RPC de rôle pour le compte connecté. Les règles RLS et le contrôle de /admin ne sont pas remplacés.
- Vérification de rôle explicite sur l'écran Accès réservé et affichage du compte concerné.
- Profil auteur : nom public et bio existants, ajout d'une photo facultative. L'image est recadrée et convertie en WebP 512 × 512 dans le navigateur ; seules ces images sont transférées. L'auteur peut retirer l'image ; une photo publique peut rester temporairement en cache. Les e-mails ne sont jamais affichés aux lecteurs.
- Atelier : l'espace auteur est désormais le principal point d'entrée ; anciens brouillons locaux conservés, import possible dans l'espace auteur après création du profil. Pas de suppression automatique.
- Alignement en haut des pages courtes, boutons et navigation harmonisés, compteur de profils publics et collaborateurs dans l'équipe.

## Déploiement
1. Copier les nouveaux fichiers dans le projet Git existant, sans remplacer .env.local ni .git. Le modèle .env.local dans le ZIP est vide.
2. Dans Supabase, vérifier que le fournisseur Email et les inscriptions publiques sont autorisés si l'on souhaite accueillir de nouveaux comptes. Conserver la confirmation e-mail. Autoriser l'URL de retour https://fayda-reads-1ynw.vercel.app/ dans les URL Auth, et /auth/reset pour la récupération. Vérifier l'envoi d'e-mails avec un compte de test. Les inscriptions ne créent pas automatiquement un profil public : l'auteur choisit son nom et sa bio.
3. Facultatif, uniquement pour les photos : ouvrir database/install-avatars-v3.3.sql dans VS Code, copier le script complet dans SQL Editor, exécuter manuellement en tant que postgres. Ce script crée un bucket public dédié aux photos, limite les fichiers WebP à 512 Kio et les uploads/suppressions au chemin de l'utilisateur. Les autres fonctionnalités marchent sans ce script ; les initiales apparaissent si la photo ne peut être chargée. Vérifier les règles existantes de Storage et tester avec deux comptes différents : chacun peut gérer uniquement sa propre photo. Les photos sont publiques ; ne pas y mettre de documents privés.
4. npm run build, git status, git add ., git commit -m "FaydaReads V3.3 - Comptes et atelier", git push origin main. Vérifier que .env.local est ignoré. Vérifier le déploiement Vercel.

## Vérification après déploiement
- Le compte administrateur existant doit continuer à atteindre /admin, sans intervention SQL sur fayda_admins.
- Créer un compte lecteur de test, confirmer l'e-mail, se connecter, compléter le profil ; vérifier l'accès refusé à /admin et absence de bouton admin sur son profil.
- Tester l'atelier et les anciens brouillons.
- Tester photo publique, remplacement et retrait avec Storage installé.

## Limites
Aucune opération n'a été exécutée sur Supabase, GitHub ou Vercel. Les scripts SQL précédents, les fonctions et les données du patrimoine restent inchangés. Le stockage photo est une migration facultative, non exécutée ni validée sur une instance PostgreSQL réelle ; la CLI Supabase et psql ne sont pas disponibles ici. Les tests navigateur simulent l'API. La livraison d'e-mails dépend de la configuration Auth/SMTP et des limites de l'environnement de production. La MFA obligatoire (côté base et récupération) et la suspension des comptes sont volontairement reportées à une étape dédiée afin de ne pas risquer de bloquer l'administration existante.

## Résultats locaux
- Build Next.js + TypeScript réussi.
- ESLint ciblé : aucune erreur ni avertissement.
- Test des quatre relations communautaires réussi.
- Test navigateur API simulée : régression V3.2, inscription avec validation/confirmation, absence de rôle lors de l'inscription, visibilité du bouton administrateur après contrôle RPC, atelier mobile sans débordement, conversion et upload de photo réussis.
- Vérification statique des règles du bucket : SELECT/INSERT/UPDATE/DELETE limités au chemin du propriétaire pour les utilisateurs ordinaires (aucune exécution SQL).
