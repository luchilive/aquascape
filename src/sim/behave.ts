import type { Fish, Game, Tank } from '../core/types';
import { clamp, rr } from '../core/util';
import { foodById } from '../data/equipment';
import { hardById } from '../data/materials';
import { speciesById } from '../data/species';
import { flowAt } from './flow';
import { fishMass, fullness, gutCap } from './fish';
import { ambientLit, logTo, type Env } from './step';
import { effective, itemCenter, itemHalfWidth, novelFor, widenOnce } from './persona';
import { derive, floorAt, waterHeight } from './tank';

export interface WorldEvent { type: 'eat' | 'splash' | 'bite' | 'burst'; x: number; y: number; z: number; t: number }
export const worldEvents: WorldEvent[] = [];
const emit = (type: WorldEvent['type'], x: number, y: number, z: number) => { if (worldEvents.length < 80) worldEvents.push({ type, x, y, z, t: performance.now() }); };

interface Cover { x: number; y: number; z: number; r: number; plant?: boolean }
const rand = Math.random;

function coverPoints(t: Tank): Cover[] {
  const out: Cover[] = [];
  for (const it of t.items) {
    if (it.kind === 'rock' || it.kind === 'wood') { const h = hardById(it.def); const s = h.sizes[it.size]; out.push({ x: it.x, y: it.y + s.h * 0.35, z: it.z, r: s.w / 2 }); }
    else if (it.kind === 'plant') out.push({ x: it.x, y: it.y + 6, z: it.z, r: 8, plant: true });
  }
  return out;
}

