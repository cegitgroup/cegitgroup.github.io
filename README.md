# cegitgroup.github.io

Page vitrine des plateformes du **CEGIT** (Centre d'Expertise en Géomatique et Ingénierie Territoriale), publiée sur https://cegitgroup.github.io

- `index.html` : la page (autonome, sans compilation).
- `assets/logo-cegit.png` : logo officiel affiché dans l'en-tête.

Pour ajouter une plateforme : copier un bloc `<article class="card">` dans la section voulue et adapter le titre, le texte et les liens.

## Affichage et accès

Toutes les plateformes s'affichent en vignettes (logo, nom, « Demander une démo », « Se connecter »).
« Se connecter » ouvre la plateforme, protégée par Cloudflare Access : code reçu par e-mail sur une adresse
@cegitgroup.com, puis accès si la personne est autorisée, sinon « L'accès à cette plateforme est restreint. ».

## Gestion des accès (back-office `gerer-acces.html`)

Tableau Membres / Plateformes : cocher = autorisé ; rôle Administrateur = accès à tout. « Enregistrer et appliquer » :
1. enregistre les droits dans la **variable de dépôt privée** `ACCES_CEGIT` (jamais publiée dans le dépôt ni dans les journaux) ;
2. lance le workflow `.github/workflows/acces-cloudflare.yml`, qui exécute `tools/acces-cloudflare.mjs` :
   une application Access « CEGIT – Nom » par plateforme, avec la liste des adresses autorisées et le message de refus.
   La case « Simulation » liste les changements sans rien modifier.

Mise en place (une fois) :
- **Secrets du dépôt** (Settings › Secrets and variables › Actions › Secrets) : `CF_API_TOKEN` (jeton Cloudflare :
  Access: Apps and Policies — Edit ; Access: Organizations, Identity Providers, and Groups — Read) et `CF_ACCOUNT_ID`.
- **Jeton GitHub du back-office** (github.com › Settings › Developer settings › Fine-grained tokens) : propriétaire
  `cegitgroup`, dépôt `cegitgroup.github.io` seulement, permissions **Actions : Read and write** et **Variables : Read and write**.
  Il se saisit dans le back-office et reste dans le navigateur.

Plateformes : liste dans `assets/plateformes.json` (+ logo dans `assets/logos/`, + vignette dans `index.html`).

## Droits

© 2026 CEGIT. Tous droits réservés. Projet initié par Bathie Ndiaye, cofondateur du CEGIT.
Toute copie, modification ou réutilisation demande l'accord écrit du CEGIT : voir [LICENSE](LICENSE).
Les composants et données de tiers gardent leurs propres licences.
