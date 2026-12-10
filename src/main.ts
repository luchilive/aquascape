import './style.css';
import { audio } from './audio/ambience';
import type { Tank } from './core/types';
import { eur, fmt } from './core/util';
import { FOODS } from './data/equipment';
import { speciesById } from './data/species';
import { TankView, type Mode } from './render/view';
import { fishMass, fullness } from './sim/fish';
import { stepMovement } from './sim/behave';
import { activeTank, buyStock, checkProgress, envAt, feedParticles, level, LEVELS, load, newGame, removeDead, rotateItem, removeItem, save, sellFish, simulate, tickCleanDays, moveItem, useSaveKey, eraseSave, type Report } from './sim/game';
import { autopilot, buildShowTank, simulateWithCare } from './sim/preset';
import { derive } from './sim/tank';
import { ambientLit } from './sim/step';
import { openCare, openEquip } from './ui/care';
import { app, say } from './ui/ctx';
import { h, icon, openSheet, closeSheet, sheetOpen, toast } from './ui/dom';
import { guideSteps, openGuide, openMore } from './ui/more';
import { openShop } from './ui/shop';
import { openTanks } from './ui/tanks';
import { openWater } from './ui/water';
import { eqById } from './data/equipment';
import { preloadAtlases } from './render/atlas';
import { Governor, profileOf } from './core/perf';
import { setTimeScale } from './core/types';
import { createDebug } from './ui/debug';
import { onConflict } from './core/store';

let conflictShown = false;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const hud = $('hud');
const view = new TankView(canvas);
app.view = view;
app.tank = () => activeTank(app.g);
app.persist = () => { if (app.g) save(app.g); };
onConflict(() => { if (!conflictShown) { conflictShown = true; toast('Cet aquarium a été modifié dans une autre fenêtre : rechargez cette page pour ne pas écraser la version la plus récente.', 'warn'); setTimeout(() => { conflictShown = false; }, 60_000); } });

// ───────────────────────── Splash
function splashFx() {
  const cv = $<HTMLCanvasElement>('splash-fx'); const c = cv.getContext('2d')!; let W = 0, H = 0;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
  const bub = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 5, v: 0.02 + Math.random() * 0.06, ph: Math.random() * 6 }));
  const motes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random(), ph: Math.random() * 6 }));
  const t0 = performance.now(); let alive = true;
  const frame = (now: number) => {
    if (!alive) return; const t = (now - t0) / 1000; c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.17) + Math.sin(t * 0.3 + i) * 60; const g = c.createLinearGradient(x, 0, x + 120, H); g.addColorStop(0, 'rgba(150,240,255,0.16)'); g.addColorStop(1, 'rgba(150,240,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 20, 0); c.lineTo(x + 40, 0); c.lineTo(x + 260 + Math.sin(t * 0.4 + i) * 40, H); c.lineTo(x + 90, H); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    for (const m of motes) { const x = (m.x * W + Math.sin(t * 0.2 + m.ph) * 20) % W, y = (m.y * H - t * 6 * (0.3 + m.s) + H * 4) % H; c.fillStyle = `rgba(200,255,255,${0.12 + 0.18 * m.s})`; c.fillRect(x, y, 1.5 + m.s, 1.5 + m.s); }
    for (const b of bub) { b.y -= b.v * 0.016; if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); } const x = b.x * W + Math.sin(t * 1.2 + b.ph) * 8, y = b.y * H; c.strokeStyle = 'rgba(190,245,255,0.55)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, b.r, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(x - b.r * 0.3, y - b.r * 0.3, b.r * 0.3, 0, 7); c.fill(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return () => { alive = false; removeEventListener('resize', fit); };
}
const stopSplash = splashFx();

