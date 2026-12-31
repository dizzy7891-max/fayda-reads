# FaydaReads V10.0 — Accueil, découverte et recommandations
Reprend V9.9.6. Aucune modification des textes, de leurs identifiants ni du mécanisme de publication groupée.

- V9.9.7 : accueil compact, carrousels horizontaux d'ouvrages groupés par collection ; Dawâwîn as-Sitta en ordre des six recueils, uniquement les ouvrages effectivement publiés. Pas de sous-chapitres sur cette rangée. Ouverture du sommaire d'un ouvrage ou du lecteur d'un texte indépendant.
- V9.9.8 : « Les plus lus » sur 30 jours, à partir d'un marquage volontaire d'un passage d'un texte éditorial publié. Participation facultative dans Profil. Un compte et un texte comptent au maximum une fois par jour UTC, jusqu'à 100 textes par compte et jour. Seuil public de trois comptes distincts par texte, aucun chiffre de démonstration. Les archives et écrits communautaires ne sont pas comptabilisés dans cette première version. Les contributions expirées sont purgées au prochain enregistrement autorisé ; un retrait du consentement les efface immédiatement côté serveur. La participation n'est activée localement que sur l'appareil choisi.
- V9.9.9 : sélection éditoriale « À découvrir » administrable par l'administrateur principal (Pilotage → Recommandations), ordre de priorité, début et fin facultative. Retirer une sélection ne retire pas l'ouvrage du catalogue. Les suggestions personnelles « Pour toi » sont facultatives et calculées localement à partir de l'aperçu de 60 textes maximum par source (opt-in dans Explorer). Pas de suggestions personnalisées avec l'économie de données active.
- Les textes retirés ou non publiés ne sont pas exposés par les nouveaux RPC. Sans migration, l'accueil retombe sur l'aperçu public existant (non exhaustif) ; le classement et la sélection nécessitent SQL.
- Le catalogue d'accueil est borné à 1000 ouvrages et les recommandations à 12, le classement à 50 sur sa page dédiée. Aucun historique de lecture n'est synchronisé par la personnalisation.

## Installation (après V9.9.6)
1. Sauvegarder le projet et la base Supabase.
2. Exécuter database/install-discovery-v10.sql dans SQL Editor de la base existante (après install-library-v9.9.4.sql). Cette migration additive ne publie aucun texte et peut être exécutée de nouveau.
3. Remplacer les fichiers du projet, conserver .env.local, .git et .vercel.
4. npm install puis npm run build.
5. Déployer par Git/Vercel, ou npx vercel --prod si le dossier est déjà associé au bon projet. Vérifier les variables existantes.
6. Tester accueil et recommandations sur l'iPhone. Dans Profil, vérifier la participation, puis marquer un passage lu. Le classement public ne s'affichera que si trois comptes consentants ont lu le même texte sur la période. Les agrégats administrateur sont accessibles dès la première lecture.

## Tests
- scripts/test-v10-rls.mjs (PGlite ; PGLITE_MODULE peut pointer vers son module installé)
- scripts/test-v996.mjs ; scripts/test-reading.mjs.
- Compilation Next.js. Validation sur la production réelle à effectuer après installation.
