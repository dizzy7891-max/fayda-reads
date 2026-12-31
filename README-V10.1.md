# FaydaReads V10.1 — Gestion des publications

Reprend V10.0 sans modifier les œuvres en base ni le circuit éditorial.
## Correctif
- Dans Administration → Pilotage → Retrait et suppression, « Gérer » ouvrait le formulaire après la liste (jusqu'à 30 œuvres). Désormais une boîte de dialogue native s'affiche immédiatement, avec le titre sélectionné, les actions de retrait, restauration, suppression, les messages d'erreur et les conditions de confirmation.
- Fermeture au clavier et bouton Fermer ; aucune action de mutation au simple clic sur Gérer. Le navigateur garde le focus dans la boîte ouverte. Le contrôle des rôles et les sauvegardes restent obligatoires.
- Suppression irréversible : téléchargement JSON, confirmation de la sauvegarde, motif et saisie SUPPRIMER. Refus serveur si sauvegarde périmée ; télécharger de nouveau. Le retrait est réversible.
- Aucun changement SQL nouveau pour V10.1 : conserver les migrations existantes, notamment install-removal-v9.9.2.sql, install-library-v9.9.4.sql et install-discovery-v10.sql. Si une migration manque, ne pas recommencer l'installation complète ; sauvegarder puis suivre le README correspondant.

## Décisions produit à conserver
- L'administrateur principal valide et publie ses propres imports sans soumission à un autre relecteur. Les autres contributeurs soumettent à l'administrateur principal, seul habilité à valider/publier. Publication groupée d'un ouvrage depuis Ouvrages, y compris ses chapitres, sous réserve des contrôles existants.
- Le texte arabe source est intangible ; translittération et traductions révisables. Privilégier l'édition vérifiée ; ne pas inventer de traductions manquantes. La validation et la publication sont distinctes.
- Accueil : « Le patrimoine de la Fayḍa », ouvrages (pas de sous-chapitres) en carrousels horizontaux par collection. Dawâwîn as-Sitta en ordre des six recueils ; autres collections séparées. Titres et translittérations disponibles sur les couvertures selon les métadonnées. Recommandations éditoriales et « Les plus lus » calculés uniquement à partir des données réelles consenties ; ne pas fabriquer de statistiques.
- Lecture : arabe, phonétique, traduction sélectionnable, réglages, mode immersif, favoris, notes et progression locale, sauvegarde volontaire. Les archives historiques restent distinctes du patrimoine éditorial. Le mode hors connexion et l'économie de données sont inchangés.
- Préserver l'identité visuelle ivoire, vert profond et or, mobile-first. Les améliorations d'affichage du sommaire déjà signalées restent à reprendre séparément.

## Bibliothèque éditoriale : fichiers fournis, non publiés par le déploiement
Les fichiers JSON dans imports/recueils/ sont des copies des livrables remis à Rawane. Ils ne sont pas placés dans public/, sont exclus de Git par .gitignore et ne sont pas importés automatiquement. Conserver ces copies privées hors du déploiement Vercel (ne pas forcer leur ajout à Git). Ne pas réimporter une œuvre déjà présente (identifiants stables). Les chiffres décrivent le corpus source, pas l'état de production.

Dawāwīn as-Sitta :
- Taysīr al-Wuṣūl ilā Ḥaḍrat ar-Rasūl : 28 poèmes
- Iksīr as-Saʿādāt : 32
- Salwat ash-Shujūn : 37
- Awthaq al-ʿUrā : 28
- Shifāʾ al-Asqām : 31
- Manāsik Ahl al-Widād : 29

Recueils complémentaires :
- Kanz al-ʿĀrifīn : 16
- Nūr al-Ḥaqq : 28
- Sayr al-Qalb : 25 (dont deux annexes)

Total : 254 poèmes, 4 116 vers. Les traductions ne sont pas toutes disponibles, la phonétique a cinq lacunes dans le corpus global. Les éditions et les droits restent à vérifier. Rūḥ al-Adab est un fichier séparé, hors de ces totaux. Ne pas changer les identifiants ou recréer les publications lors de la mise à jour.

## Mise à jour Vercel
1. Sauvegarder les fichiers du projet et la base. Conserver .git, .env.local et .vercel.
2. Copier les fichiers de cette version dans le projet existant, sans effacer les données ni réinstaller la base.
3. npm install puis npm run build.
4. Déployer par Git/Vercel ou npx vercel --prod depuis le projet lié.
5. Se connecter, ouvrir Pilotage → Retrait et suppression. Vérifier « Gérer », tester sur un brouillon de test avant toute suppression définitive. Aucun contenu de production n'a été supprimé pendant les tests locaux.

## Vérifications locales
- Build de production Next.js et TypeScript réussis.
- 43 contrôles SQL V9.9.2 et 46 contrôles SQL V10 réussis (base locale de test).
- Tests de lecture et de navigation existants réussis.
- Chromium : tests à 320, 390 et 1440 px avec serveur et Supabase simulé ; ouverture immédiate, focus, fermeture, retrait, restauration, téléchargement JSON et suppression confirmée.
- La base Supabase réelle et Vercel n’ont pas été modifiés ni testés.
