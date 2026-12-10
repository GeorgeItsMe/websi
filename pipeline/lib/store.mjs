// Сборы и отметки по лидам. Сбор — это файл data/<ниша>-<город>-<дата>.json от pipeline/run.mjs.
import fs from 'node:fs'; import path from 'node:path';
import { DATA } from './config.mjs';
import { L } from './i18n.mjs';
const RUN_ID = /^[\p{L}\p{N}-]+$/u;
const cache = new Map();   // файл -> { mtime, run }

export function readRun(id) {
  if (!RUN_ID.test(id || '')) return null;
  const f = path.join(DATA, id + '.json'); let mt;
  try { mt = fs.statSync(f).mtimeMs; } catch { return null; }
  const hit = cache.get(f); if (hit?.mt === mt) return hit.run;
  let run; try { run = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; }
  if (!Array.isArray(run?.leads)) return null;
  cache.set(f, { mt, run }); return run;
}
const LEAD = ['dead', 'no_site', 'social_only', 'outdated'];
export function listRuns() {
  let files = []; try { files = fs.readdirSync(DATA).filter(f => f.endsWith('.json') && RUN_ID.test(f.slice(0, -5))); } catch {}
  return files.map(f => { const id = f.slice(0, -5); const run = readRun(id); return run && { id, niche: run.niche, city: run.city, lang: run.lang || 'ru', sources: run.sources || [...new Set(run.leads.flatMap(l => Object.keys(l.sources || {})))], collectedAt: run.collectedAt, total: run.leads.length, leads: run.leads.filter(l => LEAD.includes(l.site?.status)).length }; })
    .filter(Boolean).sort((a, b) => (b.collectedAt || '').localeCompare(a.collectedAt || ''));
}
export const keyOf = lead => Object.entries(lead.sources || {}).map(([k, v]) => `${k}:${v}`)[0] || '';
export function findLead(key, runId) {
  const ids = runId ? [runId] : listRuns().map(r => r.id);
  for (const id of ids) { const run = readRun(id); const lead = run?.leads.find(l => Object.entries(l.sources || {}).some(([k, v]) => `${k}:${v}` === key)); if (lead) return { lead, run, runId: id }; }
  return null;
}

// Отметки: на каком шаге лид и заметка. stage: new | sent | talk | won | lost.
const STAGES = ['new', 'sent', 'talk', 'won', 'lost'];
const stateFile = () => path.join(DATA, 'state.json');
export function leadStates() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return {}; } }
export function setLeadState(key, patch) {
  if (!/^[a-z0-9]+:[A-Za-z0-9_-]+$/.test(key)) throw new Error(L('Неверный ключ лида'));
  const all = leadStates(); const cur = all[key] || { stage: 'new', note: '' };
  if (patch.stage !== undefined) { if (!STAGES.includes(patch.stage)) throw new Error(L('Неверный шаг')); cur.stage = patch.stage; }
  if (patch.note !== undefined) cur.note = String(patch.note).slice(0, 2000);
  cur.at = new Date().toISOString(); all[key] = cur;
  fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(stateFile(), JSON.stringify(all, null, 1));
  return cur;
}
