# FaydaReads V5.1 — Architecture universelle du patrimoine
## Mise à jour manuelle (depuis V5.0)
1. Sauvegarde la base et le stockage, garde une copie du code précédent. Teste d’abord sur une base de recette.
2. Dans SQL Editor du projet Supabase voulu, exécute **en entier** le fichier `database/install-library-v5.1.sql` UNE FOIS. Les migrations jusqu’à V4.7 doivent déjà être installées. Ce script est transactionnel et additif ; il ajoute deux tables et leurs règles d’accès, sans réécrire le corpus existant. Aucun SQL n’a été exécuté sur le projet distant.
3. Remplace les fichiers locaux en conservant le dossier `.git` et ton vrai `.env.local` (celui livré est vide). Ne mets jamais de mot de passe, de clé secrète ni de code de récupération dans Git ou dans une variable NEXT_PUBLIC.
4. Dans VS Code : `npm install`, `npm run build`, `npm run dev`. Vérifie en local avant le commit et la mise en ligne. Puis `git status`, `git add .`, `git commit -m "FaydaReads V5.1 - Architecture du patrimoine"`, `git push origin main`. Vérifie le commit et le déploiement Vercel.
5. Si le nouveau SQL n’est pas encore installé, le sommaire historique reste fonctionnel. Le nouveau panneau d’administration signale l’indisponibilité du module.

## Utilisation
- Administration éditoriale → Ouvrages → choisir un ouvrage existant (ou créer une fiche d’ouvrage privée avec une référence vérifiée).
- Architecture de l’ouvrage → Ajouter une rubrique. Choisis son type (tome, chapitre, lettre alphabétique, section, sourate, étape de voyage, annexe ou partie), son parent facultatif, sa position parmi les rubriques sœurs, son titre et sa référence de sommaire/édition. Jusqu’à huit niveaux ; chaque position doit être unique parmi les sœurs.
- Un éditeur crée les rubriques en brouillon ; l’administrateur vérifie puis publie les parents avant les enfants. Une rubrique non publiée n’est jamais affichée publiquement. Le rôle administrateur respecte la configuration MFA existante.
- L’administrateur classe un texte de la page actuelle dans une rubrique publiée. Ce classement est une relation distincte : aucun identifiant de texte, passage, original, traduction, statut éditorial ou métadonnée de l’édition n’est réécrit. Le retrait du classement n’efface pas le texte.
- Consulte l’ouvrage public via « Ouvrages publiés ». Les textes classés sont regroupés selon le chemin hiérarchique, et les textes non classés restent visibles selon leur ancien chapitre/section. Les catégories vides ne sont pas affichées dans le sommaire. Si le texte est retiré de publication, son classement n’est plus visible du public. Si un texte modifiable est rattaché à un autre ouvrage via l'ancien atelier, retire son ancien classement avant de le reclasser.
- Les rubriques publiées sont figées à la V5.1 ; une rubrique en brouillon peut être supprimée si elle n'a pas d'enfant. Pour corriger un classement, l’administrateur peut le déplacer ou le retirer sans toucher aux textes. La révision/version des rubriques publiées sera une évolution ultérieure.

## Modèle bibliographique
Le recueil/la compilation sont représentés par le champ collection existant ; l’ouvrage et sa référence d’édition par fayda_books ; les textes et leurs versions éditoriales par fayda_corpus/fayda_heritage.
Les deux nouvelles tables sont fayda_library_sections (arbre par ouvrage) et fayda_library_placements (lien vers le texte existant). Nous n’introduisons pas encore de tables d’auteurs/éditions/compilations séparées pour éviter de dupliquer les données existantes. Une même fiche d'ouvrage représente une référence éditoriale.
Ce modèle accepte les quatre familles proposées : alphabétique, compilations thématiques, prose, ouvrages courts/voyages. Aucun nombre de chapitres ou vers, ordre alphabétique, titre de chapitre ou contenu n’a été importé automatiquement car il faut comparer les tables des matières aux éditions de référence. La V5.2 proposera les tables des matières dynamiques, avec une navigation plus riche ; V5.3 les lecteurs adaptés.

## Vérifications locales
- Build Next.js et TypeScript.
- Tests de logique pour la hiérarchie, l'ordre, la protection des rubriques privées et le sommaire historique.
- Test PostgreSQL local compatible PGlite sur le schéma éditorial existant : rôles lecteur/éditeur/relecteur/admin, publication du parent, incohérences de livre, droits de classement, invariance de la projection publique, retrait de publication.
- Les tests ne constituent pas un audit de la base distante ; vérifier le projet de recette, la configuration de la Data API et les rôles réels avant production.
