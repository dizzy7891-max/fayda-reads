# FayḍaReads V4.0-RC1 — candidate au lancement

Cette version reprend la V3.11 intégralement et ajoute :
- Administration > Lancement : sondes déclenchées par l'administrateur (lecture seule, session authentifiée et client invité isolé) ; checklist locale par compte et version ; export de rapport JSON sans identifiant ni secret. Une absence de lignes ne démontre pas la sécurité. Un résultat positif ne garantit pas la qualité des textes ou l'intégralité des politiques RLS.
- Centre d'aide (/aide), accessible depuis l'accueil et le profil : parcours lecteur, auteur, règles de contribution, FAQ et retour à copier. Aucun envoi automatique ni collecte.
- Directive robots noindex pour les pages administration et sécurité ; ce n'est pas un mécanisme d'autorisation.

## Installation
1. Sauvegarder le projet actuel. Conserver le dossier .git ainsi que le contenu du .env.local existant. Le modèle livré n'a pas de vraie clé.
2. Copier les fichiers dans le projet local. `npm install` puis `npm run build`.
3. Aucune nouvelle migration SQL spécifique à la V4.0-RC1. Si la V3.11 n'est pas encore installée, suivre README-V3.11.md et les prérequis des versions précédentes dans un environnement de test. Ne pas rejouer les migrations anciennes à l'aveugle.
4. Vérifier le résultat dans l'administration, puis publier avec GitHub et Vercel selon le processus habituel.
5. Ouvrir Administration > Lancement et effectuer les vérifications. Tester deux comptes et un visiteur ; créer un brouillon de test non sensible pour contrôler son isolation. Corriger les erreurs avant d'ouvrir publiquement la beta.

## Validation
`node --experimental-strip-types scripts/test-launch-v40.mjs` et `node --experimental-strip-types scripts/test-launch-v311.mjs` (Node 22+).
Les tests fonctionnels en production, la restauration des sauvegardes, les droits des contenus et l'envoi d'e-mails restent à contrôler par l'équipe. Le push serveur en arrière-plan, les couvertures personnalisées, une publication de chapitres automatisée et les statistiques de visiteurs uniques ne sont pas implémentés dans cette version.
