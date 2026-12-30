# FaydaReads V9.7 — livraison cumulative V9.0 à V9.7

## Installation (depuis V9.2)
1. Sauvegarder le dossier local et la base. Conserver le dossier **.git** ainsi que les vraies valeurs de **.env.local** ; le fichier fourni ne contient aucun secret.
2. Dans Supabase SQL Editor, **exécuter manuellement une seule fois le fichier complet database/install-library-v9.7.sql** après installation V8.0. Il ajoute uniquement la table privée fayda_study_sync et la fonction de sauvegarde ; les œuvres, comptes, rôles et sauvegardes V8 ne sont pas modifiés. En cas d'erreur, arrêter et vérifier la migration précédente. Pas de relance des migrations déjà installées.
3. Copier le contenu de FaydaReads-V9.7 dans le projet local. Ne pas écraser les valeurs existantes du .env.local par les valeurs vides.
4. Terminal VS Code : npm install ; npm run build ; npm run dev. Vérifier la recette à localhost puis avec deux comptes distincts et deux appareils.
5. Après validation : git add . ; git commit -m "FaydaReads V9.7" ; git push origin main. Vérifier les variables Vercel et le déploiement.
6. Recharger la PWA en ligne pour renouveler le cache public. Le projet reste utilisable en local si la migration V9.7 n'est pas faite ; seule la synchronisation distante des révisions manque.

## V9.0–V9.2 (conservées)
Recherche publique multilingue, passages sources, exercice de rappel, révisions espacées et hors connexion.

## V9.3 — recherche thématique et pilote documentaire IA
- Recherches lexicales élargies via huit thèmes avec termes associés FR/EN/AR. Les correspondances indirectes sont marquées. Ce n'est pas une recherche vectorielle exhaustive sur tout le corpus ; aucun embedding ou index vectoriel n'a été déployé.
- Assistant expérimental : bouton de synthèse après une recherche. Le serveur vérifie le compte et le rôle éditorial admin ; il recharge les cinq passages maximum depuis la projection publique, jamais depuis les brouillons ou archives ou textes privés.
- La synthèse est distincte du texte original, sans publication automatique, avec liens vers les passages effectivement cités et contrôle de leurs identifiants. Une synthèse IA peut rester erronée même avec des liens corrects. Faire relire par une personne compétente.
- **Désactivé par défaut.** Pour un pilote administrateur seulement, fournir FAYDA_AI_ENABLED=true, GEMINI_API_KEY (secret serveur uniquement) et FAYDA_GEMINI_MODEL (modèle Gemini disponible pour votre compte) dans l'environnement serveur et Vercel. Ne jamais préfixer ces variables NEXT_PUBLIC_. Redémarrer/redéployer. Ne pas envoyer de notes personnelles dans la question. Le lecteur doit accepter l'envoi de la question et des extraits publics à Gemini à chaque demande.
- Limite locale à l'instance du serveur : 5 demandes par jour, 30 secondes entre demandes. Cette limite **n'est pas globale** sur plusieurs instances Vercel ; définir un plafond de quota et de budget chez le fournisseur avant activation. Aucun appel payé ni essai sur une véritable clé n'a été réalisé. La recherche sans IA reste accessible aux lecteurs.
- Les routes anciennes de génération éditoriale restent désactivées.

## V9.4 — Parcours personnalisé
Dans Mon apprentissage : objectif quotidien de 1 à 30 passages, langue de mémorisation préférée, thème personnel, priorités issues du calendrier, nombre de passages distincts évalués aujourd'hui (heure de Dakar). Le thème ouvre une recherche préremplie. Les exercices se basent sur les textes existants et l'autoévaluation, sans estimation automatique de récitation.

## V9.5 — Synchronisation privée des révisions
Depuis Mon apprentissage ou Synchronisation : révisions, niveaux, dates, titres et parcours synchronisables volontairement.
- Fusion par dernière date de révision ; à date identique, niveau plus prudent puis échéance la plus proche. Le parcours choisi sur l'appareil est conservé.
- Contrôle de génération et de version contre les conflits ; aucune synchronisation automatique.
- Export/import JSON local et suppression de la sauvegarde distante. La sauvegarde ne contient ni notes de lecture, ni mots de passe, ni audio.
- Données locales conservées après déconnexion : sur appareil partagé, vérifier leur propriétaire avant synchronisation.
- La V8 garde son stockage et son format existants.

## V9.6 — ergonomie et accessibilité
Focus clavier visible, contrôles de 44 px sur les nouveaux écrans, accès direct au bloc d'exercice, options de langue, texte arabe en Amiri, petits écrans et réduction des animations. Le site ne constitue pas une certification WCAG ; effectuer les tests clavier, lecteur d'écran, zoom 200 %, Android et iPhone.

## V9.7 — préparation de la bêta
Centre d'aide → Participer à la bêta ou /beta : parcours de test, état réussi/problème/non testé, priorité, étapes et résultats, export texte anonymisé volontaire. Aucun retour n'est transmis automatiquement. L'administration dispose d'une checklist de lancement mise à jour. Pas de participation réelle de condisciples revendiquée.

## Vérifications
- Compilation Next.js et TypeScript validée avec variables fictives.
- 16 assertions V9.7 : thèmes, liens de citation, paramètres, fusion et agenda.
- 63 contrôles V8.0 + 19 RLS V9.7 sur PGlite : comptes isolés même pour admin, accès anonyme refusé, conflit, suppression et format.
- Recette navigateur 320 px, 390 px et 1440 px : recherche FR/EN/AR et thématique, absence de source, IA désactivée, exercice et calendrier, parcours, fusion simulée, export bêta et lecture des copies locales.
- Ni l'environnement Supabase distant, ni GitHub/Vercel, ni une clé Gemini réelle n'ont été modifiés ou testés. La recette sur appareils réels et auprès des condisciples reste à effectuer.