// ───────────────────────── Démarrage
const qp = new URLSearchParams(location.search);
const assetQA = import.meta.env.DEV && qp.has('assets');
const WALL = qp.has('wallpaper');
if (WALL && !assetQA) useSaveKey('aquascape.wall.v1');
let wallOn = WALL;
// Secours : ouvrir la page avec ?effacer efface la partie à 100 % puis recharge la page sans ce paramètre (premier choix eau douce / eau de mer).
if (qp.has('effacer')) { eraseSave(); const u = new URL(location.href); u.searchParams.delete('effacer'); location.replace(u.toString()); }
let saved = assetQA || qp.has('effacer') ? null : load();
const go = $<HTMLButtonElement>('splash-go'); const hint = $('splash-hint');
const assetsReady = preloadAtlases();
Promise.all([assetsReady, new Promise(resolve => setTimeout(resolve, 2200))]).then(async () => {
  if (assetQA) {
    stopSplash();
    const { showAssetGallery } = await import('./render/asset-gallery');
    showAssetGallery();
    return;
  }
  go.disabled = false; hint.textContent = saved ? 'Votre aquarium vous attend' : 'Touchez pour commencer';
  if (WALL) go.click();
});
go.addEventListener('click', () => {
  if (saved?.settings.sound) audio.start(); $('splash').classList.add('out'); setTimeout(() => { stopSplash(); $('splash').remove(); }, 1200);
  if (saved) begin(saved); else if (WALL) begin(buildShowTank(qp.get('wallpaper') === 'salt' ? 'salt' : 'fresh')); else wizard();
});

function wizard() {
  let water: 'fresh' | 'salt' | null = null; let name = '';
  const root = h('div', { class: 'wiz' });
  const s1 = () => {
    root.replaceChildren(h('h1', null, 'Votre aquarium de 1 000 L'), h('p', null, 'Un bac vide, un budget, du temps : tout reste à construire. Quel monde voulez-vous créer ?'),
      h('div', { class: 'opts' },
        h('button', { class: 'opt', onClick: () => { water = 'fresh'; s2(); } }, h('h3', null, '🌿 Eau douce'), h('span', null, 'Plantes, tétras, cichlidés, poissons-chats. Plus indulgent pour débuter.')),
        h('button', { class: 'opt', onClick: () => { water = 'salt'; s2(); } }, h('h3', null, '🪸 Eau de mer'), h('span', null, 'Roche vivante, poissons-clowns, chirurgiens. Exigeant : salinité, calcium, patience.'))));
  };
  const s2 = () => {
    const inp = h('input', { type: 'text', placeholder: water === 'salt' ? 'Mon récif' : 'Mon jardin aquatique', maxlength: 28, style: { maxWidth: '360px', textAlign: 'center' } });
    root.replaceChildren(h('h1', null, 'Donnez-lui un nom'), inp, h('p', null, 'Vous commencez avec 3 500 € et de quoi nourrir vos premiers poissons. Le jeu vous conseille mais ne vous interdit jamais rien.'),
      h('button', { class: 'go', style: { opacity: 1 }, onClick: () => { name = inp.value.trim(); root.classList.add('out'); root.remove(); begin(newGame(water!, name)); } }, 'Commencer'),
      h('button', { class: 'btn sec sm', onClick: s1 }, '← Retour'));
    setTimeout(() => inp.focus(), 100);
  };
  document.body.append(root); s1();
}

// ───────────────────────── HUD
let dockBtns: Record<string, HTMLButtonElement> = {};
let topMoney!: HTMLElement, topTemp!: HTMLElement, topDot!: HTMLElement, topTank!: HTMLElement, lvlEl!: HTMLElement, lvlRing!: SVGCircleElement;
let ctxEl: HTMLElement | null = null, guideEl: HTMLElement | null = null, cardEl: HTMLElement | null = null, cardFish = -1;
let foodSel = 'flakes';

