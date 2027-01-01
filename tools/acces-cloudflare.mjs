// Applique dans Cloudflare Access les droits saisis dans l'administration (connexion-cegit.pages.dev/admin/).
// Lancé par le workflow GitHub « Accès aux plateformes (Cloudflare) ».
// Droits : JSON { membres: { "email": { role: "admin"|"membre", plateformes: ["id", …] } } },
//   transmis par l'administration (entrée « acces » du workflow) et lus dans le fichier d'événement de GitHub.
//   Les journaux du dépôt sont publics : ne jamais passer ces droits par « env » ni afficher une adresse.
//   En local, pour les essais seulement : variable d'environnement ACCES_CEGIT.
// Variables d'environnement :
//   CF_API_TOKEN, CF_ACCOUNT_ID   (secrets du dépôt)
//   SIMULATION=true  → liste les changements sans rien modifier
// Pour chaque plateforme de assets/plateformes.json : une application Access « CEGIT – Nom »
// (adresse.pages.dev et *.adresse.pages.dev) + une politique du même nom listant les adresses
// autorisées (administrateurs + membres cochés), message de refus personnalisé.
import { readFileSync } from 'node:fs';

// Page affichée à un membre non autorisé (Cloudflare refuse la ponctuation dans un message personnalisé).
const PAGE_REFUS = 'https://solutions.cegitgroup.com/acces-restreint.html';
const PREFIXE = 'CEGIT – ';
const DUREE = '24h';
const ANCIENNE = process.env.ANCIENNE_APP || 'Démos CEGIT';
const SIMULATION = String(process.env.SIMULATION) === 'true';
const DOMAINE = 'cegitgroup.com';
const BASE = (process.env.CF_API_BASE || 'https://api.cloudflare.com/client/v4') + `/accounts/${process.env.CF_ACCOUNT_ID}`;

function stop(msg) { console.error('ERREUR : ' + msg); process.exit(1); }
if (!process.env.CF_API_TOKEN || !process.env.CF_ACCOUNT_ID) stop('secrets CF_API_TOKEN et CF_ACCOUNT_ID manquants dans le dépôt.');
const SUR_GITHUB = process.env.GITHUB_ACTIONS === 'true';
function lireDroits() {
  if (!SUR_GITHUB) return process.env.ACCES_CEGIT || '';
  return JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs?.acces || '';
}
let acces;
try { acces = JSON.parse(lireDroits()); } catch { stop("droits non transmis : lancez l'application depuis l'administration (https://connexion-cegit.pages.dev/admin/)."); }
// Filet de sécurité : GitHub masque ces adresses si un message d'erreur venait à en contenir une.
if (SUR_GITHUB) for (const e of Object.keys(acces?.membres || {})) console.log('::add-mask::' + e);
const membres = Object.entries(acces.membres || {})
  .map(([e, m]) => [String(e).trim().toLowerCase(), m])
  .filter(([e]) => e.endsWith('@' + DOMAINE));
const admins = membres.filter(([, m]) => m.role === 'admin').map(([e]) => e);
if (!admins.length) stop('aucun administrateur : au moins un membre doit être admin.');
const PLATEFORMES = JSON.parse(readFileSync(new URL('../assets/plateformes.json', import.meta.url), 'utf8'))
  .map((p) => ({ ...p, hote: new URL(p.url).hostname }))
  // Page de connexion de la vitrine : ouverte à tous les membres enregistrés.
  .concat([{ id: '_connexion', nom: 'Connexion', hote: process.env.CONNEXION_HOTE || 'connexion-cegit.pages.dev', tous: true }]);

