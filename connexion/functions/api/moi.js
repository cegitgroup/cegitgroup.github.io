// Qui est connecté : adresse, rôle et plateformes autorisées.
import { identite, lireAcces, json } from '../../lib/commun.js';

export async function onRequestGet({ request, env }) {
  const id = await identite(request, env);
  if (!id.email) return json({ erreur: 'non connecté', raison: id.raison }, 401);
  const email = id.email;
  let membres;
  try { ({ membres } = await lireAcces(env)); }
  catch (e) { return json({ erreur: 'droits illisibles', raison: String(e.message || e).slice(0, 200) }, 502); }
  const m = membres[email];
  if (!m) return json({ email, role: null, plateformes: [] });
  return json({ email, role: m.role === 'admin' ? 'admin' : 'membre', plateformes: m.role === 'admin' ? ['*'] : (m.plateformes || []) });
}
