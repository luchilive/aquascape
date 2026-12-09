import type { Game } from '../core/types';
import { loadSoak, pushSoak, summarize, SOAK_KEY } from '../core/soak';

export interface DebugSample { fps: number; frameMs: number; simMs: number; renderMs: number; tier: number; px: number; parts: { bubbles: number; motes: number; ripples: number } }
const errors: string[] = [];
addEventListener('error', (e) => { errors.push(String(e.message).slice(0, 80)); if (errors.length > 5) errors.shift(); });
addEventListener('unhandledrejection', (e) => { errors.push('promise: ' + String(e.reason).slice(0, 70)); if (errors.length > 5) errors.shift(); });
const t0 = performance.now();

export function createDebug(getGame: () => Game, getSample: () => DebugSample) {
  const el = document.createElement('pre');
  el.id = 'debug';
  el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;margin:0;padding:6px 8px;background:rgba(0,0,0,.72);color:#9ff;font:11px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre';
  document.body.append(el);
  const fmtUp = (s: number) => `${Math.floor(s / 3600)}h${String(Math.floor(s / 60) % 60).padStart(2, '0')}m${String(Math.floor(s) % 60).padStart(2, '0')}s`;
  let saveKB = 0, lastSize = -1e9;
  // Mode endurance (?soak=1) : un échantillon par minute, conservé dans le navigateur, exportable avec Maj+E.
  const soak = new URLSearchParams(location.search).has('soak');
  let fMin = 1e9, fSum = 0, fN = 0, fMax = 0, lastPush = performance.now(), summary = '';
  if (soak) addEventListener('keydown', (e) => { if (e.shiftKey && e.key.toLowerCase() === 'e') { const b = new Blob([JSON.stringify({ summary: summarize(loadSoak()), samples: loadSoak() }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `aquascape-soak-${new Date().toISOString().slice(0, 16)}.json`; a.click(); } if (e.shiftKey && e.key.toLowerCase() === 'r') { localStorage.removeItem(SOAK_KEY); summary = 'remis à zéro'; } });
  setInterval(() => {
    const g = getGame(); const s = getSample();
    if (performance.now() - lastSize > 10_000) { lastSize = performance.now(); try { saveKB = Math.round(JSON.stringify(g).length / 1024); } catch { saveKB = -1; } }
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const t = (g.tanks.find((x) => x.id === g.active) ?? g.tanks[0]);
    if (soak) {
      fMin = Math.min(fMin, s.fps); fSum += s.fps; fN++; fMax = Math.max(fMax, s.frameMs);
      if (performance.now() - lastPush >= 60_000 && fN) {
        pushSoak({ t: Date.now(), fpsMin: fMin, fpsAvg: fSum / fN, frameMaxMs: fMax, heapMB: mem ? mem.usedJSHeapSize / 1048576 : null, saveKB, tier: s.tier, errors: errors.length });
        fMin = 1e9; fSum = 0; fN = 0; fMax = 0; lastPush = performance.now();
        const r = summarize(loadSoak()); if (r) summary = `${r.hours.toFixed(1)} h · FPS min ${r.fpsMin.toFixed(0)} p5 ${r.fpsP5.toFixed(0)} · tas ${r.heapSlopeMBPerH === null ? 'n/d' : r.heapSlopeMBPerH.toFixed(1) + ' Mo/h'} (${r.heapVerdict}) · paliers ${r.tierChanges}`;
      }
    }
    el.textContent = [
      `FPS ${s.fps.toFixed(0)}  (palier ${s.tier})   pixel ${s.px}`,
      `image ${s.frameMs.toFixed(1)} ms  rendu ${s.renderMs.toFixed(1)}  sim ${s.simMs.toFixed(1)}`,
      `poissons ${t?.fish.length ?? 0}   bulles ${s.parts.bubbles}  particules ${s.parts.motes}  rides ${s.parts.ripples}`,
      `sauvegarde ${saveKB} Ko   uptime ${fmtUp((performance.now() - t0) / 1000)}`,
      `mémoire ${mem ? (mem.usedJSHeapSize / 1048576).toFixed(0) + ' Mo' : 'n/d'}`,
      ...(soak ? [`endurance : ${summary || 'premier échantillon dans 1 min'}  [Maj+E exporter · Maj+R effacer]`] : []),
      `erreurs ${errors.length ? '\n  ' + errors.join('\n  ') : 0}`,
    ].join('\n');
  }, 500);
}
