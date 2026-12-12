import { ACCEL, type Game, type Tank, type WaterType } from '../core/types';
import { addEquipment, addHardscape, addPlant, buyFish, fillTank, installSubstrate, newGame, activeTank, simulate, waterChange, siphon, cleanGlass, removeDead, trimPlants, repairEquip, serviceEquip, refillAto, topUp, dose } from './game';
import { bacteriaCapacity, actor, AUTO_PREFIX } from './step';
import { gh as ghOf } from './chem';
import { derive } from './tank';
import { trueValue } from './game';
import { fishMass } from './fish';
import { foodById } from '../data/equipment';
import { speciesById } from '../data/species';

// biotope eau douce acide (sol nutritif) : le guppy (eau dure et alcaline) y meurt de stress et le cardinal est trop sensible aux dosages de l'autopilote : on garde des poissons d'eau tendre robustes
const FRESH_FISH: [string, number][] = [['neon', 16], ['cory', 8], ['rasbora', 8], ['ancistrus', 2]];
const SALT_FISH: [string, number][] = [['clown', 2], ['chromis', 8], ['gramma', 2], ['pseudo', 1], ['yellowtang', 1], ['bluetang', 1]];

/** Aquarium de démonstration mûr, prêt à vivre tout seul (mode fond d'écran). */
export function buildShowTank(water: WaterType): Game {
  const g = newGame(water, water === 'salt' ? 'Récif de l’atelier' : 'Jardin de l’atelier');
  g.xp = 99999; g.money = 1e7; g.tutorialDone = true; g.seen.push('welcome'); g.settings.sound = false;
  const t = activeTank(g); const n = (k: number, f: () => unknown) => { for (let i = 0; i < k; i++) f(); };
  if (water === 'fresh') {
    installSubstrate(g, t, 'aquasoil', 8, 0.6);
    addHardscape(g, t, 'dragon', 2); addHardscape(g, t, 'dragon', 1); addHardscape(g, t, 'mopani', 1);
    for (const e of ['canister4000', 'heater500', 'led_plant100', 'pump6000', 'feeder', 'co2']) addEquipment(g, t, e);
    for (const [p, k] of [['sword', 2], ['vallisneria', 4], ['ludwigia', 3], ['rotala', 3], ['cabomba', 2], ['anubias', 2], ['javafern', 2], ['crypto', 2], ['eleocharis', 2]] as [string, number][]) n(k, () => addPlant(g, t, p));
  } else {
    installSubstrate(g, t, 'aragonite', 5, 0.5);
    for (const [h, sz] of [['liverock', 2], ['liverock', 1], ['liverock', 1], ['dryrock', 0]] as [string, number][]) addHardscape(g, t, h, sz);
    for (const e of ['canister4000', 'heater500', 'led_marine100', 'wave12000', 'skimmer', 'ato', 'feeder']) addEquipment(g, t, e);
    n(2, () => addPlant(g, t, 'chaeto'));
    g.inv.salt = 200; g.stock.saltL = 0;
  }
  if (water === 'salt') { const L = derive(t).cap; g.inv.salt = 200; g.stock.saltL = L * 3; g.stock.saltSal = 35; g.stock.saltReady = 0; }
  t.bio.aiptasia = 0; t.bio.snails = 0; t.bio.flat = 0;   // bac de démonstration déterministe : pas de passager clandestin tiré au sort
  fillTank(g, t, { conditioner: true, temp: 25, roPct: 0 });
  const K = bacteriaCapacity(t); t.bio.aob = K * 0.9; t.bio.nob = K * 0.9; t.stats.cycled = true; t.lastWC = Date.now();
  for (const it of t.items) if (it.kind === 'plant') it.bio = 0.75;
  for (const [sp, k] of water === 'salt' ? SALT_FISH : FRESH_FISH) buyFish(g, t, sp, k, true);
  for (const f of t.fish) { f.len = f.lenMax * (0.75 + Math.random() * 0.2); f.ageH = 3000 + Math.random() * 3000; f.stress = 4; f.carrier = false; f.disease = null; }
  { // couvercle vitré : le bac de démonstration n'a pas à perdre de poisson par saut. Posé sans consommer le flux aléatoire (sinon tous les essais à graine fixe changeraient).
    const rnd = Math.random; Math.random = () => 0.31830988; try { addEquipment(g, t, 'lid_glass'); } finally { Math.random = rnd; }
  }
  for (const it of t.items) if (it.kind === 'equip' && it.eq && (it.def === 'feeder')) { it.eq.stock = 20; it.eq.food = 'flakes'; it.eq.times = [8, 12, 17, 21]; }
  simulate(g, 3600, Date.now() - 3600_000, false);
  g.money = 1e7;
  return g;
}

