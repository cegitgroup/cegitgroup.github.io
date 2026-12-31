# cegitgroup.github.io

Page vitrine des plateformes du **CEGIT** (Centre d'Expertise en Géomatique et Ingénierie Territoriale), publiée sur https://cegitgroup.github.io

- `index.html` : la page (autonome, sans compilation).
- `assets/logo-cegit.png` : logo officiel affiché dans l'en-tête.

Pour ajouter une plateforme : copier un bloc `<article class="card">` dans la section voulue et adapter le titre, le texte et les liens.

## Affichage et accès

- **Sans connexion** : toutes les plateformes en vignettes (logo + nom) ; boutons « Demander une démo » (Web3Forms → contact@cegitgroup.com) et « Se connecter ».
- **Collègue connecté** (bouton « Connexion », adresse @cegitgroup.com) : seulement les vignettes cochées pour lui.
- **Administrateur** : toutes les vignettes, plus le lien « Gérer les accès ».

Fichiers :
- `assets/plateformes.json` : liste des plateformes (nom, rubrique, logo, lien).
- `assets/acces.json` : qui voit quoi (`admins`, `tous`, `utilisateurs`). Se modifie avec la page **`gerer-acces.html`** : cocher, télécharger `acces.json`, le déposer dans `assets/` sur GitHub.

Limite : la connexion vérifie le domaine de l'adresse mais n'envoie pas de code (filtre d'affichage).
Les démos restent protégées par Cloudflare Access (code envoyé sur l'adresse @cegitgroup.com).

## Droits

© 2026 CEGIT. Tous droits réservés. Projet initié par Bathie Ndiaye, cofondateur du CEGIT.
Toute copie, modification ou réutilisation demande l'accord écrit du CEGIT : voir [LICENSE](LICENSE).
Les composants et données de tiers gardent leurs propres licences.
