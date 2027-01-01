# FaydaReads V12.0 — Navigation et confort de lecture

Évolution de V11.0.1, avec la charte indigo, cuivre et parchemin existante.

## Changements
- Catalogue : liste compacte des textes par défaut, grille en option
  mémorisée sur l'appareil, filtres repliables, recherche dans les titres
  et liens vers les ouvrages, ordre alphabétique ou ordre éditorial si
  un ouvrage est sélectionné. Affichage incrémental de 48 résultats.
  Retour depuis la lecture : conservation des filtres et de la recherche.
- Accueil : densité améliorée, regroupement des rayons isolés lorsque
  possible, suppression du double titre des nouveautés, classement
  masqué lorsque le classement à 30 jours est vide.
- Sommaire : nombre de textes explicite, rubrique provisoire non
  numérotée comme un chapitre. L'arborescence et les textes restent inchangés.
- Lecteur : mode continu par blocs de 24 passages, ouverture d'un passage
  pour le marquer lu ou annoter. Aucun marquage automatique au défilement.
  Barre d'accueil calculée avec les passages explicitement marqués lus.
  Message de fin distinct si certains passages restent à lire.
  Traductions absentes signalées de manière discrète, sans en inventer.
- Communauté : retouches de cohérence de la charte.
- Cache public : version v1200, clés de progression et de stockage conservées.

## Vérifications locales
- Compilation Next.js en mode production (webpack) et TypeScript : OK.
- 11 scripts locaux (cache, contrastes, lecteur, chapitre, recherche, mobile,
  configuration, y compris tests SQL isolés) ont réussi.
- Chromium à 320, 390 et 1440 pixels, sur données simulées :
  test de régression du sommaire (143 textes, pagination, recherche, reprise,
  ouverture/repli et largeur). Test catalogue et lecteur avec données simulées.
- Les tests ne portent pas sur la base distante ni sur iOS physique.
  La lecture audio et l'administration ne font pas partie des changements
  de cette version. Les diagnostics ESLint historiques ne sont pas tous résolus.

## Installation et déploiement manuel
Sauvegarder le projet actuel et conserver sa configuration locale
(.env.local, .git et .vercel). Copier le contenu de ce dossier dans le
projet, puis exécuter npm ci et npm run build. Le déploiement en production
doit être lancé volontairement par le propriétaire après vérification locale.
Aucune migration SQL ni aucun réimport de corpus n'est requis.
