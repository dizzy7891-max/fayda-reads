# FayḍaReads V3.1 — Mobile, PWA et lecture hors connexion

## Installation
**Aucune nouvelle migration SQL.** Cette version utilise le schéma V3.0 existant. Aucune opération n'a été effectuée sur Supabase, GitHub ni Vercel pour cette livraison.
1. Vérifie que les migrations précédentes jusqu'à V3.0 sont en place.
2. Décompresse l'archive, ouvre le dossier dans VS Code et renseigne `.env.local` (URL et clé publique anon/publishable seulement).
3. Lance `npm install`, puis `npm run dev`. Le projet est installable sur un hébergement HTTPS compatible ou sur localhost pour le développement.
4. Déploie manuellement sur ton hébergement habituel après les tests sur une préproduction.

## Installation sur écran d'accueil
- Sur la page d'accueil mobile ou Profil, utilise « Installer » si disponible. Le bouton ouvre l'invite du navigateur lorsqu'elle est prise en charge, sinon des instructions manuelles.
- Sur iPhone/iPad, ouvre le site dans Safari, Partager puis Sur l'écran d'accueil. Sur les navigateurs compatibles Android et ordinateur, utilise l'option Installer ou Ajouter à l'écran d'accueil.
- Les possibilités exactes dépendent du navigateur et de l'appareil. Il s'agit d'une application web progressive, pas d'un binaire App Store/Google Play, et elle nécessite une première visite en ligne.
- Icônes PNG 192/512, icône maskable, Apple Touch Icon et favicon reprenant le monogramme existant ف. Manifest sur `/manifest.webmanifest`.

## Mode économie de données
Dans Profil > Application et connexion, active le mode. Il est automatiquement pré-sélectionné si le navigateur signale Save-Data (sauf choix explicite déjà enregistré).
- Les liens Next.js ne sont pas préchargés ; les couvertures externes du catalogue et de la page ouvrage ne sont pas téléchargées automatiquement ; le lecteur attend un clic explicite avant de monter le lecteur audio.
- L'accueil/catalogue/bibliothèque charge jusqu'à 60 titres par source (archives, patrimoine, communauté). La recherche et les favoris affichés sont limités à cette sélection tant que tu n'as pas choisi « Charger le catalogue complet ». Tu peux revenir à la sélection légère. Les requêtes communautaires et la lecture des textes demandés restent en ligne.
- Ce n'est pas une mesure de consommation réelle ni une compression des contenus distants ; la navigation et certaines requêtes nécessitent encore du réseau.

## Lecture, partage et navigation mobile
- Navigation communautaire mobile : Découvrir, Mes œuvres, Abonnements, Notifications et Plus. Les autres fonctions sont accessibles via Plus. Navigation retirée pendant la lecture pour laisser davantage de place au texte.
- Lecture immersive : masque les outils de mémorisation, les notes, l'objectif et l'audio temporairement, sans effacer les données. Les commandes de passage restent disponibles. L'arabe conserve le sens droite-à-gauche, un interlignage ample et la taille choisie.
- Partager ouvre un lien vers le passage sélectionné d'une œuvre publique, avec une option native ou copie et un lien WhatsApp. Rien n'est envoyé automatiquement au destinataire ; aucun texte de brouillon ni jeton de session dans le lien.

## Hors connexion
- Depuis le lecteur en ligne, « Enregistrer sur cet appareil » conserve une copie publique vérifiée anonymement dans l'IndexedDB existante. Les copies V2.8 ne sont pas supprimées. Elles ne contiennent pas les sessions, l'audio ou les brouillons.
- Ouvre l'application après avoir préparé les fichiers hors ligne. Si une navigation réseau échoue, la page générique de secours propose la bibliothèque hors connexion. Cette bibliothèque permet de rechercher par titre/auteur, trier, voir une estimation de la taille locale, lire, reprendre et supprimer les copies.
- Position et préférences d'affichage partagées entre les deux lecteurs sur le même navigateur et la même origine. Pas de synchronisation multi-appareils, ni de mise à jour automatique des copies lorsqu'une édition est republiée. Re-télécharge une œuvre pour l'actualiser.
- Le worker racine et celui de /hors-connexion/ ne cachent que les fichiers publics statiques explicitement listés. Le worker racine laisse les API, les pages Next, les sessions, les réponses Supabase et les médias hors du cache. Un navigateur qui efface le stockage peut supprimer les copies et réglages. L'export HTML reste disponible.
- L'installation du système (Safari iOS, Android natif) doit être vérifiée sur appareil réel ; les tests automatisés utilisent Chromium local.

## Vérifications
- 20 tests unitaires de partage, économie et politique de cache : `node scripts/test-mobile.mjs`.
- Compilation Next.js et contrôle TypeScript réussis ; lint ciblé réussi.
- 254 poèmes et 4 116 vers préservés sans modification du corpus.
- Test navigateur Chromium avec réponses Supabase simulées : manifeste, service worker, économie de données, partage WhatsApp au passage, immersion, navigation mobile, coupure réseau, repli générique sur une page privée et reprise de la lecture hors ligne avec préférences conservées : réussis. Aucun accès à la base réelle.
