// Outils partagés des fonctions de la page de connexion (Cloudflare Pages Functions).
// Variables du projet Pages :
//   GITHUB_TOKEN  (secret)  jeton GitHub du back-office : Variables + Actions en lecture/écriture sur cegitgroup.github.io
//   TEAM_DOMAIN   (texte)   domaine d'équipe Cloudflare Access, ex. winter-poetry-c4f4.cloudflareaccess.com
//   ACCESS_AUD    (texte, facultatif)  « Application Audience (AUD) Tag » de l'application « CEGIT – Connexion »
export const DEPOT = 'cegitgroup/cegitgroup.github.io';
export const VARIABLE = 'ACCES_CEGIT';
export const WORKFLOW = 'acces-cloudflare.yml';
export const VITRINE = 'https://solutions.cegitgroup.com';

const b64url = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
const partie = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));
let CERTS = null;

// Vérifie le jeton signé par Cloudflare Access. Renvoie { email } ou { raison } (sans aucun secret).
export async function identite(request, env) {
  let equipe = (env.TEAM_DOMAIN || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  const jeton = request.headers.get('Cf-Access-Jwt-Assertion') || (cookie && cookie[1]);
  if (!equipe) return { raison: 'variable TEAM_DOMAIN absente du projet Pages' };
  if (!jeton) return { raison: 'aucun jeton Cloudflare Access reçu' };
  try {
    const [h, p, s] = jeton.split('.');
    const entete = partie(h), charge = partie(p);
    const autorises = equipe.split(/[\s,]+/).filter(Boolean);
    const emetteur = String(charge.iss || '').replace(/^https:\/\//, '');
    if (autorises.length > 1) equipe = autorises.includes(emetteur) ? emetteur : autorises[0];
    if (!CERTS || CERTS.exp < Date.now() || CERTS.equipe !== equipe) {
      const r = await fetch(env.ACCESS_CERTS_URL || `https://${equipe}/cdn-cgi/access/certs`);
      if (!r.ok) return { raison: `certificats introuvables pour ${equipe} (${r.status}) ; le jeton a été émis par ${charge.iss || '?'}` };
      CERTS = { cles: (await r.json()).keys || [], exp: Date.now() + 3600e3, equipe };
    }
    const jwk = CERTS.cles.find((k) => k.kid === entete.kid);
    if (!jwk) return { raison: `clé de signature inconnue pour ${equipe} (le jeton vient de ${charge.iss || '?'})` };
    const cle = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cle, b64url(s), new TextEncoder().encode(`${h}.${p}`)))) return { raison: 'signature invalide' };
    if (charge.iss !== `https://${equipe}`) return { raison: `émetteur inattendu : ${charge.iss}` };
    if (charge.exp * 1000 < Date.now()) return { raison: 'session expirée' };
    if (env.ACCESS_AUD && ![].concat(charge.aud).includes(env.ACCESS_AUD)) return { raison: 'audience inattendue' };
    const email = String(charge.email || '').toLowerCase();
    if (!email.endsWith('@cegitgroup.com')) return { raison: 'adresse hors du domaine cegitgroup.com' };
    return { email };
  } catch (e) { return { raison: 'jeton illisible : ' + (e.message || e) }; }
}
export async function emailConnecte(request, env) { return (await identite(request, env)).email || null; }

export async function gh(env, methode, chemin, corps) {
  const r = await fetch(`${env.GITHUB_API || 'https://api.github.com'}/repos/${DEPOT}${chemin}`, {
    method: methode,
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'connexion-cegit', ...(corps ? { 'Content-Type': 'application/json' } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  if (r.status === 404 && methode === 'GET') return null;
  if (!r.ok) throw new Error(`GitHub ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? {} : r.json();
}

export async function lireAcces(env) {
  const v = await gh(env, 'GET', `/actions/variables/${VARIABLE}`);
  if (!v) return { existe: false, membres: {} };
  try { return { existe: true, membres: JSON.parse(v.value).membres || {} }; } catch { return { existe: true, membres: {} }; }
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
