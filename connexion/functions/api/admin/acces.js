// Lire / enregistrer les droits (variable de dépôt privée ACCES_CEGIT).
import { gh, json, VARIABLE } from '../../../lib/commun.js';

export async function onRequestGet({ data }) {
  return json({ membres: data.acces.membres, moi: data.email });
}

export async function onRequestPut({ request, env, data }) {
  const entree = await request.json();
  const membres = {};
  for (const [e, m] of Object.entries(entree.membres || {})) {
    const email = String(e).trim().toLowerCase();
    if (!/^[^@\s]+@cegitgroup\.com$/.test(email)) continue;
    membres[email] = { role: m.role === 'admin' ? 'admin' : 'membre', plateformes: [...new Set((m.plateformes || []).map(String))] };
  }
  if (!Object.values(membres).some((m) => m.role === 'admin')) return json({ erreur: 'Il faut au moins un administrateur.' }, 400);
  if (membres[data.email]?.role !== 'admin') return json({ erreur: 'Vous ne pouvez pas retirer votre propre rôle d\'administrateur.' }, 400);
  const valeur = JSON.stringify({ membres });
  if (data.acces.existe) await gh(env, 'PATCH', `/actions/variables/${VARIABLE}`, { name: VARIABLE, value: valeur });
  else await gh(env, 'POST', '/actions/variables', { name: VARIABLE, value: valeur });
  return json({ ok: true });
}
