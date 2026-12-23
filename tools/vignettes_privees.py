#!/usr/bin/env python3
"""
Vignettes privées de la vitrine CEGIT
=====================================

Certaines fiches de la vitrine (CegitImmo, CegitFlux, PoliScope…) ne s'affichent
qu'après connexion avec le compte « admin ». Leur contenu n'est jamais publié en
clair : il est chiffré (AES-256-GCM, clé dérivée du mot de passe admin par
PBKDF2-SHA256) dans assets/vignettes-privees.json. La page le déchiffre dans le
navigateur quand l'administrateur se connecte.

Usage (depuis la racine du dépôt) :

  python tools/vignettes_privees.py extraire
      Déchiffre les fiches privées dans vignettes-privees.local.json
      (fichier ignoré par Git, à ne jamais publier) pour les modifier.

  python tools/vignettes_privees.py chiffrer
      Rechiffre vignettes-privees.local.json vers assets/vignettes-privees.json.
      Options : --nouveau-mot-de-passe-admin  --nouveau-mot-de-passe-visiteur

Format du fichier local : une liste de fiches
  [{"group": "reseaux", "position": 0, "html": "<article class=\"card\">…</article>"}, …]
  group    : valeur data-group de la section (pilotage, collectivites, reseaux, mobilite, economie, api)
  position : rang de la fiche dans sa section (0 = première)

Dépendance : pip install cryptography
"""
import argparse, base64, getpass, json, os, secrets, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(RACINE, 'assets', 'vignettes-privees.json')
LOCAL = os.path.join(RACINE, 'vignettes-privees.local.json')
ITER = 210000
b64 = lambda b: base64.b64encode(b).decode()
unb64 = base64.b64decode


def derive(mdp, sel, iterations=ITER):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=sel, iterations=iterations).derive(mdp.encode('utf-8'))


def lire_public():
    with open(PUBLIC, encoding='utf-8') as f:
        return json.load(f)


def extraire():
    pub = lire_public()
    mdp = getpass.getpass('Mot de passe admin : ')
    cle = derive(mdp, unb64(pub['admin']['sel']), pub['iterations'])
    try:
        clair = AESGCM(cle).decrypt(unb64(pub['admin']['iv']), unb64(pub['admin']['donnees']), None)
    except Exception:
        sys.exit('Mot de passe incorrect.')
    with open(LOCAL, 'w', encoding='utf-8') as f:
        json.dump(json.loads(clair), f, ensure_ascii=False, indent=2)
    print('Fiches privées déchiffrées dans', LOCAL, '(ne pas publier ce fichier).')


def chiffrer(nouveau_admin=False, nouveau_visiteur=False):
    with open(LOCAL, encoding='utf-8') as f:
        fiches = json.load(f)
    pub = lire_public() if os.path.exists(PUBLIC) else None

    if pub and not nouveau_admin:
        mdp_admin = getpass.getpass('Mot de passe admin actuel : ')
        try:
            cle = derive(mdp_admin, unb64(pub['admin']['sel']), pub['iterations'])
            AESGCM(cle).decrypt(unb64(pub['admin']['iv']), unb64(pub['admin']['donnees']), None)
        except Exception:
            sys.exit('Mot de passe admin incorrect.')
    else:
        mdp_admin = getpass.getpass('Nouveau mot de passe admin : ')
        if mdp_admin != getpass.getpass('Confirmer : '):
            sys.exit('Les deux saisies diffèrent.')

    if pub and not nouveau_visiteur:
        visiteur = pub['visiteur']
    else:
        mdp_vis = getpass.getpass('Nouveau mot de passe visiteur : ')
        if mdp_vis != getpass.getpass('Confirmer : '):
            sys.exit('Les deux saisies diffèrent.')
        sel_v = secrets.token_bytes(16)
        visiteur = {'identifiant': 'visiteur', 'sel': b64(sel_v), 'empreinte': b64(derive(mdp_vis, sel_v))}

    sel = secrets.token_bytes(16)
    iv = secrets.token_bytes(12)
    donnees = AESGCM(derive(mdp_admin, sel)).encrypt(iv, json.dumps(fiches, ensure_ascii=False).encode('utf-8'), None)
    sortie = {
        'version': 1, 'iterations': ITER,
        'admin': {'identifiant': 'admin', 'sel': b64(sel), 'iv': b64(iv), 'donnees': b64(donnees)},
        'visiteur': visiteur,
    }
    with open(PUBLIC, 'w', encoding='utf-8') as f:
        json.dump(sortie, f, indent=2)
    print(len(fiches), 'fiche(s) chiffrée(s) dans', PUBLIC)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='Vignettes privées de la vitrine CEGIT')
    p.add_argument('action', choices=['extraire', 'chiffrer'])
    p.add_argument('--nouveau-mot-de-passe-admin', action='store_true')
    p.add_argument('--nouveau-mot-de-passe-visiteur', action='store_true')
    a = p.parse_args()
    if a.action == 'extraire':
        extraire()
    else:
        chiffrer(a.nouveau_mot_de_passe_admin, a.nouveau_mot_de_passe_visiteur)
