// Aide au réglage du brassage : cherche, parmi les pompes et sorties de filtre DÉJÀ installées, la position, l'orientation et la puissance qui donnent le plus de vert
// sur la carte de brassage. Rien n'est acheté ni inventé : on rejoue le champ de courant du moteur (flow.ts) sur une grille de positions. Les pas de recherche sont des paramètres de conception.
import type { Tank } from '../core/types';
import { derive, floorAt, markDirty, waterHeight } from './tank';
import { computeFlow, FX, FY } from './flow';
import { scoreBrassage, couvertureBrassage } from './carte';
import { moveItem } from './game';

export interface Placement { avant: number; apres: number; deplace: number; annuler: () => void }
interface Etat { uid: string; x: number; y: number; z: number; rot: number; power: number | undefined }

/** Note 0..1 d'une disposition : moyenne des scores de la carte + part de vert (même échelle que la carte du bac). */
function note(t: Tank, D: ReturnType<typeof derive>, wh: number): number {
  const F = computeFlow(t, D); let n = 0, tot = 0, vert = 0;
  for (let j = 0; j < FY; j++) { if ((j + 0.5) / FY * D.innerH > wh) continue; for (let i = 0; i < FX; i++) { const s = scoreBrassage(F.sp[j * FX + i]); n++; tot += s; if (s >= 0.5) vert++; } }
  return n ? tot / n + 0.5 * vert / n : 0;
}

export function optimiserBrassage(t: Tank): Placement | null {
  const D = derive(t); const wh = !t.filled || t.water.L < 5 ? D.innerH : waterHeight(t);
  const mobiles = D.eq.filter((e) => e.st.on && e.st.broken !== 'dead' && (e.def.kind === 'pump' || e.def.kind === 'filter'));
  if (!mobiles.length) return null;
  const avant = couvertureBrassage(t, D).vert;
  const init: Etat[] = mobiles.map((e) => ({ uid: e.item.uid, x: e.item.x, y: e.item.y, z: e.item.z, rot: e.item.rot, power: e.st.power }));
  const xs = Array.from({ length: 13 }, (_, i) => i / 12 * D.innerL);
  for (let tour = 0; tour < 2; tour++) for (const m of mobiles) {
    const it = m.item, wall = m.def.place === 'wall'; const y0 = floorAt(t, 0) + 4, y1 = D.innerH - 4;
    const ys = wall ? Array.from({ length: 7 }, (_, i) => y0 + i / 6 * (y1 - y0)) : [it.y];
    const ps = m.def.kind === 'pump' ? [0.5, 0.7, 0.85, 1] : [m.st.power ?? 1];
    let best = { x: it.x, y: it.y, rot: it.rot, p: m.st.power ?? 1, v: note(t, D, wh) };
    for (const x of xs) for (const y of ys) for (let r = 0; r < 360; r += 15) for (const p of ps) {
      it.x = x; it.y = y; it.rot = r; if (m.def.kind === 'pump') m.st.power = p; const v = note(t, D, wh);
      if (v > best.v + 1e-6) best = { x, y, rot: r, p, v };
    }
    it.x = best.x; it.y = best.y; it.rot = best.rot; if (m.def.kind === 'pump') m.st.power = best.p;
  }
  const fin: Etat[] = mobiles.map((e) => ({ uid: e.item.uid, x: e.item.x, y: e.item.y, z: e.item.z, rot: e.item.rot, power: e.st.power }));
  const pose = (L: Etat[]) => { for (const e of L) { const it = t.items.find((i) => i.uid === e.uid); if (!it?.eq) continue; moveItem(t, e.uid, e.x, e.y, e.z); it.rot = e.rot; if (e.power !== undefined) it.eq.power = e.power; } markDirty(t); };
  pose(init); pose(fin);   // repart de l'état d'origine pour passer par les mêmes garde-fous que le déplacement manuel
  const deplace = fin.filter((f, i) => Math.abs(f.x - init[i].x) > 0.5 || Math.abs(f.y - init[i].y) > 0.5 || f.rot !== init[i].rot || f.power !== init[i].power).length;
  return { avant, apres: couvertureBrassage(t).vert, deplace, annuler: () => pose(init) };
}
