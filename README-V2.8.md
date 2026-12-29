# FayḍaReads V2.8 — Lecture et mémorisation

## Installation entièrement manuelle
Aucune requête ou migration n'a été exécutée sur ton Supabase réel.
1. Sauvegarde la base et vérifie que V2.1, V2.2, V2.4, V2.6 et V2.7 ont été installées. Tester d'abord sur une base de préproduction.
2. Dans SQL Editor, exécute une seule fois **database/install-reading-v2.8.sql**. Ce script additif ajoute les minutages et les protège par le circuit éditorial existant ; il ne publie ni ne modifie les textes historiques.
3. Ouvre le dossier dans VS Code. `.env.local` est déjà inclus, sans clés. Renseigne le lien et la clé publique de ton Supabase (anon/publishable, jamais service_role).
4. Lance `npm install`, puis `npm run dev`. Redémarre après configuration.

## Récitation et minutages
- Pour les textes du patrimoine éditorial liés à un ouvrage, ajoute une URL HTTPS directe vers un enregistrement dont tu as l'autorisation de diffusion. Ne pas utiliser de lien signé contenant un secret. Aucun enregistrement n'est fourni, généré ou téléchargé par cette version.
- Administration > Ouvrages > texte en brouillon/à corriger > Corpus > Synchronisation de la récitation. Le lien audio est modifiable et le lecteur de préécoute permet de saisir ou capturer les débuts/fins de chaque vers en secondes. Ils doivent être dans l'ordre, sans chevauchement. Une synchronisation partielle est autorisée. Modifier le lien remet les repères à zéro.
- Enregistre, soumets à relecture par un compte distinct, puis publie en administrateur. Les repères validés sont figés comme les autres métadonnées. Les textes anciens déjà validés/publés ne peuvent pas être modifiés directement (un nouveau circuit de réédition serait nécessaire). L'audio déjà fourni reste lisible sans synchronisation.
- Dans le lecteur : vitesse 0,75× à 1,5×, suivi automatique selon les repères fournis, lecture ou répétition du vers minuté. Sans repère pour un vers, les actions de lecture/répétition de ce vers sont désactivées. La boucle se base sur la précision des événements audio du navigateur ; elle n'est pas un montage à l'échantillon.

## Apprentissage
Le mode mémorisation masque le texte puis permet de le révéler avant auto-évaluation. Un rappel réussi programme une révision après 1, 3, 7 puis 14 jours ; un passage difficile est à revoir après 10 minutes. Réévaluer immédiatement un passage réussi n'accélère pas son niveau. Le nombre de passages consolidés et de rappels dus est affiché pour l'œuvre. Les objectifs et l'historique des 7 derniers jours utilisent les lectures explicitement marquées comme lues ; stockage local uniquement, pas de notification système ni mesure de compréhension automatique.

## Hors connexion
- Le lecteur HTML téléchargeable reste disponible. Le bouton « Enregistrer sur cet appareil » récupère une copie publique anonyme du texte, puis la conserve dans IndexedDB. Il n'enregistre pas les brouillons, les comptes ou l'audio. Une limite de 100 textes et 5 Mo par texte protège le stockage.
- Ouvre « Ma bibliothèque hors connexion » depuis Bibliothèque ou le lecteur, puis garde ce lien en favori : **/hors-connexion/index.html**. Il faut enregistrer un texte en ligne au moins une fois pour installer le lecteur et ses fichiers locaux. Ensuite cette page peut se rouvrir sans réseau, indépendamment du reste de l'application ; elle propose sélecteur de passage, langue, thème nuit, suppression des copies et reprise locale.
- Le service worker est limité au chemin /hors-connexion/ et ne met en cache que ses trois fichiers statiques. Aucun cache des routes Next.js, des sessions Supabase ni des API. HTTPS ou localhost nécessaire, selon le navigateur. En cas de stockage effacé, de mode privé ou d'incompatibilité, utilise l'export HTML.
- Les copies sont des instantanés datés : elles ne se synchronisent pas et ne peuvent pas être retirées à distance après téléchargement. Pas d'audio hors connexion ni de synchronisation multi-appareils.

## Vérifications locales
- 123 vérifications SQL cumulées dans PGlite, sans accès à Supabase réel.
- 15 vérifications des minutages et de la mémorisation, 14 vérifications du lecteur précédent.
- Corpus original 254 poèmes / 4 116 vers inchangé.
- Compilation Next.js et contrôle TypeScript réussis avec des variables fictives.
- Test navigateur mobile Chromium avec données fictives : mémorisation, répétition et suivi audio, objectif, enregistrement du texte, coupure réseau, rechargement et reprise hors connexion réussis.
- Le corpus contient des traductions absentes (2 802 FR, 2 803 EN) et cinq phonétiques manquantes ; aucune traduction inventée. Trois numérotations sources nécessitent une relecture.
