# cegitgroup.github.io

Page vitrine des plateformes du **CEGIT** (Centre d'Expertise en Géomatique et Ingénierie Territoriale), publiée sur https://cegitgroup.github.io

- `index.html` : la page (autonome, sans compilation).
- `assets/logo-cegit.png` : logo officiel affiché dans l'en-tête.

Pour ajouter une plateforme : copier un bloc `<article class="card">` dans la section voulue et adapter le titre, le texte et les liens.

## Affichage et connexion

La vitrine publique ne montre que le **nom et le logo** de chaque plateforme (logos dans `assets/logos/`).
Un clic sur une tuile ouvre le formulaire de demande de démonstration (Web3Forms → contact@cegitgroup.com).
Les plateformes réservées (PoliScope, CegitFlux, CegitImmo, RISCE Talents, Horizon Diaspora) n'y figurent pas.

Le bouton « Connexion » mène à l'**Espace CEGIT** (https://espace-cegit.pages.dev, dépôt privé `cegitgroup/espace-cegit`) :
connexion par code reçu sur une adresse @cegitgroup.com, puis chaque collègue voit le détail des plateformes que
l'administrateur lui a ouvertes. Les droits s'y gèrent case par case et s'appliquent aussi aux démos (Cloudflare Access).

Pour ajouter une plateforme à la vitrine : une tuile dans la bonne section de `index.html` + son logo dans `assets/logos/`,
et la même plateforme dans le catalogue de l'Espace CEGIT (`functions/_lib/catalogue.js`).

## Droits

© 2026 CEGIT. Tous droits réservés. Projet initié par Bathie Ndiaye, cofondateur du CEGIT.
Toute copie, modification ou réutilisation demande l'accord écrit du CEGIT : voir [LICENSE](LICENSE).
Les composants et données de tiers gardent leurs propres licences.
