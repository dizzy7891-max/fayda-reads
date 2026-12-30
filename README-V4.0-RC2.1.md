# FaydaReads V4.0-RC2.1 — Couvertures et lecture mobile

Base : RC2. Aucun changement SQL, aucune modification des œuvres, aucun changement d'authentification.

- Huit couleurs automatiques, stables par identifiant d'œuvre ; les quatre styles explicites et les illustrations existantes restent prioritaires. Une prévisualisation automatique d'un nouveau brouillon peut changer de couleur lors de l'attribution de son identifiant.
- Lecteur : barre de navigation mobile fixe, progression compacte, boutons de repères compacts, réglages et outils secondaires regroupés. L'objectif du jour est également visible dans Ma lecture. Le bouton Suivant ne marque pas le passage comme lu.
- Sélecteur de traduction : français, anglais, FR + EN ou traduction masquée. Les réglages sont conservés sur l'appareil, y compris dans le lecteur hors connexion. Les traductions absentes sont signalées ; aucun texte n'est généré. L'interface reste française.
- Version des caches hors connexion mise à jour. Les copies et repères existants ne sont pas supprimés.

## Installation
Ne pas supprimer le dossier .git. Conserver le contenu de votre .env.local actuel : celui fourni dans le ZIP est un modèle vide. Aucun mot de passe personnel ni clé service_role ne doit y figurer. Copier les fichiers, puis :
```sh
npm install
npm run build
git add .
git commit -m "FaydaReads V4.0-RC2.1 - Lecture mobile"
git push origin main
```
Le fichier .env.local doit rester ignoré par Git. Vérifier le déploiement Vercel et tester sur iPhone et Android.
Aucun nouveau SQL à lancer si RC2 est installé.
