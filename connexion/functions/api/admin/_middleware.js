// Toutes les routes /api/admin/* sont réservées aux administrateurs (rôle lu dans ACCES_CEGIT).
import { emailConnecte, lireAcces, json } from '../../../lib/commun.js';

export async function onRequest(ctx) {
  const email = await emailConnecte(ctx.request, ctx.env);
  if (!email) return json({ erreur: 'Connexion requise.' }, 401);
  const acces = await lireAcces(ctx.env);
  if (acces.membres[email]?.role !== 'admin') return json({ erreur: 'Réservé aux administrateurs.' }, 403);
  ctx.data.email = email; ctx.data.acces = acces;
  return ctx.next();
}