async function appel(methode, chemin, corps) {
  const r = await fetch(BASE + chemin, {
    method: methode,
    headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  let j = {};
  try { j = await r.json(); } catch {}
  if (!r.ok || j.success === false) {
    const d = (j.errors || []).map((e) => `${e.code || ''} ${e.message || ''}`.trim()).join(' ; ');
    throw new Error(`${methode} ${chemin} → ${r.status}${d ? ' : ' + d : ''}`);
  }
  return j;
}
async function tout(chemin) {
  const res = [];
  for (let page = 1; page < 50; page++) {
    const j = await appel('GET', `${chemin}?page=${page}&per_page=50`);
    res.push(...(j.result || []));
    if (!j.result_info?.total_pages || page >= j.result_info.total_pages) break;
  }
  return res;
}
const regles = (inc) => (inc || []).map((r) => r.email ? 'e:' + String(r.email.email).toLowerCase()
  : r.email_domain ? 'd:' + r.email_domain.domain : JSON.stringify(r)).sort().join('|');
const uris = (a) => (a.destinations || []).map((d) => d.uri);
const sansHote = (dest, h) => dest.filter((d) => d.uri !== h && d.uri !== '*.' + h);
function corpsApp(app, modifs) {
  const c = {
    name: app.name, type: app.type || 'self_hosted',
    destinations: (app.destinations || []).map((d) => ({ type: d.type || 'public', uri: d.uri })),
    session_duration: app.session_duration || DUREE,
    allowed_idps: app.allowed_idps || [], auto_redirect_to_identity: !!app.auto_redirect_to_identity,
    app_launcher_visible: app.app_launcher_visible ?? true,
    custom_deny_url: app.custom_deny_url || undefined,
    policies: (app.policies || []).map((p, i) => ({ id: p.id, precedence: p.precedence ?? i + 1 })),
    ...modifs,
  };
  if (c.destinations.length) c.domain = c.destinations[0].uri;
  return c;
}

const [apps, politiques, idps] = await Promise.all([
  tout('/access/apps'), tout('/access/policies'),
  appel('GET', '/access/identity_providers').then((j) => j.result || []),
]);
const otp = idps.find((i) => i.type === 'onetimepin');
const ancienne = () => apps.find((a) => a.name === ANCIENNE);

console.log(`${membres.length} membre(s), dont ${admins.length} administrateur(s) ; ${PLATEFORMES.length} plateformes.${SIMULATION ? ' MODE SIMULATION : rien ne sera modifié.' : ''}`);
let nb = 0;
const enAttente = [];
const fait = (txt) => { nb++; console.log((SIMULATION ? '• à faire : ' : '✓ ') + txt); };

for (const p of PLATEFORMES) {
  const nom = PREFIXE + p.nom;
  const emails = [...new Set([...admins, ...membres.filter(([, m]) => p.tous || (m.plateformes || []).includes(p.id)).map(([e]) => e)])].sort();
  const include = emails.map((email) => ({ email: { email } }));
  const resume = `${emails.length} personne(s) autorisée(s)`;

  // 1. Politique d'accès
  let pol = politiques.find((x) => x.name === nom);
  const corpsPol = { name: nom, decision: 'allow', include, exclude: [], require: [], session_duration: DUREE };
  if (!pol) {
    fait(`${p.nom} : création de la politique (${resume})`);
    if (!SIMULATION) { pol = (await appel('POST', '/access/policies', corpsPol)).result; politiques.push(pol); }
  } else if (regles(pol.include) !== regles(include)) {
    fait(`${p.nom} : mise à jour des accès (${resume})`);
    if (!SIMULATION) await appel('PUT', `/access/policies/${pol.id}`, corpsPol);
  }

  // 2. Application Access dédiée
  let app = apps.find((a) => a.name === nom) || apps.find((a) => a !== ancienne() && uris(a).includes(p.hote));
  if (!app) {
    const anc = ancienne();
    let restaurer = null;
    if (anc && uris(anc).some((u) => u === p.hote || u === '*.' + p.hote)) {
      const avant = (anc.destinations || []).map((d) => ({ type: d.type || 'public', uri: d.uri }));
      restaurer = async () => { if (apps.includes(anc)) { await appel('PUT', `/access/apps/${anc.id}`, corpsApp(anc, { destinations: avant })); anc.destinations = avant; console.log(`↩ ${p.nom} : remise sous la protection commune « ${ANCIENNE} » après l'erreur`); } };
      fait(`${p.nom} : retrait de l'application commune « ${ANCIENNE} »`);
      if (!SIMULATION) {
        const reste = sansHote(anc.destinations || [], p.hote);
        if (reste.length) { await appel('PUT', `/access/apps/${anc.id}`, corpsApp(anc, { destinations: reste.map((d) => ({ type: d.type || 'public', uri: d.uri })) })); anc.destinations = reste; }
        else { await appel('DELETE', `/access/apps/${anc.id}`); apps.splice(apps.indexOf(anc), 1); fait(`application commune « ${ANCIENNE} » supprimée (vide)`); }
      } else anc.destinations = sansHote(anc.destinations || [], p.hote);
    }
    fait(`${p.nom} : création de l'application Access « ${nom} »`);
    if (!SIMULATION) try { await appel('POST', '/access/apps', {
      name: nom, type: 'self_hosted', domain: p.hote,
      destinations: [{ type: 'public', uri: p.hote }, { type: 'public', uri: '*.' + p.hote }],
      session_duration: DUREE, app_launcher_visible: true, custom_deny_url: PAGE_REFUS,
      ...(otp ? { allowed_idps: [otp.id], auto_redirect_to_identity: true } : {}),
      policies: [{ id: pol.id, precedence: 1 }],
    }); } catch (err) {
      if (restaurer) await restaurer().catch(() => {});
      // Site Cloudflare Pages pas encore créé : on le signale et on traite les plateformes suivantes.
      if (!/does not belong to zone/i.test(err.message)) throw err;
      nb--; enAttente.push(p); console.log(`::warning::${p.nom} : ${p.hote} n'existe pas encore dans Cloudflare Pages. Créez le site, puis relancez aussitôt pour le protéger.`);
    }
  } else {
    const ids = (app.policies || []).map((x) => x.id);
    if (!pol || ids.length !== 1 || ids[0] !== pol.id || app.custom_deny_url !== PAGE_REFUS) {
      fait(`${p.nom} : l'application « ${app.name} » n'applique plus que la politique « ${nom} » et affiche la page « accès restreint »`);
      if (!SIMULATION) {
        const complet = (await appel('GET', `/access/apps/${app.id}`)).result;
        await appel('PUT', `/access/apps/${app.id}`, corpsApp(complet, { policies: [{ id: pol.id, precedence: 1 }], custom_deny_url: PAGE_REFUS }));
      }
    }
  }
}
console.log(nb ? `${nb} changement(s) ${SIMULATION ? 'à appliquer' : 'appliqué(s)'}.` : 'Cloudflare Access est déjà à jour.');
if (enAttente.length) console.log(`En attente du site Cloudflare Pages : ${enAttente.map((p) => p.nom).join(', ')}.`);
