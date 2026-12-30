# FaydaReads V5.0 — préparation au lancement
Paquet intégral de la V4.7 avec les corrections de navigation demandées. Pas de nouvelle migration SQL.
## Nouveautés
- Sélecteur globe dans l'en-tête principal (accessible depuis Accueil, Découvrir, Écrire, Bibliothèque et Profil) et dans « Tous mes espaces ». Dialogue centré sur ordinateur, tiroir inférieur sur téléphone. Français, English, العربية. La préférence est locale et persistante ; une ancienne préférence wolof revient au français.
- La navigation principale et plusieurs libellés du catalogue/profil sont traduits ; le sens RTL est appliqué sur l'espace principal et Mes espaces. Les autres écrans, certains messages et les outils éditoriaux restent principalement en français. Ce n'est pas une traduction intégrale. Le wolof reste une langue de contenu et de proposition de traduction. Les textes arabes et traductions existantes ne sont pas modifiés.
- En-tête mobile compact, icône de profil/connexion accessible, recherche sur la ligne suivante. Couvertures historiques réparties de façon déterministe entre huit couleurs ; les styles choisis pour les publications communautaires sont respectés.
- Métadonnées de partage, robots.txt et mise à jour de la version du cache public PWA. Aucun contenu utilisateur n'est ajouté au cache de service worker. La configuration des robots n'est pas une protection d'accès.
- Liste de contrôle de lancement actualisée. Aucun achat de domaine, déploiement, migration distante ou ouverture des inscriptions n'a été effectué.
## Installation
1. Sauvegarde le projet, la base et le stockage. Conserve ton dossier `.git` et ton vrai `.env.local`. Le fichier fourni dans le ZIP contient uniquement les variables publiques à renseigner ; ne le remplace pas si le tien est déjà correct.
2. Si V4.7 est déjà installée, aucun SQL V5 n'est nécessaire. Sinon, suis README-V4.7.md et les migrations antérieures manquantes dans l'ordre, manuellement, sans réinitialiser la base.
3. Décompresse et copie les fichiers dans le dossier existant, puis lance depuis le terminal VS Code :
   ```sh
   npm install
   npm run build
   npm run dev
   ```
4. Vérifie les langues, les couvertures, le lecteur, la connexion et la modération. Puis :
   ```sh
   git status
   git add .
   git commit -m "FaydaReads V5.0"
   git push origin main
   ```
   Vérifie que `.env.local` est ignoré par Git avant d'ajouter les fichiers. Sur Vercel, vérifier que le nouveau commit est en production. Ne pas modifier les variables d'environnement déjà configurées si elles sont correctes.
5. Avant d'annoncer le lancement, contrôler les droits de publication, l'isolation des données, les rôles, l'authentification, l'audio, la sauvegarde et la restauration, et effectuer un test réel sur Safari iPhone et Android.