function buildHud() {
  hud.replaceChildren();
  topTank = h('button', { class: 'pill tank', onClick: openTanks }, '');
  topDot = h('span', { class: 'dot' }); topTemp = h('span', null, '—');
  const tempPill = h('button', { class: 'pill', onClick: openWater }, topDot, topTemp);
  topMoney = h('span', null, ''); const moneyPill = h('button', { class: 'pill', onClick: () => openShop() }, topMoney);
  lvlEl = h('span', null, '1');
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('viewBox', '0 0 38 38');
  ring.innerHTML = '<circle cx="19" cy="19" r="16.5" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/><circle id="ring" cx="19" cy="19" r="16.5" fill="none" stroke="#38d6d0" stroke-width="3" stroke-linecap="round" stroke-dasharray="103.7" stroke-dashoffset="103.7" transform="rotate(-90 19 19)"/>';
  lvlRing = ring.querySelector('#ring') as SVGCircleElement;
  const lvl = h('button', { class: 'lvl', onClick: openMore }, ring, lvlEl);
  hud.append(h('div', { class: 'topbar' }, topTank, h('span', { class: 'spacer' }), tempPill, moneyPill, lvl));
  const mk = (id: string, label: string, ic: string, fn: () => void) => { const b = h('button', { onClick: fn }, icon(ic), label); dockBtns[id] = b; return b; };
  dockBtns = {};
  hud.append(h('div', { class: 'dock' }, mk('feed', 'Nourrir', 'feed', () => app.setMode(view.mode === 'feed' ? 'view' : 'feed')), mk('edit', 'Aménager', 'build', () => app.setMode(view.mode === 'edit' ? 'view' : 'edit')),
    mk('care', 'Entretien', 'care', openCare), mk('water', 'Eau', 'water', openWater), mk('shop', 'Boutique', 'shop', () => openShop()), mk('more', 'Plus', 'more', openMore)));
  hud.append(h('button', { class: 'exit btn sec sm', onClick: exitContemplation }, 'Quitter'));
  hud.append(h('button', { class: 'modebtn', title: wallOn ? 'Revenir au jeu (G)' : 'Passer en mode fond d’écran', 'aria-label': 'Changer de mode', onClick: () => (wallOn ? exitWall() : enterWall()) }, h('img', { src: '/icons/logo-icon.webp', alt: '' })));
}
function exitContemplation() { document.body.classList.remove('contemplate'); view.contemplation = false; view.reset(app.tank()); }

app.setMode = (m: Mode) => {
  view.mode = m; view.feeding = false; if (m !== 'edit') { view.selected = null; }
  if (m === 'feed' && (app.g.inv[foodSel] ?? 0) <= 0) { const f = FOODS.find((x) => (app.g.inv[x.id] ?? 0) > 0); if (f) foodSel = f.id; }
  view.tech = m === 'edit' ? true : view.tech && m !== 'view' ? true : view.tech;
  if (m === 'view' && view.tech && techFromEdit) { view.tech = false; techFromEdit = false; }
  if (m === 'edit') techFromEdit = !view.tech || techFromEdit;
  app.refresh(); renderCtx();
};
let techFromEdit = false;

function renderCtx() {
  ctxEl?.remove(); ctxEl = null;
  const t = app.tank(); const g = app.g;
  if (view.mode === 'feed') {
    const chips = h('div', { class: 'chips' }, ...FOODS.map((f) => h('button', { class: 'chip' + (foodSel === f.id ? ' on' : ''), onClick: () => { foodSel = f.id; renderCtx(); } }, f.fr, h('small', null, `${fmt(g.inv[f.id] ?? 0, 0)} g`))));
    const empty = (g.inv[foodSel] ?? 0) <= 0;
    ctxEl = h('div', { class: 'ctx' }, chips, h('div', { class: 'row' }, h('div', { class: 'hint grow' }, !t.filled ? 'Remplissez d’abord l’aquarium.' : empty ? 'Stock épuisé.' : 'Touchez ou maintenez pour répandre la nourriture. Peu à la fois !'),
      empty ? h('button', { class: 'btn sm', onClick: () => { say(buyStock(g, foodSel)); renderCtx(); } }, `Acheter ${eur(FOODS.find((f) => f.id === foodSel)!.price)}`) : '', h('button', { class: 'btn sm sec', onClick: () => app.setMode('view') }, 'Terminé')));
  } else if (view.mode === 'edit') {
    const uid = view.selected; const it = uid ? t.items.find((i) => i.uid === uid) : null;
    let title = 'Touchez un élément pour le sélectionner, glissez pour le déplacer.', btns: (HTMLElement | string)[] = [];
    if (it) {
      const name = it.kind === 'equip' ? eqById(it.def).fr : it.kind === 'plant' ? it.def : it.def; title = labelOf(it.kind, it.def, name);
      btns = [h('button', { class: 'btn sm sec', onClick: () => { rotateItem(t, it.uid, it.kind === 'equip' ? 45 : 0); app.persist(); } }, it.kind === 'equip' ? '↻ Orienter' : '⇋ Retourner'),
        it.kind === 'equip' ? h('button', { class: 'btn sm sec', onClick: () => openEquip(it.uid) }, 'Réglages') : '',
        h('button', { class: 'btn sm bad', onClick: () => { say(removeItem(g, t, it.uid)); view.selected = null; renderCtx(); } }, 'Retirer')];
    }
    ctxEl = h('div', { class: 'ctx' }, h('div', { class: 'hint' }, title), h('div', { class: 'row wrap' }, ...btns, h('span', { class: 'grow' }), h('button', { class: 'chip' + (view.tech ? ' on' : ''), onClick: () => { view.tech = !view.tech; techFromEdit = false; renderCtx(); } }, 'Courants'), h('button', { class: 'btn sm', onClick: () => app.setMode('view') }, 'Terminé')));
  }
  if (ctxEl) hud.append(ctxEl);
  view.bottomInset = ctxEl ? 170 : 110;
}
function labelOf(kind: string, def: string, name: string) {
  if (kind === 'equip') return `${name} — glissez pour déplacer`;
  return `${def} — glissez pour déplacer (profondeur ↕ = avant/arrière)`;
}

