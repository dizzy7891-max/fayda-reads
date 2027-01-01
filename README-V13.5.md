# FaydaReads V13.5 — Studio de récitation

Mise à jour cumulative de la V13.4. Les données des ouvrages, les traductions, les signalements, la charte graphique et le parcours de mémorisation restent inchangés.

## Utilisation
Depuis un texte doté d'un enregistrement autorisé, le lecteur peut écouter, mettre en pause, reculer ou avancer de 10 secondes hors séance, ajuster la vitesse de 0,5× à 1,5× et choisir 1, 2, 3, 5 ou 10 répétitions.
- Avec des minutages existants : écouter ou répéter un passage, ou choisir une série. Répéter chaque vers avant le suivant ou répéter toute la série en boucle. Le compteur distingue segment et répétition ; la séance s'arrête automatiquement à la fin.
- Affichage du passage en cours et de sa progression ; suivi des vers activable, lecture continue étendue au passage suivi. Aucun passage n'est marqué lu par l'écoute.
- Les réglages de vitesse, de répétition et de suivi sont mémorisés localement.
- Sans minutage : l'enregistrement complet reste écoutable. Les minutages ne sont ni estimés ni générés automatiquement.
- Pas de nouveau téléchargement, enregistrement ou service audio. Le catalogue Zikr et récitations existant conserve son lecteur global. Le studio met en pause les autres lecteurs.
- Le média utilise preload="none" ; le mode économie de données conserve son autorisation de chargement explicite.

## Intégration
Si V13.4 (ou V13.3.x avec ses migrations) est installée, aucune nouvelle migration SQL. Préserver les variables existantes ; installer les dépendances, compiler, tester sur un environnement local. Pour une version plus ancienne, consulter les README précédents et appliquer uniquement les migrations manquantes.
Aucun push Git, déploiement Vercel ou changement Supabase en production. Déploiement manuel nécessaire pour mettre les changements en ligne.

## Tests et limites
- scripts/test-v135.mjs : 15 contrôles locaux.
- scripts/test-v134.mjs : 15 contrôles de régression.
- Compilation de production et contrôle TypeScript réussis.
- Test Chromium mobile réussi : absence de préchargement, deux répétitions par passage, arrêt automatique, progression de lecture inchangée, vitesse persistée et RTL à 320 px.
- scripts/test-v135-mobile.mjs et scripts/test-v135-server.cjs : fixture de deux passages, audio silencieux synthétique uniquement pour les tests. Ne jamais précharger la fixture serveur en production.
- Le lecteur dépend des minutages éditoriaux et de la précision des événements du navigateur ; il ne garantit pas un découpage audio à l'échantillon près. Safari/iPhone réel et enregistrements en production à vérifier avant déploiement.