/** Entretien automatique : le bac reste beau et vivant sans intervention. */
export function autopilot(g: Game, free = true, nowMs = Date.now()) {
  const was = actor.auto; actor.auto = true; const inv0 = { ...g.inv };
  try { autopilot0(g, free, nowMs); } finally { actor.auto = was; }
  if (!free) { // dans la partie du joueur, les réserves complétées sans achat sont dites explicitement (une fois par heure au plus)
    const added = Object.keys(g.inv).filter((k) => (g.inv[k] ?? 0) > (inv0[k] ?? 0) + 1e-9);
    const last = [...g.log].reverse().find((e) => e.act === 'autoreserves');
    if (added.length && (!last || nowMs - last.t > 3_600_000)) g.log.push({ t: nowMs, lvl: 'info', msg: AUTO_PREFIX + 'les réserves (produits et aliments) sont complétées automatiquement, sans achat.', act: 'autoreserves', n: 1 });
  }
}
function autopilot0(g: Game, free: boolean, nowMs: number) {
  if (free) g.money = Math.max(g.money, 1e6); // bac de démonstration : budget illimité ; sinon l'entretien coûte de l'argent comme en jeu
  g.inv.conditioner = 999; g.inv.flakes = Math.max(g.inv.flakes ?? 0, 500); g.inv.micro = Math.max(g.inv.micro ?? 0, 300); g.inv.wafer = Math.max(g.inv.wafer ?? 0, 300); g.inv.frozen = Math.max(g.inv.frozen ?? 0, 300); g.inv.pellets = Math.max(g.inv.pellets ?? 0, 300); g.inv.nori = Math.max(g.inv.nori ?? 0, 100);
  for (const t of g.tanks) {
    if (!t.filled) continue;
    careTank(g, t, nowMs, free);
  }
}
function careTank(g: Game, t: Tank, nowMs: number, free: boolean) {
  const D = derive(t); const w = t.water;
  if (t.waterType === 'salt') { g.inv.salt = Math.max(g.inv.salt ?? 0, 100); if (g.stock.saltL < 300) { g.stock.saltL = 1500; g.stock.saltSal = 35; } g.stock.saltReady = 0; }
  for (const e of D.eq) {
    if (e.def.kind === 'feeder') {
      if ((e.st.stock ?? 0) < 8) e.st.stock = 20;
      // alimentation variée comme chez un aquariophile : flocons, micro-granulés, pastilles pour le fond, surgelé
      e.st.food = (t.waterType === 'salt' ? ['flakes', 'nori', 'frozen', 'nori'] : ['flakes', 'micro', 'wafer', 'frozen'])[Math.floor(nowMs / (6 * 3600_000)) % 4];
      e.st.times = [7, 10, 13, 16, 19, 22];   // 6 petits repas : un gros poisson à jeun entre deux repas ne couvre pas son métabolisme avec 4
      { // la ration suit la biomasse (~5 % du poids vif par jour, 4 repas) : une dose fixe affame les gros poissons de fond
        // seule la biomasse des poissons QUI MANGENT cet aliment compte : sinon le surplus pourrit (détritus -> ammoniac -> effondrement d'O₂)
        const fd = foodById(e.st.food ?? 'flakes');
        const bio = t.fish.reduce((m, f) => m + (f.state === 'dead' || !speciesById(f.sp).eats.includes(fd.kind as never) ? 0 : fishMass(f)), 0);
        e.st.dose = Math.max(1, Math.min(80, bio * 0.05 / (e.st.times?.length || 4) / (0.15 * (fd.mass < 5 ? 1 : 3))));
      }
    }
    if (e.def.kind === 'co2' && (e.st.stock ?? 0) < 20) e.st.stock = e.def.cap;
    if (e.def.kind === 'ato') refillAto(g, t);
    if (e.st.broken) repairEquip(g, t, e.item.uid);
    else if (e.st.wear > 0.6 || e.st.clog > 0.6) serviceEquip(g, t, e.item.uid);
  }
  if (w.L < D.cap * 0.95) topUp(g, t);
  // sol nutritif : il absorbe la dureté carbonatée en continu ; le pas d'entretien automatique étant grossier (≈ 15 jours biologiques à ×60), on rétablit d'un coup ≈ 4,5 dKH au lieu d'une dose fixe, sinon l'alcalinité (et le pH) oscillent fortement
  if (t.waterType === 'fresh' && w.alk < 3.5) { g.inv.khup = 999; dose(g, t, 'khup', Math.min(12, Math.max(3, Math.ceil((4.5 - w.alk) * w.L / 100)))); } // sol nourrissant : l'alcalinité est entretenue comme par un aquariophile
  // récif : un aquariophile garde l'alcalinité vers 8–12 dKH (fiches du pseudochromis) ; on la ramène à 10 par petites doses, ce qui place le pH vers 8,1
  if (t.waterType === 'salt' && w.alk < 9.5) { g.inv.khup = 999; dose(g, t, 'khup', Math.min(3, Math.max(1, Math.ceil((10 - w.alk) * w.L / 100)))); }
  if (t.waterType === 'fresh' && ghOf(w) < 5) { g.inv.ghup = 999; dose(g, t, 'ghup', Math.min(12, Math.max(2, Math.ceil((6 - ghOf(w)) * w.L / 100 * 1.2)))); }
  if (t.fish.some((f) => f.state === 'dead')) removeDead(g, t);
  const no3 = trueValue(t, 'no3');
  // un aquariophile change ~25 % de l'eau par semaine d'aquarium (168 h) : l'intervalle suit l'échelle de temps
  const sinceBio = (nowMs - t.lastWC) / 3600_000 * ACCEL.bio;
  if (sinceBio > 168 || no3 > (t.waterType === 'salt' ? 12 : 35) || w.tan > 0.15 || w.chlorine > 0.05) { waterChange(g, t, { pct: w.tan > 0.3 ? 40 : 25, conditioner: true, temp: w.temp, roPct: 0 }); t.lastWC = nowMs; }
  if (t.bio.detS > 6000) siphon(g, t);
  if (t.bio.algaeG > 0.45) cleanGlass(g, t);
  if (t.items.some((i) => i.kind === 'plant' && (i.bio ?? 0) > 0.92)) trimPlants(g, t);
  const alive = t.fish.filter((f) => f.state !== 'dead').length;
  // Repeuplement : uniquement dans le bac de démonstration (budget illimité). Dans la partie du joueur, aucun poisson n'apparaît jamais sans achat ni commande.
  if (free && alive < 5) for (const [sp, k] of t.waterType === 'salt' ? SALT_FISH.slice(0, 2) : FRESH_FISH.slice(0, 2)) buyFish(g, t, sp, k, true);
}

/** Rattrapage hors ligne d'un bac autonome : l'entretien automatique passe toutes les 6 h simulées,
 *  comme s'il avait tourné pendant l'absence (sinon l'évaporation concentre les sels sans fin). */
export function simulateWithCare(g: Game, seconds: number, fromMs: number, free: boolean): ReturnType<typeof simulate> {
  const total = ACCEL.bio > 10 ? Math.min(seconds, 7 * 86400) : seconds; let done = 0; let income = 0, power = 0, deaths = 0; const events: { lvl: string; msg: string }[] = [];
  while (done < total) {
    // pas de 10 min tant qu'il y a une dépouille (elle pourrit en ≈ 40 h de temps biologique : à ×60, moins d'une heure réelle) ; sinon 6 h
    const dt = Math.min(g.tanks.some((t) => t.fish.some((f) => f.state === 'dead')) ? 600 : 6 * 3600, total - done);
    const r = simulate(g, dt, fromMs + done * 1000, false);
    income += r.income; power += r.power; deaths += r.deaths; events.push(...r.events);
    done += dt; autopilot(g, free, fromMs + done * 1000);
  }
  return { seconds: total, income, power, events, deaths };
}