app.refresh = () => {
  const g = app.g; if (!g || !topMoney) return; const t = app.tank();
  topTank.textContent = t.name + (g.tanks.length > 1 ? ' ▾' : ''); topMoney.textContent = eur(g.money);
  const lv = level(g); lvlEl.textContent = String(lv);
  const lo = LEVELS[lv - 1], hi = LEVELS[lv] ?? LEVELS[LEVELS.length - 1] + 1000; lvlRing.style.strokeDashoffset = String(103.7 * (1 - Math.min(1, (g.xp - lo) / (hi - lo))));
  topTemp.textContent = t.filled ? `${fmt(t.water.temp, 1)} °C` : 'à sec';
  topDot.className = 'dot ' + alertLevel(t);
  dockBtns.feed?.classList.toggle('on', view.mode === 'feed'); dockBtns.edit?.classList.toggle('on', view.mode === 'edit');
  const D = derive(t); const issues = t.fish.filter((f) => f.state === 'dead').length + D.eq.filter((e) => e.st.broken).length + (t.bio.algaeG > 0.6 ? 1 : 0);
  let badge = dockBtns.care?.querySelector('.badge') as HTMLElement | null;
  if (issues > 0) { if (!badge) { badge = h('span', { class: 'badge' }); dockBtns.care?.append(badge); } badge.textContent = String(issues); } else badge?.remove();
};
function alertLevel(t: Tank): 'ok' | 'warn' | 'bad' {
  if (!t.filled) return 'warn'; const w = t.water; const D = derive(t);
  if (w.tan > 0.4 || w.no2 > 0.25 || w.o2 < 4 || w.chlorine > 0.1 || D.eq.some((e) => e.st.broken)) return 'bad';
  if (w.tan > 0.08 || w.no2 > 0.06 || w.o2 < 5.5 || Math.abs(w.temp - 25) > 4 || t.fish.some((f) => f.state !== 'dead' && f.health < 60)) return 'warn';
  return 'ok';
}

// ───────────────────────── Guide
function updateGuide() {
  const g = app.g; guideEl?.remove(); guideEl = null; if (g.tutorialDone || document.body.classList.contains('contemplate')) return;
  const steps = guideSteps(); const next = steps.find((s) => !s.done);
  if (!next) { g.tutorialDone = true; return; }
  if (view.mode !== 'view' || sheetOpen()) return;
  guideEl = h('button', { class: 'guide', style: { textAlign: 'left' }, onClick: openGuide }, h('b', null, `Étape ${steps.indexOf(next) + 1}/${steps.length}`), next.label);
  hud.append(guideEl);
}

