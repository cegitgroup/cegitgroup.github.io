// Qui est connecté : adresse, rôle et plateformes autorisées.
import { emailConnecte, lireAcces, json } from '../../lib/commun.js';

export async function onRequestGet({ request, env }) {
  const email = await emailConnecte(request, env);
  if (!email) return json({ erreur: 'non connecté' }, 401);
  const { membres } = await lireAcces(env);
  const m = membres[email];
  if (!m) return json({ email, role: null, plateformes: [] });
  return json({ email, role: m.role === 'admin' ? 'admin' : 'membre', plateformes: m.role === 'admin' ? ['*'] : (m.plateformes || []) });
}