export function stepMovement(g: Game, t: Tank, dt: number, env: Env) {
  if (!t.filled || !t.fish.length) return;
  const D = derive(t); const wh = waterHeight(t);
  const lit = ambientLit(t, env.hour);
  const byId = new Map<number, Fish>(); for (const f of t.fish) byId.set(f.id, f);
  const alive = t.fish.filter((f) => f.state !== 'dead');
  const covers = coverPoints(t);
  const w = t.water;
  const lowO2 = w.o2 < 4.2;
  const zcm = D.innerD;
  const rocks = t.items.filter((i) => i.kind === 'rock' || i.kind === 'wood');

  for (const f of t.fish) {
    const sp = speciesById(f.sp);
    const fl = f.len;
    if (f.state === 'dead') {
      const target = (f.deadH ?? 0) < 12 ? wh - 1 : floorAt(t, f.z) + 1;
      f.y += clamp(target - f.y, -1, 1) * Math.min(1, dt * 0.6) * 4; f.vx *= 0.9; continue;
    }
    f.stateT -= dt;
    if (sp.sessile) { f.vx = f.vy = f.vz = 0; f.y = floorAt(t, f.z) + 0.2; f.state = 'rest'; continue; }   // fixé sur place (bénitier, anémone)
    const P = sp.persona ?? 0; if (P) widenOnce(f);
    const E = P ? effective(f, fullness(f, sp)) : { bold: f.traits.bold, app: f.traits.app, soc: f.traits.soc };   // traits fixes ; faim et stress ne changent que la réaction
    let dx = 0, dy = 0, dz = 0, spd = sp.speed * fl * 0.5 * f.traits.act;
    const hungry = fullness(f, sp) < 0.6 * E.app;
    // — états prioritaires
    if (f.state === 'hunt') {
      const tgt = byId.get(f.target);
      if (!tgt || tgt.state === 'dead') { f.state = 'cruise'; f.stateT = 2; }
      else {
        dx = tgt.x - f.x; dy = tgt.y - f.y; dz = (tgt.z - f.z) * zcm;
        const dist = Math.hypot(dx, dy, dz); spd = sp.speed * fl * 3.2;
        tgt.state = 'flee'; tgt.stateT = 1.2;
        if (dist < fl * 0.55 + 1 || f.stateT <= 0) {
          if (f.win && tgt.health > 0) {
            tgt.health = 0; tgt.state = 'dead'; tgt.cause = `dévoré (${sp.fr})`; tgt.deadH = 999; t.stats.deaths++;
            f.gut = Math.min(gutCap(f, sp) * 1.5, f.gut + fishMass(tgt) * 1000 * 0.22);
            logTo(g, 'bad', `${speciesById(tgt.sp).fr} dévoré par ${sp.fr} dans ${t.name}.`, t, env.now);
            emit('bite', tgt.x, tgt.y, tgt.z);
          } else { tgt.state = 'flee'; tgt.stateT = 1.5; }
          f.state = 'cruise'; f.stateT = rr(3, 6); f.win = undefined;
        }
      }
    } else if (f.state === 'defend') {
      const tgt = byId.get(f.target);
      if (!tgt || tgt.state === 'dead' || f.stateT <= 0) { f.state = 'cruise'; f.stateT = 2; }
      else { dx = tgt.x - f.x; dy = tgt.y - f.y; dz = (tgt.z - f.z) * zcm; spd = sp.speed * fl * 2.4; if (Math.hypot(dx, dy, dz) < fl) { tgt.state = 'flee'; tgt.stateT = 1.4; f.stateT = Math.min(f.stateT, 0.3); emit('burst', tgt.x, tgt.y, tgt.z); } }
    } else {
      // fuite d'un chasseur proche
      let fleeV: { x: number; y: number; z: number } | null = null;
      if (f.state === 'flee' && f.stateT > 0) {
        const hunter = alive.find((h) => h.state === 'hunt' && h.target === f.id) ?? alive.find((h) => h.state === 'defend' && h.target === f.id);
        if (hunter) fleeV = { x: f.x - hunter.x, y: f.y - hunter.y, z: (f.z - hunter.z) * zcm };
        else if (f.stateT > 0) fleeV = { x: rr(-1, 1), y: rr(-0.3, 0.6), z: rr(-1, 1) };
      } else {
        for (const p of alive) {
          if (p === f) continue; const ps = speciesById(p.sp);
          if (ps.predator && p.len * ps.mouth >= f.len) {
            const ddx = f.x - p.x, ddy = f.y - p.y, ddz = (f.z - p.z) * zcm; const dd = Math.hypot(ddx, ddy, ddz);
            if (dd < 24 + p.len) { fleeV = { x: ddx, y: ddy, z: ddz }; break; }
          }
        }
      }
      if (fleeV) { dx = fleeV.x; dy = fleeV.y; dz = fleeV.z; spd = sp.speed * fl * 2.6; if (f.state !== 'flee') { f.state = 'flee'; f.stateT = 1.0; } }
      else {
        if (f.state === 'flee' && f.stateT <= 0) { f.state = 'cruise'; f.stateT = rr(2, 5); }
        // repos / éveil
        const awake = sp.noct > 0.5 ? 1 - lit * 0.9 : lit * 0.9 + 0.1;
        const resting = awake < 0.25 + 0.15 * (1 - f.traits.act) && !hungry;
        if (resting) {
          f.state = 'rest'; spd = sp.speed * fl * 0.08;
          let best: Cover | null = null, bd = 1e9;
          for (const c of covers) { const d = Math.abs(c.x - f.x) + Math.abs(c.y - f.y); if (d < bd) { bd = d; best = c; } }
          if (sp.noct > 0.5 || sp.zone[0] > 0.8) { if (best) { dx = best.x - f.x; dy = best.y - f.y; dz = (best.z - f.z) * zcm; } else { dy = floorAt(t, f.z) + fl * 0.4 - f.y; } }
          else { dy = (floorAt(t, f.z) + wh * 0.25) - f.y; dx = Math.sin(env.now / 4000 + f.id) * 3; }
        } else {
          if (f.state === 'rest') { f.state = 'cruise'; f.stateT = rr(1, 3); }
          // faim : chercher de la nourriture
          let food = null as null | (typeof t.food)[0];
          if (hungry && t.food.length) {
            let bd = (90 + 40 * f.traits.bold) * (P ? Math.min(2.4, Math.max(0.5, 1 + 1.6 * P * (E.app - 1))) * (0.6 + 0.4 * Math.min(1.3, E.bold)) : 1);   // le gourmand repère la nourriture de loin, le timide moins
            const gape = fl * 10 * 0.16;
            for (const p of t.food) {
              const fd = foodById(p.kind);
              if (!sp.eats.includes(fd.kind as never)) continue;
              if (fd.size > gape && !(fd.size > 12 && fl >= 4)) continue;
              if (sp.zone[0] > 0.8 && !p.landed && p.y > floorAt(t, p.z) + 22) continue;
              const d = Math.hypot(p.x - f.x, p.y - f.y, (p.z - f.z) * zcm * 0.6);
              if (d < bd) { bd = d; food = p; }
            }
          }
          if (food) {
            f.state = 'forage'; dx = food.x - f.x; dy = food.y - f.y; dz = (food.z - f.z) * zcm * 0.6; spd = sp.speed * fl * 1.7 * (P ? Math.min(2.2, Math.max(0.6, 1 + 1.4 * P * (E.app - 1))) : f.traits.app);
            const dist = Math.hypot(dx, dy, dz * 1);
            if (dist < fl * 0.9 + 1.2) {
              const fd = foodById(food.kind);
              const free = gutCap(f, sp) * 1.3 - f.gut;
              if (free > 0.05) {
                const take = Math.min(food.mass, free, Math.max(fd.mass * 0.3, 40));
                f.gut += take * fd.nut; food.mass -= take; emit('eat', food.x, food.y, food.z);
                if (food.mass < 0.05) t.food.splice(t.food.indexOf(food), 1);
              } else { f.stateT = 0; f.state = 'cruise'; }
            }
          } else if (f.state === 'forage') { f.state = 'cruise'; f.stateT = 0; }
          if (!food) {
            f.state = f.state === 'forage' ? 'cruise' : f.state;
            // décision de croisière / banc
            let cx = 0, cy = 0, cz = 0, ax = 0, n = 0, sx = 0, sy = 0, sz = 0;
            if (sp.school > 1) {
              for (const o of alive) if (o !== f && o.sp === f.sp) {
                const ddx = o.x - f.x, ddy = o.y - f.y, ddz = (o.z - f.z) * zcm; const dd = Math.hypot(ddx, ddy, ddz);
                if (dd < 55) { cx += o.x; cy += o.y; cz += o.z * zcm; ax += o.vx; n++; if (dd < fl * 1.3) { sx -= ddx / (dd + 0.1); sy -= ddy / (dd + 0.1); sz -= ddz / (dd + 0.1); } }
              }
            }
            const nov = P ? novelFor(t, E, env.now) : null;
            if (f.stateT <= 0 || (nov && f.cur !== nov.uid)) {
              f.stateT = rr(3, 9);
              const zone = clamp(sp.zone[0] + rr(-sp.zone[1], sp.zone[1]), 0.02, 0.98);
              const hh = Math.max(10, wh - floorAt(t, f.z));
              f.home.y = floorAt(t, f.z) + hh * (1 - zone) * 0.95 + fl * 0.3;
              if (sp.terr > 0 && covers.length) {
                const c = covers[Math.floor((f.id * 7919) % covers.length)]; f.home.x = c.x + rr(-sp.terr * 0.4, sp.terr * 0.4); f.home.z = clamp(c.z + rr(-0.2, 0.2), 0, 1);
              } else { f.home.x = clamp(f.x + rr(-35, 35), 8, D.innerL - 8); f.home.z = clamp(f.z + rr(-0.25, 0.25), 0, 1); }
              if (rand() < 0.18 && sp.terr === 0) f.home.x = rr(10, D.innerL - 10);
              if (P) {
                // timide : reste près des plantes (ou à défaut d'un abri) ; audacieux : élargit sa ronde ; curieux : va voir le décor récent avant les autres
                const shy = Math.min(0.85, Math.max(0, (1 - E.bold) * 2.2)) * P;
                const shelters = covers.some((c) => c.plant) ? covers.filter((c) => c.plant) : covers;
                if (nov) { const c = itemCenter(nov); f.cur = nov.uid; f.stateT = rr(2, 4); const side = (f.id % 2 ? 1 : -1) * (itemHalfWidth(nov) + fl + 4 + rr(0, 6)); f.home.x = clamp(c.x + side, 8, D.innerL - 8); f.home.z = clamp(nov.z + rr(-0.1, 0.1), 0, 1); f.home.y = clamp(c.y + rr(-4, 6), floorAt(t, f.home.z) + 3, wh - 3); }
                else if (shy > 0 && shelters.length && rand() < shy) {
                  let c = shelters[0], bd2 = 1e9; for (const o of shelters) { const d = Math.abs(o.x - f.x) + Math.abs(o.y - f.y); if (d < bd2) { bd2 = d; c = o; } }
                  f.home.x = clamp(c.x + rr(-9, 9), 8, D.innerL - 8); f.home.z = clamp(c.z + rr(-0.12, 0.12), 0, 1); f.home.y = clamp(c.y + rr(0, 14), floorAt(t, f.home.z) + 3, wh - 4);
                } else if (E.bold > 1.15 && rand() < 0.4 * P) f.home.x = rr(10, D.innerL - 10);
              }
              if (sp.partner) {   // association : on reste près du partenaire (anémone, crevette pistolet) le plus proche
                let pt: Fish | null = null, bp = 1e9; for (const o of alive) if (o.sp === sp.partner.id) { const d = Math.abs(o.x - f.x) + Math.abs((o.z - f.z) * zcm); if (d < bp) { bp = d; pt = o; } }
                if (pt) { f.home.x = clamp(pt.x + rr(-sp.partner.near, sp.partner.near), 8, D.innerL - 8); f.home.z = clamp(pt.z + rr(-0.04, 0.04), 0, 1); f.home.y = pt.y + sp.partner.dy + rr(0, 3);
                  if (Math.abs(pt.x - f.x) > 30) { const lo = Math.min(f.x, pt.x), hi = Math.max(f.x, pt.x); let top = 0; for (const r of rocks) { if (r.x < lo - 30 || r.x > hi + 30) continue; const sz = hardById(r.def).sizes[r.size]; top = Math.max(top, r.y + sz.h); } if (top > 0) f.home.y = Math.min(Math.max(f.home.y, top + fl + 5), wh - 3); }   // loin du partenaire : on passe au-dessus des roches qui barrent la route
                }
              }
              if (lowO2) f.home.y = wh - 3;
            }
            dx = f.home.x - f.x; dy = f.home.y - f.y; dz = (f.home.z - f.z) * zcm;
            const dl = Math.hypot(dx, dy, dz) + 0.01; dx /= dl; dy /= dl; dz /= dl;
            dx += Math.sin(env.now / 1700 + f.id * 1.7) * 0.35; dy += Math.cos(env.now / 2300 + f.id) * 0.2;
            if (n > 0) {
              const k = 0.9 * (P ? Math.pow(E.soc, 1 + P) * (nov && f.cur === nov.uid ? 0.2 : 1) : f.traits.soc);   // le curieux s'écarte du banc le temps d'aller voir
              dx += ((cx / n - f.x) * 0.02 + ax / n * 0.05) * k + sx * 0.9; dy += (cy / n - f.y) * 0.02 * k + sy * 0.9; dz += (cz / n - f.z * zcm) * 0.02 * k + sz * 0.9;
              spd *= 1 + 0.2 * (n > 2 ? 1 : 0);
            }
            if (f.stress > 55) spd *= 1.25;
            if (f.disease && f.disease.sev > 0.5) spd *= 0.5;
            if (f.reserve < 0.15) spd *= 0.55;
            const dist2 = Math.hypot(f.home.x - f.x, f.home.y - f.y);
            if (dist2 < 3 && n === 0) spd *= 0.4;
          }
        }
      }
    }
    // — vecteur désiré
    const dl = Math.hypot(dx, dy, dz) || 1;
    let ux = dx / dl, uy = dy / dl, uz = dz / dl;
    // murs et surface
    const m = 14;
    if (f.x < m) ux += (m - f.x) / m * 1.5; if (f.x > D.innerL - m) ux -= (f.x - (D.innerL - m)) / m * 1.5;
    const fz = floorAt(t, f.z);
    if (f.y < fz + fl * 0.35 + 4 && sp.zone[0] < 0.9) uy += 0.8;
    if (f.y > wh - 4 && !(lowO2) ) uy -= 0.8;
    if (f.z < 0.06) uz += 0.8; if (f.z > 0.94) uz -= 0.8;
    // rochers
    for (const r of rocks) {
      const h = hardById(r.def); const s = h.sizes[r.size];
      if (Math.abs(r.z - f.z) > 0.35) continue;
      const ex = (f.x - r.x) / (s.w * 0.55 + fl), ey = (f.y - (r.y + s.h * 0.45)) / (s.h * 0.55 + fl);
      const q = ex * ex + ey * ey;
      if (q < 1) { const gx = ex / (Math.sqrt(q) + 0.05), gy = ey / (Math.sqrt(q) + 0.05); ux += gx * 1.2; uy += gy * 1.2; }
    }
    const L = Math.hypot(ux, uy, uz) || 1;
    const sc = spd / L;
    const fw = flowAt(D.flow, D.innerL, D.innerH, f.x, f.y);
    const drift = clamp(1 - sp.flow, 0.15, 1) * 0.35;
    const tvx = ux * sc + fw.vx * drift, tvy = uy * sc + fw.vy * drift, tvz = uz * sc / zcm;
    const k = Math.min(1, dt * (f.state === 'flee' || f.state === 'hunt' ? 6 : 2.2));
    f.vx += (tvx - f.vx) * k; f.vy += (tvy - f.vy) * k; f.vz += (tvz - f.vz) * k;
    f.x = clamp(f.x + f.vx * dt, 2, D.innerL - 2);
    f.y = clamp(f.y + f.vy * dt, floorAt(t, f.z) + fl * 0.2, Math.max(wh - 1.5, floorAt(t, f.z) + 3));
    f.z = clamp(f.z + f.vz * dt, 0.02, 0.98);
  }
  // nourriture
  for (let i = t.food.length - 1; i >= 0; i--) {
    const p = t.food[i]; if (p.landed) continue;
    const fd = foodById(p.kind);
    const fw = flowAt(D.flow, D.innerL, D.innerH, p.x, p.y);
    p.x = clamp(p.x + fw.vx * dt * 0.7 + Math.sin(env.now / 900 + p.id) * 0.4 * dt, 1, D.innerL - 1);
    if (p.age < fd.float && p.y > wh - 2) { p.y = wh - 0.4; }
    else p.y += Math.min(p.vy, -fd.sink * 0.9) * dt + fw.vy * dt * 0.5;
    const fz = floorAt(t, p.z) + 0.4;
    if (p.y <= fz) { p.y = fz; p.landed = true; p.vy = 0; }
  }
}
