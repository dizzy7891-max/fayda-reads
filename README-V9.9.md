# FaydaReads V9.9 — Administrateur principal

## Règle éditoriale
- L'unique administrateur existant peut valider ses propres imports directement, ou valider et publier en une opération atomique après confirmation.
- Éditeurs : préparer/enregistrer les brouillons, soumettre à validation et laisser une recommandation. Réviseurs : consulter et recommander, sans décision finale.
- Seul l'administrateur peut valider, renvoyer à correction, publier ou retirer les œuvres. Les modérateurs communautaires gardent la modération des échanges et la consultation des signalements ; la publication et le retrait des œuvres sont réservés à l'administrateur.
- Les chapitres communautaires progressifs et les propositions de traduction sont décidés par l'administrateur, y compris ses propres propositions. L'audio conserve les règles d'autorisation et les droits existants.
- L'arabe source reste immuable. Aucune publication automatique ; les confirmations, la classification, les contrôles d'intégrité, l'authentification et le MFA éventuel sont conservés.
- Journal des décisions éditoriales enrichi avec les recommandations ; journal communautaire privé dans la base, sans nouvelle interface dédiée.

## Installation manuelle après V9.8
1. Sauvegarder le projet et la base ; ne jamais écraser le fichier .env.local renseigné.
2. Dans SQL Editor Supabase, vérifier que le compte administrateur existant correspond bien au propriétaire. Exécuter uniquement database/install-editorial-v9.9.sql. La migration s'arrête si le nombre d'administrateurs existants n'est pas exactement un ; elle ne supprime, ne crée ni ne promeut de compte. L'index impose un seul administrateur.
3. Reporter le code de l'archive dans le dépôt existant, sans remplacer .git ni les secrets locaux. 
4. Exécuter npm install, npm run build puis npm run dev ; tester avant de déployer sur Vercel.
5. Une fois déployée, ouvrir Administration > Corpus > brouillon. Vérifier le texte, l'attribution, le recueil, puis choisir Valider directement ou Valider et publier. Ne publier que les textes vérifiés et pouvant être mis en ligne.
6. Tester également avec un compte éditeur/réviseur non administrateur : aucune décision de validation ou publication ne doit être possible, même via l'API.
7. L'ancien corpus et les textes déjà publiés ne sont pas modifiés. Les décisions historiques sont conservées.

## Limites
Les vérifications sont locales (PostgreSQL embarqué PGlite avec rôles simulés et compilation Next.js avec variables fictives). Aucun changement de la base réelle, du dépôt GitHub ou du déploiement Vercel n'a été effectué. Le comportement réel doit être confirmé après installation, notamment l'accès du compte administrateur, la compatibilité des migrations déjà appliquées et les contrôles mobiles.
