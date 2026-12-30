# FaydaReads V3.11 — regroupement V3.7 à V3.11

## Installation
- Sauvegarder le projet actuel et conserver impérativement le dossier .git et les valeurs du .env.local existant. Le modèle .env.local de l'archive est vide. Ne jamais mettre un mot de passe ou une clé service_role dans une variable NEXT_PUBLIC.
- Copier le contenu de l'archive dans le projet. Installer les dépendances, compiler.
- Dans Supabase SQL Editor (uniquement par le propriétaire), exécuter le fichier `database/install-launch-v3.11.sql` après les migrations déjà installées jusqu'à V3.4. Ne pas rejouer les migrations anciennes à l'aveugle. Le nouveau module ajoute une seule table de mise en avant, sans modifier les politiques ni les textes précédents. En cas d'absence du module, les mises en avant restent masquées et le panneau administration indique le fichier manquant.
- `npm install`, `npm run build`, puis `git add .`, `git commit -m "FaydaReads V3.11 - préparation lancement"`, `git push origin main`. Vérifier Vercel.

## Ce qui est livré
- V3.7 : préférences de lecture locales par compte (ou visiteur), thèmes intégrés au classement des recommandations, objectif de lecture local, invitation et accès au premier atelier. Les préférences n'ont pas besoin de base supplémentaire.
- V3.8 : mise en forme simple (gras, italique, paragraphes) dans les chapitres, prévisualisation, ordre des chapitres modifiable en brouillon, couvertures à palettes existantes, statistiques d'interaction triables et export CSV. Pour les chapitres à paraître, date d'éligibilité, filtre des chapitres prêts à publier et circuit de validation existant. Les marqueurs de mise en forme restent dans le texte source et les exports hors ligne/texte peuvent les afficher littéralement. Pas de téléchargement de couverture personnalisée ni de planificateur de publication automatique.
- V3.9 : séries d'objectifs atteints, file de révision dans la bibliothèque, accès direct au mode mémorisation, répétitions audio en série (2, 3, 5, 10) pour les vers disposant de minutages. Aucun nouveau fichier audio créé : les récitations doivent être fournies et vérifiées par l'équipe. Le lecteur conserve ses modes de synchronisation et d'économie de données.
- V3.10 : panneau Pilotage réservé à l'administrateur, comptages des données visibles, journal des 50 dernières transitions éditoriales, sélection communautaire programmée (date de début et fin, priorité) d'œuvres déjà publiées. Les signalements, membres et collaborateurs restent gérés dans leurs espaces existants. Les comptages ne sont pas un dispositif de mesure du trafic ou des lecteurs uniques.
- V3.11 : alertes système sur consentement explicite, génériques, pour les nouvelles activités détectées quand l'espace communautaire est ouvert et visible. En-têtes HTTP de protection contre le sniffing MIME, le cadrage par des sites tiers et limitation du référent. Conservation des protections existantes, de l'économie de données, des copies locales hors connexion et de la MFA existante. **Pas de push serveur quand l'application est fermée**, qui exige une infrastructure d'envoi et une configuration distincte. Aucun secret ajouté. Le service worker ne met pas en cache les données privées.
- Les listes de résultats sont bornées (100 œuvres récentes, 6 sélections publiques, 50 éléments de journal). Les sélections sont filtrées en base sur la période et l'état publié.

## Tests à faire avant V4.0
- Vérifier le SQL dans le projet de test avant la production : administrateur, lecteur, visiteur et œuvre non publiée ; la fenêtre d'affichage doit être respectée.
- Ouvrir un compte auteur et tester création, mise en forme, réordonnancement, soumission et validation par un autre modérateur. Vérifier les exports de statistiques.
- Sélectionner les thèmes, recharger, changer de compte ; vérifier que les choix restent locaux au compte.
- Tester la lecture, la file de révision, audio minuté, alertes sur navigateur compatible, connexions lentes et mode hors connexion.
- Vérifier la configuration MFA et l'installation des migrations précédentes, puis vérifier les politiques RLS sur la production depuis un environnement de test autorisé.
- La collecte du trafic, les uploads de couvertures, l'envoi de notifications push en arrière-plan et la publication automatisée de chapitres restent à traiter avant un lancement si nécessaires. Ne pas considérer cette archive comme une V4.0 validée en production.

Tests locaux : `node scripts/test-launch-v311.mjs`, `node scripts/test-social-v36.mjs`, `node scripts/test-reading-v35.mjs` ; test SQL PGlite `node scripts/test-featured-rls.mjs` avec PGLITE_MODULE pointant vers le module PGlite installé séparément.