// ───────────────────────── Fiche poisson
app.openFish = (id: number) => {
  const t = app.tank(); const f = t.fish.find((x) => x.id === id); cardEl?.remove(); cardEl = null; cardFish = -1; if (!f) return;
  cardFish = id; const sp = speciesById(f.sp);
  cardEl = h('div', { class: 'fishcard' }); hud.append(cardEl); drawCard();
  function drawCard() {
    const ff = app.tank().fish.find((x) => x.id === id); if (!ff || !cardEl) { cardEl?.remove(); cardEl = null; return; }
    const dead = ff.state === 'dead'; const hunger = Math.round((1 - Math.min(1, fullness(ff, sp))) * 100);
    const bar = (lab: string, v: number, inv = false) => h('div', { class: 'stat' }, h('span', null, lab), h('div', { class: 'bar' + ((inv ? v > 70 : v < 35) ? ' bad' : (inv ? v > 45 : v < 60) ? ' warn' : '') }, h('i', { style: { width: Math.max(2, Math.min(100, v)) + '%' } })), h('span', { class: 'mono' }, Math.round(v) + ''));
    const age = ff.ageH / 24;
    cardEl.textContent = ''; cardEl.append(h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h3', null, `${sp.fr}${dead ? ' †' : ''}`), h('div', { class: 'sub' }, `${ff.sex === 'm' ? '♂' : '♀'} · ${fmt(ff.len, 1)} cm · ${age < 60 ? Math.round(age) + ' j' : fmt(age / 30.4, 1) + ' mois'} · ${stateFr(ff.state)}${ff.disease ? ' · ' + (ff.disease.id === 'ich' ? 'points blancs' : ff.disease.id === 'finrot' ? 'pourriture des nageoires' : 'malade') : ''}`)),
      h('button', { class: 'btn sm sec', onClick: () => { cardEl?.remove(); cardEl = null; cardFish = -1; } }, '✕')),
      ...(dead ? [h('div', { class: 'hint' }, `Mort : ${ff.cause ?? 'cause inconnue'}.`)] : [bar('Santé', ff.health), bar('Faim', hunger, true), bar('Stress', ff.stress, true)]),
      h('div', { class: 'row', style: { marginTop: '8px' } }, dead ? h('button', { class: 'btn sm', onClick: () => { say(removeDead(app.g, app.tank())); cardEl?.remove(); cardEl = null; } }, 'Retirer') : '', ff.bred && !dead ? h('button', { class: 'btn sm sec', onClick: () => { say(sellFish(app.g, app.tank(), ff.id)); cardEl?.remove(); cardEl = null; } }, 'Revendre') : '', h('span', { class: 'hint grow' }, `${fmt(fishMass(ff, sp), 1)} g`)));
  }
  (cardEl as unknown as { redraw: () => void }).redraw = drawCard;
};
const stateFr = (s: string) => ({ cruise: 'nage', school: 'en banc', forage: 'cherche à manger', rest: 'se repose', flee: 'fuit', hunt: 'chasse', defend: 'défend son territoire', spawn: 'fraye', dead: 'mort' } as Record<string, string>)[s] ?? s;
view.onTapFish = (f) => app.openFish(f.id);
view.onSelect = () => renderCtx();
view.moveItem = (uid, x, y, z) => { moveItem(app.tank(), uid, x, y, z); };
let saveSoon = 0; view.onMoved = () => { saveSoon = 3; };
view.onWorld = (type) => { if (type === 'splash') audio.splash(0.6); };

// ───────────────────────── Rapport hors-ligne
function showReport(r: Report, away: number) {
  const h2 = (away / 3600); const dur = h2 >= 24 ? `${fmt(h2 / 24, 1)} jours` : h2 >= 1 ? `${fmt(h2, 1)} h` : `${Math.round(away / 60)} min`;
  const evs = r.events.filter((e) => e.lvl !== 'info').slice(-8); const infos = r.events.filter((e) => e.lvl === 'info').slice(-3);
  openSheet('Pendant votre absence', (b, sh) => {
    b.append(h('p', null, `Vous êtes parti ${dur}. Vos aquariums ont continué à vivre.`),
      h('div', { class: 'card' }, h('div', { class: 'kv' }, h('span', null, 'Revenus'), h('b', { class: 'price' }, '+' + eur(r.income))), h('div', { class: 'kv' }, h('span', null, 'Électricité'), h('b', null, '−' + eur(r.power))), r.deaths ? h('div', { class: 'kv' }, h('span', null, 'Poissons morts'), h('b', { class: 'val bad' }, String(r.deaths))) : ''),
      ...(evs.concat(infos).length ? [h('h3', { style: { margin: 0 } }, 'Événements'), ...evs.concat(infos).map((e) => h('div', { class: 'card' }, h('div', { style: { color: e.lvl === 'bad' ? 'var(--bad)' : e.lvl === 'warn' ? 'var(--warn)' : e.lvl === 'good' ? 'var(--leaf)' : 'inherit' } }, e.msg)))] : [h('p', { class: 'hint' }, 'Rien d’anormal à signaler.')]),
      h('button', { class: 'btn', onClick: () => sh.close() }, 'Reprendre'));
  });
}
function catchUp() {
  const g = app.g; const away = (Date.now() - g.lastSeen) / 1000; if (away < 20) return;
  const auto = WALL;   // le fond d'écran ne fait rien dans une vraie partie : l'entretien automatique n'existe que dans le bac de démonstration
  const r = auto ? simulateWithCare(g, away, g.lastSeen, WALL) : simulate(g, away, g.lastSeen, false); checkProgress(g); g.lastSeen = Date.now(); save(g); app.refresh(); renderCtx();
  if (away > 300) showReport(r, away);
}

