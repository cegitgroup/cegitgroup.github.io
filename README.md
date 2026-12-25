# cegitgroup.github.io

Page vitrine des plateformes du **CEGIT** (Centre d'Expertise en Géomatique et Ingénierie Territoriale), publiée sur https://cegitgroup.github.io

- `index.html` : la page (autonome, sans compilation).
- `assets/logo-cegit.png` : logo officiel affiché dans l'en-tête.

Pour ajouter une plateforme : copier un bloc `<article class="card">` dans la section voulue et adapter le titre, le texte et les liens.

## Fiches privées et connexion

Certaines fiches ne s'affichent qu'après connexion avec le compte `admin`.
Elles ne figurent pas dans `index.html` : elles sont chiffrées (AES-256-GCM, clé dérivée du mot de passe
par PBKDF2-SHA256) dans `assets/vignettes-privees.json`. Le compte `visiteur` voit la même chose qu'un
visiteur anonyme. Aucun mot de passe n'est écrit dans le dépôt.

Modifier les fiches privées ou les mots de passe (Python + `pip install cryptography`) :

```
python tools/vignettes_privees.py extraire     # déchiffre dans vignettes-privees.local.json (ignoré par Git)
# … modifier le fichier local : ajouter/retirer une fiche, changer group/position …
python tools/vignettes_privees.py chiffrer     # rechiffre vers assets/vignettes-privees.json
python tools/vignettes_privees.py chiffrer --nouveau-mot-de-passe-admin --nouveau-mot-de-passe-visiteur
```

Pour rendre une fiche privée : la retirer de `index.html`, l'ajouter au fichier local, puis `chiffrer`.
Ce filtre ne gère que l'affichage de la vitrine : les démos restent protégées par Cloudflare Access.

## Droits

© 2026 CEGIT. Tous droits réservés. Projet initié par Bathie Ndiaye, cofondateur du CEGIT.
Toute copie, modification ou réutilisation demande l'accord écrit du CEGIT : voir [LICENSE](LICENSE).
Les composants et données de tiers gardent leurs propres licences.
