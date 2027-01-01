// Lance l'application des droits dans Cloudflare Access, puis permet d'en suivre l'état.
import { gh, json, lireAcces, WORKFLOW } from '../../../lib/commun.js';

export async function onRequestPost({ request, env }) {
  const { simulation } = await request.json().catch(() => ({}));
  const depuis = new Date(Date.now() - 10000).toISOString().slice(0, 19);
  // Les droits partent en entrée du workflow : ils n'apparaissent pas dans les journaux, qui sont publics.
  const { membres } = await lireAcces(env);
  await gh(env, 'POST', `/actions/workflows/${WORKFLOW}/dispatches`, { ref: 'main', inputs: { simulation: simulation ? 'true' : 'false', acces: JSON.stringify({ membres }) } });
  return json({ ok: true, depuis });
}

export async function onRequestGet({ request, env }) {
  const depuis = new URL(request.url).searchParams.get('depuis') || '';
  const j = await gh(env, 'GET', `/actions/workflows/${WORKFLOW}/runs?event=workflow_dispatch&per_page=5`);
  const run = (j?.workflow_runs || []).find((r) => r.created_at >= depuis);
  return json(run ? { statut: run.status, conclusion: run.conclusion, url: run.html_url } : { statut: 'attente' });
}
