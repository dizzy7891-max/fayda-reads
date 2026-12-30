# FaydaReads V4.1 — Audio & Zikr

La V4.1 ajoute une médiathèque indépendante, sans supprimer les récitations déjà associées aux œuvres du patrimoine. Les textes et comptes ne sont pas modifiés.

## 1. Installer le SQL manuellement

Sauvegarde la base et vérifie que la V4.0-RC2.1 fonctionne. Dans le bon projet Supabase, ouvre SQL Editor et exécute **database/install-audio-v4.1.sql** en entier. Ne relance pas les anciennes migrations pour cette version.

Le script crée la table `public.fayda_audio` et le bucket **privé** `fayda-audio-v41` (25 Mio par fichier, MIME audio/mpeg). Il vérifie la configuration du bucket s'il existe déjà, accorde explicitement les droits de table et applique RLS. Seuls les administrateurs reconnus par `fayda_is_admin()` peuvent créer/modifier/publier/supprimer des fiches et fichiers. Les droits MFA déjà configurés restent en vigueur. Le bucket n'est pas public : une fiche publiée autorise la lecture et la génération d'un lien temporaire ; aucun lien n'est conservé dans les données locales. Une dépublication empêche la création de nouveaux liens mais un lien déjà généré peut encore fonctionner jusqu'à son expiration (1 h). Ne pas rendre le bucket public. Le script ne touche pas au bucket `recitations` éventuellement créé auparavant.

Si l'API n'expose pas la nouvelle table, vérifier Data API > Exposed schemas/table access pour `public.fayda_audio`, sans désactiver RLS. Tester la migration sur une base de recette si possible. Aucun script n'a été exécuté sur ton projet distant.

## 2. Mettre à jour les fichiers

Conserver .git et les valeurs du .env.local existant. Le ZIP inclut un modèle vide, jamais de mot de passe ni de clé secrète/service_role.
Copier les fichiers dans le projet, puis :

```sh
npm install
npm run build
git add .
git commit -m "FaydaReads V4.1 - Audio et Zikr"
git push origin main
```

## 3. Ajouter un audio

Administration > **Audio & Zikr** > **Nouvel audio**. Saisir le titre, le titre arabe facultatif, le récitant, la catégorie, et, si possible, la référence de l'enregistrement. Choisir une couleur et éventuellement un lien de couverture HTTPS autorisé. On peut rattacher une des 100 premières œuvres publiées à la fiche indépendante. Cocher l'autorisation de diffusion et, si les droits le permettent, le téléchargement. Sélectionner un fichier .mp3 de 25 Mo maximum.

1. **Créer le brouillon** : crée la fiche puis charge le fichier. Si le chargement échoue, la fiche est conservée ; ouvrir Modifier et sélectionner à nouveau le fichier. Un fichier existant ne peut pas être écrasé. Retirer explicitement l'ancien MP3 avant de le remplacer (brouillon uniquement).
2. **Tester** : pré-écoute privée de la piste. Vérifier la qualité et l'attribution avant publication.
3. **Publier** : confirme l'autorisation ; la base refuse une publication sans fichier. Le bouton **Retirer** ramène la fiche en brouillon.
4. Pour supprimer : retirer la publication puis supprimer le brouillon. L'application supprime le MP3 avant la fiche.

Les MP3 déjà hébergés dans un autre bucket ne sont pas importés automatiquement : fournir un fichier autorisé depuis son appareil. Les gros fichiers peuvent nécessiter une bonne connexion ; la V4.1 utilise l'upload standard, pas l'upload reprenable.

## 4. Côté lecteur

Depuis l'accueil, cliquer **Zikr & audio**. Le catalogue propose recherche sur les titres chargés (100 par page), catégories, favoris et une liste d'écoute personnelle locale. Le lecteur fixe utilise les contrôles natifs, la lecture en boucle, piste précédente/suivante, lecture à la suite de la sélection, et les contrôles médias du système quand disponibles. Aucun média ne démarre avant une action. Sur certains mobiles, après le chargement du lien, il faut cliquer sur Lecture. L'écoute en arrière-plan dépend du navigateur/OS ; changer de page arrête le lecteur. L'écoute et les boutons système sont à vérifier en conditions réelles.

Le téléchargement hors connexion est un fichier MP3 dans les téléchargements de l'appareil, uniquement lorsque le bouton est autorisé dans la fiche ; pas de cache audio PWA ni de téléchargement automatique. Un média diffusé en streaming ne peut pas être techniquement protégé contre toute copie par un bouton ou une URL signée. Les favoris et la liste sont locaux, pas synchronisés entre appareils. Les récitations avec minutages arabes restent accessibles depuis **Textes avec récitation** ; la V4.1 n'invente ni n'aligne automatiquement les minutages.

## 5. Tests et limites

Tests locaux : `node --experimental-strip-types scripts/test-audio-v41.mjs` ; `PGLITE_MODULE=/chemin/vers/@electric-sql/pglite/dist/index.js node scripts/test-audio-rls.mjs`. Le second simule le schéma Storage et teste les politiques avec des rôles distincts ; il ne contacte pas Supabase. Vérifier également un MP3 réel, les droits de l'invité, la dépublication et le téléchargement sur iPhone/Android après installation. Aucun enregistrement n'est fourni dans le ZIP.