// ───────────────────────── Boucle de jeu
function begin(g: typeof app.g) {
  app.g = g; setTimeScale(g.settings.timeScale); view.quality = g.settings.quality; buildHud();
  const fit = () => { view.resize(); if (app.g) view.reset(app.tank(), view.overview); };
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));
  view.topInset = 64; view.bottomInset = 110; view.resize(); view.reset(app.tank());
  audio.enabled = g.settings.sound; if (g.settings.sound) audio.start(); audio.setVolume(g.settings.volume);
  catchUp(); if (WALL) autopilot(g, WALL); app.refresh(); renderCtx(); updateGuide();
  wallpaperInit(g); if (WALL) enterWall();
  if (!WALL && !g.seen.includes('welcome')) { g.seen.push('welcome'); setTimeout(openGuide, 900); }
  let last = performance.now(), acc = 0, slow = 0, autosave = 0, progress = 0;
  const gov = new Governor(); const cur = { prof: '' };
  const applyProfile = () => {
    const prof = profileOf(g.settings.wallProfile, g.settings.wallFps);
    const key = prof.id + (qp.get('fps') ?? '') + g.settings.wallAdapt + wallOn;
    if (cur.prof === key) return; cur.prof = key;
    gov.setMax(Number(qp.get('fps')) || prof.fps); gov.enabled = g.settings.wallAdapt !== false && !qp.get('fps');
    view.pixelBias = wallOn ? prof.pixelBias : 0; if (wallOn) view.resize();
  };
  (window as unknown as { __applyProfile?: () => void }).__applyProfile = () => { cur.prof = ''; applyProfile(); };
  let fpsEma = 30, simMs = 0, renderMs = 0, frameMs = 0;
  if (qp.has('debug')) createDebug(() => g, () => ({ fps: fpsEma, frameMs, simMs, renderMs, tier: wallOn ? gov.tier : 60, px: view.pixel, parts: view.partCounts() }));
  const capFor = () => { if (!wallOn) return 0; applyProfile(); return 1000 / gov.tier; };
  const loop = (now: number) => {
    const capMs = capFor();
    if (capMs && now - last < capMs - 2) { requestAnimationFrame(loop); return; }
    const w0 = performance.now(); fpsEma = fpsEma * 0.9 + (1000 / Math.max(1, now - last)) * 0.1;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const t = app.tank(); const env = envAt(Date.now(), true);
    acc += dt; if (acc > 3) acc = 3;
    const s0 = performance.now();
    while (acc >= 1) {
      acc -= 1; simulate(g, 1, Date.now() - 1000, true); tickCleanDays(g, 1);
      app.refresh(); (cardEl as unknown as { redraw?: () => void } | null)?.redraw?.();
      if (++slow % 3 === 0) updateGuide();
    }
    if (view.mode === 'feed' && t.filled) {
      const fd = FOODS.find((f) => f.id === foodSel)!;
      if (view.feeding) { foodAcc += dt * 9; const n = Math.floor(foodAcc); if (n) { foodAcc -= n; if (!feedParticles(g, t, foodSel, view.feedX, n * Math.max(1, Math.round(2 / Math.sqrt(fd.mass))))) { if ((g.inv[foodSel] ?? 0) <= 0.001) { view.feeding = false; renderCtx(); } } } }
      if (view.feedTap) { view.feedTap = false; feedParticles(g, t, foodSel, view.feedX, 4 * Math.max(1, Math.round(2 / Math.sqrt(fd.mass)))); audio.bubble(520); }
    }
    stepMovement(g, t, dt, env); simMs = simMs * 0.9 + (performance.now() - s0) * 0.1;
    const r0 = performance.now(); view.render(g, t, now, dt, env.hour); renderMs = renderMs * 0.9 + (performance.now() - r0) * 0.1;
    if ((progress += dt) > 6) { progress = 0; checkProgress(g); }
    if ((autosave += dt) > 15 || (saveSoon > 0 && (saveSoon -= dt) <= 0)) { autosave = 0; saveSoon = 0; save(g); }
    if (g.settings.sound) { const D = derive(t); audio.tick({ pumps: D.eq.filter((e) => e.st.on && !e.st.broken && ['pump', 'filter'].includes(e.def.kind)).length, agit: D.flow.agitation, night: 1 - ambientLit(t, env.hour), underwater: t.filled }); }
    frameMs = performance.now() - w0; if (wallOn) gov.update(frameMs, dt);
    requestAnimationFrame(loop);
  };
  let foodAcc = 0;
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(g); else { audio.resume(); catchUp(); } });
  addEventListener('pagehide', () => save(g));
  canvas.addEventListener('dblclick', () => { if (view.contemplation) exitContemplation(); });
  canvas.addEventListener('pointerdown', () => { audio.resume(); if (sheetOpen()) closeSheet(); }, { passive: true });
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
  void toast;
}

