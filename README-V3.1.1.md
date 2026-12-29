# FayḍaReads V3.1.1 — Accueil mobile-first et fluidité

## Installation
- Aucune nouvelle migration SQL. Conserver le schéma V3.0 et les migrations déjà installées.
- Renseigner `.env.local` fourni (URL Supabase et clé publique anon/publishable uniquement).
- `npm install`, puis `npm run dev`. Pour vérifier la version à déployer : `npm run build`, puis `npm run start`.
- Aucun accès à Supabase, GitHub ni Vercel n'a été effectué pour réaliser cette livraison.

## Accueil
- Bandeau raccourci : accès immédiat à la découverte, au patrimoine validé, aux écrits communautaires, aux récitations disponibles et aux clubs. Raccourci notifications vers l'espace communautaire.
- Reprise de lecture avec progression quand les données de passage existent sur cet appareil.
- Une seule rangée défilante par section, avec aperçu du titre suivant sur mobile et flèches sur ordinateur. Les titres et auteurs restent affichés ; la grille du catalogue complet est conservée. Les contenus restent séparés par statut (patrimoine validé, archives historiques, communauté).
- Une invitation à écrire remplace la section communautaire vide (une erreur de connexion n'est pas présentée comme une absence de publications).
- L'invitation PWA est discrète, située en bas et masquable ; l'installation reste accessible dans Profil. Les fonctionnalités hors connexion de V3.1 sont conservées.

## Chargement et navigation
- L'accueil demande au maximum 18 titres par source, avec jusqu'à 6 cartes par rangée. Il ne prétend pas être le catalogue complet. Les ouvrages visibles sont déduits de cette sélection, non exhaustifs.
- En entrant dans Découvrir/Bibliothèque, le catalogue effectue les requêtes complètes paginées comme précédemment (maximum 10 000 titres par source, 48 cartes affichées à la fois), ou jusqu'à 60 titres par source en mode économie. Les résultats plus complets peuvent être réutilisés au retour vers l'accueil. Le mode économie offre toujours le chargement complet à la demande.
- Chargement progressif des couvertures HTTPs existantes près de la zone visible ; pas de téléchargement de couvertures en mode économie. Couvertures typographiques en repli si aucune image ou si l'image échoue. Aucun nouveau fichier visuel n'est attribué aux œuvres.
- Des squelettes légers et une indication de chargement sont affichés ; animations respectant le réglage système de réduction des mouvements.
- Récitations : filtre les œuvres éditoriales ayant une URL audio HTTPS renseignée ; ne crée ni n'ajoute d'enregistrements et ne vérifie pas leur disponibilité distante.
- Conserve le contexte catalogue, recherche et filtres dans l'entrée d'historique locale au retour du navigateur. Les états ne sont pas synchronisés entre appareils. Le statut de connexion et le contenu réel dépendent de la configuration Supabase.

## Tests
- Compilation Next.js et TypeScript réussis. ESLint ciblé sans erreur.
- 20 tests unitaires V3.1 de partage, préférences et politique de cache.
- Scénarios Chromium avec données simulées : écrans 320, 390 et 1440 px sans débordement global ; rangées défilantes ; 18 titres/source à l'accueil puis recherche complète des 254 notices simulées ; recherche et filtre retrouvés au retour ; mode économie ; récitations ; clubs ; invitation d'installation masquable et installation toujours disponible via Profil.
- Dans le scénario sans communauté ni patrimoine validé, la première couverture sur mobile 390 px passe d'environ 930 px à 480 px. Mesure locale de position, pas une mesure de vitesse réseau réelle.
- Le corpus JSON des 254 poèmes et 4 116 vers reste identique octet par octet.
- Limites : pas de test sur la base Supabase réelle, sur un iPhone/Android physique ni sur une connexion 4G réelle. Les squelettes limitent les changements visuels mais ne garantissent pas un score Core Web Vitals.
- Non-régression Chromium V3.1 après refonte : manifeste, service worker, économie de données, lien WhatsApp au passage, immersion, navigation communautaire, coupure réseau, bibliothèque hors connexion et reprise avec préférences communes : réussie avec réponses simulées.
