# cegitgroup.github.io

Page vitrine des plateformes du **CEGIT** (Centre d'Expertise en Géomatique et Ingénierie Territoriale), publiée sur https://cegitgroup.github.io

- `index.html` : la page (autonome, sans compilation).
- `assets/logo-cegit.png` : logo officiel affiché dans l'en-tête.

Pour ajouter une plateforme : copier un bloc `<article class="card">` dans la section voulue et adapter le titre, le texte et les liens.

## Affichage et accès

Toutes les plateformes s'affichent en vignettes (logo, nom, « Demander une démo », « Se connecter »).
« Se connecter » ouvre la plateforme, protégée par Cloudflare Access : code reçu par e-mail sur une adresse
@cegitgroup.com, puis accès si la personne est autorisée, sinon « L'accès à cette plateforme est restreint. ».

## Connexion des membres et gestion des accès

- **Connexion** (vitrine) → `https://connexion-cegit.pages.dev` : page protégée par Cloudflare Access (code reçu par e-mail,
  membres enregistrés uniquement), qui renvoie sur la vitrine avec l'adresse et le rôle (Admin / Membre) affichés en haut à droite.
- **Se connecter** (vignette) : connecté → la plateforme s'ouvre si elle est autorisée, sinon `acces-restreint.html` ;
  non connecté → passage par la page de connexion, qui fait la même vérification.
- **Administration** (admins) : `https://connexion-cegit.pages.dev/admin/` — tableau Membres / Plateformes, rôles,
  ajout d'adresses, « Enregistrer et appliquer » (case Simulation pour tester).

Fonctionnement :
- Les droits sont dans la **variable de dépôt privée** `ACCES_CEGIT` (jamais publiée). L'administration les transmet au workflow,
  qui n'affiche ni adresse ni rôle : les journaux du dépôt sont publics.
- Le workflow `.github/workflows/acces-cloudflare.yml` (`tools/acces-cloudflare.mjs`) crée dans Cloudflare Access une application
  « CEGIT – Nom » par plateforme (adresses autorisées, redirection vers `acces-restreint.html` en cas de refus)
  et « CEGIT – Connexion » (tous les membres).
- Le dossier `connexion/` est le projet Cloudflare Pages `connexion-cegit` (Root directory `connexion`, Build output `public`),
  avec ses fonctions dans `connexion/functions` (vérification du jeton Access, rôle lu dans `ACCES_CEGIT`).

Réglages :
- Secrets du dépôt GitHub : `CF_API_TOKEN` (Access: Apps and Policies — Edit ; Access: Organizations, Identity Providers, and Groups — Read)
  et `CF_ACCOUNT_ID`.
- Variables du projet Pages `connexion-cegit` : `GITHUB_TOKEN` (secret ; jeton fine-grained limité à `cegitgroup.github.io`,
  Actions + Variables en Read and write) et `TEAM_DOMAIN` (domaine d'équipe Cloudflare Access, ex. `xxxx.cloudflareaccess.com`).

## Droits

© 2026 CEGIT. Tous droits réservés. Projet initié par Bathie Ndiaye, cofondateur du CEGIT.
Toute copie, modification ou réutilisation demande l'accord écrit du CEGIT : voir [LICENSE](LICENSE).
Les composants et données de tiers gardent leurs propres licences.