// ───────────────────────── Mode fond d'écran (bascule Jeu <-> Fond d'écran)
let wallClockEl: HTMLElement | null = null; let zoomIn = () => {};
function wallpaperInit(g: typeof app.g) {
  zoomIn = () => { const t = app.tank(); if (view.cover) { view.coverFit(t); return; } view.reset(t); view.zoom = Math.min(view.limits(t).max, view.zoom * Number(qp.get('zoom') || 1.3)); view.clampCam(t); };
  addEventListener('resize', () => { if (wallOn) setTimeout(zoomIn, 60); });
  setInterval(() => { if (WALL) autopilot(g, WALL); }, 10_000);
  // curseur et bouton de retour masqués après inactivité
  let idle = 0; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); if (wallOn) idle = window.setTimeout(() => document.body.classList.add('idle'), 3000); };
  addEventListener('mousemove', wake); addEventListener('pointerdown', wake);
  const fs = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); };
  addEventListener('dblclick', () => { if (wallOn) fs(); });
  wallClockEl = h('div', { class: 'wallclock', style: { display: 'none' } }); document.body.append(wallClockEl);
  const tick = () => { wallClockEl!.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  tick(); setInterval(tick, 10_000);
  addEventListener('keydown', (e) => {
    if (!wallOn) return;
    if (e.key === 'f' || e.key === 'F') fs();
    if (e.key === 'c' || e.key === 'C') { g.settings.wallClock = !(g.settings.wallClock ?? qp.get('clock') === '1'); applyClock(); }
    if (e.key === 'g' || e.key === 'G') exitWall();
  });
  const lock = async () => { try { await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<unknown> } }).wakeLock?.request('screen'); } catch { /* indisponible */ } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wallOn) void lock(); });
  (window as unknown as { __lockWake: () => void }).__lockWake = () => { void lock(); };
  app.setWall = (on) => (on ? enterWall() : exitWall()); app.isWall = () => wallOn;
}
function applyClock() { if (wallClockEl) wallClockEl.style.display = wallOn && (app.g.settings.wallClock ?? qp.get('clock') === '1') ? 'block' : 'none'; }
function enterWall() {
  wallOn = true; closeSheet(); app.setMode('view'); cardEl?.remove(); cardEl = null; guideEl?.remove(); guideEl = null;
  document.body.classList.add('contemplate', 'wall'); view.contemplation = true; view.cover = true;
  const px = Number(qp.get('px')); if (px >= 2 && px <= 8) view.pixelOverride = px; view.resize();
  zoomIn(); applyClock(); if (WALL) autopilot(app.g, WALL); app.refresh();
  (window as unknown as { __lockWake?: () => void }).__lockWake?.();
  document.body.classList.remove('idle'); setTimeout(() => document.body.classList.add('idle'), 3500);
}
function exitWall() {
  wallOn = false; document.body.classList.remove('contemplate', 'wall', 'idle'); view.contemplation = false; view.cover = false; view.pixelOverride = 0; view.pixelBias = 0; view.resize();
  if (document.fullscreenElement) void document.exitFullscreen(); view.reset(app.tank()); applyClock(); app.refresh(); renderCtx(); updateGuide();
}
