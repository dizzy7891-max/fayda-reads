# FaydaReads V13.0 — maintenance, lecture et administration
Base : V12.5. Regroupement des étapes V12.6 à V13.0.
Aucun déploiement ni modification de la base de production.

## V12.6 — Performance
- Bibliothèque du patrimoine rendue côté serveur depuis la projection publique
  anonyme, chargement client de secours. Les résultats ne sont pas redemandés
  au navigateur après une réponse serveur réussie.
- Profil → FaydaReads sur ton appareil → Diagnostic de performance : mesure
  locale à la demande (TTFB, DOMContentLoaded, chargement complet, ressources
  observées, volume de transfert exposé par le navigateur). Pas de télémétrie
  ajoutée, pas de requête réseau pour mesurer. Les métriques concernent la
  navigation du document et ses ressources, pas uniquement la vue SPA courante.
  Un transfert nul peut être mis en cache ou masqué pour une origine tierce.
- Le SSR public conserve le mode sans cache persistant de la V12.5 : une
  publication/retrait est pris en compte à la requête suivante. Aucun ISR
  persistant, aucune estimation des coûts de production sans données réelles.

## V12.7 — Langues
- Écran Bibliothèque du patrimoine et plusieurs options de lecture traduits en
  français, anglais et arabe ; recherche sans accents ni vocalisation.
- Les titres originaux, l'arabe vocalisé, les sources, les traductions des
  œuvres et les phonétiques restent inchangés. La direction RTL globale de la
  V12.5 et l'isolation LTR des phonétiques sont conservées.
- La localisation n'est pas exhaustive : certains écrans d'administration,
  de communauté et les fonctions avancées restent en français.

## V12.8 — Qasidas
- Bouton Récitation · arabe seul : masque temporairement phonétique et
  traductions, sans remplacer les préférences personnelles. Un deuxième clic
  les rétablit. Si un passage n'a pas d'arabe, un autre texte disponible reste
  affiché. Cela ne génère ni récitation audio ni texte.
- Réglages → Alignement des vers : à droite (par défaut) ou centré. Préférence
  locale persistante ; ne modifie pas la prose ni les sauts de ligne d'origine.
- Lecture continue, marqueurs volontaires, notes, favoris, audio existant,
  reprise et mode mémorisation conservés.

## V12.9 — Ouvrages / import
- Filtre de recherche des ouvrages dans l'administration et rappel de l'ouvrage
  de destination (titre + identifiant) dans l'import.
- Aperçu des positions et vérification facultative des doublons ; vérification
  à nouveau au moment de l'import. Lecture des identifiants source et positions
  existantes par lots de 50, aucun nouvel écrit avant le contrôle.
- Erreurs de doublon et de rubrique parente expliquées ; la RPC existante reste
  l'autorité finale et son import atomique en brouillon n'est pas modifié.
  Aucun rattachement automatique, aucune réparation ou fusion silencieuse.
  Le contrôle client dépend des permissions existantes ; les conflits de
  rubriques sont encore vérifiés par la RPC lors de l'import.

## V13.0 — Stabilisation
- Caches statiques PWA v1300, clés de stockage intactes.
- Charte Transmission conservée ; pas de migration SQL ni réimport d'Al-Jamiu.
- Compilation Next.js 16.5.3 (webpack) et TypeScript : réussite.
- Tests locaux réussis : lecture/préférences, recherche, sommaire, cache,
  contrastes, conflits d'import, SSR catalogue/ouvrage/texte/bibliothèque,
  métadonnées, sitemap et contenu absent.
- Chromium, écran 390 px, données simulées : arabe seul réversible, alignement
  centré persistant, diagnostic local et recherche de bibliothèque réussis.
- Non mesurés : vitesse iPhone réel, Core Web Vitals, coûts et requêtes Vercel /
  Supabase réels, import sur la base réelle, indexation Google réelle.

## Installation et tests
Ne pas effacer les fichiers personnels ni les variables existantes.
Conserver .env.local, .git, .vercel ; ne pas réimporter les textes déjà publiés.
La compilation doit utiliser les variables de l'environnement prévu.
```sh
npm ci
npm run build -- --webpack
node --experimental-strip-types scripts/test-v130.mjs
```
Test SSR local avec données simulées (sur copie de test uniquement) :
```sh
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key npm run build -- --webpack
NODE_OPTIONS="--require=$PWD/scripts/test-v125-server.cjs" NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=test-anon-key npm run start -- -H 127.0.0.1 -p 3316
# Autre terminal :
node scripts/test-v125-ssr.mjs
```
Ne jamais utiliser ce fixture de test en production. Préserver les fichiers
éditoriaux privés dans la copie locale, sans les ajouter au site public.

## Déploiement
**Nécessaire pour rendre la V13.0 accessible au public, mais manuel uniquement.**
Vérifier les variables existantes NEXT_PUBLIC_SITE_URL et NEXT_PUBLIC_SUPABASE_*,
puis tester la prévisualisation. Ne pas lancer de migration ni de déploiement
automatique. Après décision de mise en ligne, mesurer les coûts, la vitesse et
le référencement réels avant toute nouvelle optimisation.
