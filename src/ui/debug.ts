import type { Game } from '../core/types';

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
  setInterval(() => {
    const g = getGame(); const s = getSample();
    if (performance.now() - lastSize > 10_000) { lastSize = performance.now(); try { saveKB = Math.round(JSON.stringify(g).length / 1024); } catch { saveKB = -1; } }
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const t = (g.tanks.find((x) => x.id === g.active) ?? g.tanks[0]);
    el.textContent = [
      `FPS ${s.fps.toFixed(0)}  (palier ${s.tier})   pixel ${s.px}`,
      `image ${s.frameMs.toFixed(1)} ms  rendu ${s.renderMs.toFixed(1)}  sim ${s.simMs.toFixed(1)}`,
      `poissons ${t?.fish.length ?? 0}   bulles ${s.parts.bubbles}  particules ${s.parts.motes}  rides ${s.parts.ripples}`,
      `sauvegarde ${saveKB} Ko   uptime ${fmtUp((performance.now() - t0) / 1000)}`,
      `mémoire ${mem ? (mem.usedJSHeapSize / 1048576).toFixed(0) + ' Mo' : 'n/d'}`,
      `erreurs ${errors.length ? '\n  ' + errors.join('\n  ') : 0}`,
    ].join('\n');
  }, 500);
}
