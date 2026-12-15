import { MEUBLES, PIECES } from './meuble';
// Réglages et écran d'accueil — direction E. Réutilise les styles .pe définis par panels.ts.
export interface Settings { mode: string; prof: string; amb: 'day' | 'night' | 'auto' | 'clock'; cam: string; idle: number; clock: boolean; info: boolean; meuble: string; piece: string }
export const DEFAULTS: Settings = { mode: 'fine', prof: 'std', amb: 'day', cam: 'fixe', idle: 4, clock: false, info: true, meuble: 'defaut', piece: 'aucune' };
const KEY = 'aquascape.proto.settings';
export function loadSettings(): Settings { try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEFAULTS }; } }
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } }

export interface Screens { settings(show?: boolean): void; home(show?: boolean): void; closeSettings(): void; readonly settingsOpen: boolean }

interface Opt { id: string; label: string; sub?: string }
export function makeScreens(o: {
  host: HTMLElement; state: Settings; apply: (s: Settings) => void; onOpen: () => void;
  modes: Opt[]; profiles: Opt[];
  summary: () => { name: string; fish: number; state: string };
  go: { enter(): void; wall(): void; shop(): void };
  files?: { exportFile(): void; importText(text: string): string | null; backups(): { slot: string; label: string }[]; restore(slot: string): string | null; erase(): void };
}): Screens {
  const st = document.createElement('style');
  st.textContent = `
.pe .sg{margin:0 0 20px}.pe .sg h4{margin:0 0 8px;font-weight:400;font-style:italic;font-size:14px;color:#9fbf7a}
.pe .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.pe .op{font:inherit;text-align:left;color:#d6e4e6;background:rgba(11,26,32,.5);border:1px solid rgba(140,180,190,.24);border-radius:14px;padding:11px 14px;cursor:pointer}
.pe .op b{display:block;font-weight:400;font-style:italic;font-size:15px;color:#e6f0f1}.pe .op small{display:block;font-size:11.5px;color:#7f9ca2;margin-top:2px;font-style:italic}
.pe .op:hover{background:rgba(214,228,230,.07)}.pe .op.on{background:rgba(127,183,176,.2);border-color:#7fb7b0}
#homep{text-align:center;padding:46px 40px 40px;width:min(640px,92vw)}#homep h1{margin:0;font-weight:400;font-style:italic;font-size:56px;color:#e6f0f1;letter-spacing:.02em}
#homep .tg{font-style:italic;color:#9fb8bd;margin:6px 0 22px;font-size:15px}#homep .sm{display:inline-flex;gap:18px;padding:10px 22px;border-radius:999px;border:1px solid rgba(140,180,190,.28);font-size:13.5px;font-style:italic;color:#d6e4e6;margin-bottom:26px}
#homep .sm b{font-family:ui-monospace,Menlo,monospace;font-style:normal;font-weight:400;color:#fff}
#homep .bt{display:flex;flex-direction:column;gap:10px;align-items:center}#homep .bt button{font:inherit;font-style:italic;font-size:16px;border-radius:999px;padding:12px 34px;min-width:300px;cursor:pointer;border:1px solid #7fb7b0;background:transparent;color:#d6e4e6}
#homep .bt button.main{background:#7fb7b0;color:#10201f}#homep .bt button:hover{background:rgba(127,183,176,.28);color:#e6f0f1}#homep .bt button.main:hover{background:#9ad0c9;color:#10201f}
#homep .ft{margin-top:22px;font-size:12px;font-style:italic;color:#7f9ca2}`;
  document.head.append(st);
  const mk = (id: string) => { const d = document.createElement('div'); d.className = 'pe'; d.id = id; o.host.append(d); return d; };
  const setEl = mk('setp'), homeEl = mk('homep'); let s = { ...o.state }; let setOpen = false;

  const grp = (title: string, key: keyof Settings, opts: Opt[]) => `<div class="sg"><h4>${title}</h4><div class="opts">${opts.map((x) => `<button class="op${String(s[key]) === x.id ? ' on' : ''}" data-k="${key}" data-v="${x.id}"><b>${x.label}</b>${x.sub ? `<small>${x.sub}</small>` : ''}</button>`).join('')}</div></div>`;
  function renderSet() {
    setEl.innerHTML = `<div class="head"><div><h2>Réglages</h2><div class="sub">Enregistrés sur cet appareil · appliqués immédiatement</div></div><button class="x" data-a="close">Fermer · R</button></div>
      ${grp('Rendu', 'mode', o.modes)}${grp('Qualité graphique', 'prof', o.profiles)}
      ${grp('Lumière', 'amb', [{ id: 'day', label: 'Jour', sub: 'lumière fixe' }, { id: 'night', label: 'Nuit', sub: 'ambiance nocturne' }, { id: 'auto', label: 'Cycle rapide', sub: 'une journée par minute (démo)' }, { id: 'clock', label: 'Heure réelle', sub: 'suit l’heure de ton PC' }])}
      ${grp('Caméra', 'cam', [{ id: 'fixe', label: 'Classique', sub: 'tout l’aquarium, avec le verre' }, { id: 'plein', label: 'Fond d’écran', sub: 'plein cadre, sans verre' }, { id: 'libre', label: 'Libre', sub: 'orbite à la souris' }])}
      ${grp('Fond d’écran : délai avant de masquer l’interface', 'idle', [{ id: '2', label: '2 s' }, { id: '4', label: '4 s' }, { id: '8', label: '8 s' }, { id: '15', label: '15 s' }])}
      ${grp('Affichage', 'clock', [{ id: 'false', label: 'Horloge au fond d’écran seulement' }, { id: 'true', label: 'Horloge toujours visible' }])}
      ${grp('Pièce', 'piece', PIECES.map((m) => ({ id: m.id, label: m.label, sub: m.sub })))}
      ${grp('Meuble du bac', 'meuble', MEUBLES.map((m) => ({ id: m.id, label: m.label, sub: m.sub })))}
      ${grp('Panneaux d’information (image/s, mémoire, aide)', 'info', [{ id: 'true', label: 'Afficher' }, { id: 'false', label: 'Masquer' }])}
      ${o.files ? `<div class="sg"><h4>Sauvegarde de la partie</h4><div class="opts"><button class="op" data-a="exp"><b>Exporter</b><small>télécharge un fichier .json</small></button><button class="op" data-a="imp"><b>Importer</b><small>remplace la partie (copie de secours gardée)</small></button>${o.files.backups().map((b) => `<button class="op" data-a="bak" data-v="${b.slot}"><b>${b.label}</b><small>restaurer</small></button>`).join('')}<button class="op" data-a="era"><b>Effacer ma partie</b><small>supprime tout et repart de zéro</small></button></div><div id="savemsg" class="sub" style="margin-top:8px"></div><div class="sub">Le navigateur n’est pas une sauvegarde sûre : exportez de temps en temps.</div></div>` : ''}
      <div class="foot">Raccourcis : 1-4 rendu · Q qualité · D jour/nuit · C caméra · W fond d’écran · B tableau de bord · S boutique · M missions · E encyclopédie · I inventaire · H masquer · F plein écran</div>`;
  }
  setEl.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-k],[data-a]') as HTMLElement | null; if (!b) return;
    if (b.dataset.a === 'close') { api.settings(false); return; }
    const say = (m: string) => { const n = setEl.querySelector('#savemsg') as HTMLElement | null; if (n) n.textContent = m; };
    if (b.dataset.a === 'exp' && o.files) { o.files.exportFile(); say('Fichier exporté.'); return; }
    if (b.dataset.a === 'imp' && o.files) { const f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json'; f.onchange = async () => { const file = f.files?.[0]; if (!file) return; const err = o.files!.importText(await file.text()); if (err) say(err); }; f.click(); return; }
    if (b.dataset.a === 'era' && o.files) { if (confirm('Effacer définitivement cette partie, ses copies de secours comprises, et repartir de zéro (choix eau douce / eau de mer) ?\n\nAucun retour en arrière possible : exportez d’abord si vous voulez la garder.')) o.files.erase(); return; }
    if (b.dataset.a === 'bak' && o.files) { const err = o.files.restore(b.dataset.v!); if (err) say(err); return; }
    const k = b.dataset.k as keyof Settings, v = b.dataset.v!; const sc = setEl.scrollTop;
    (s as unknown as Record<string, unknown>)[k] = k === 'idle' ? +v : k === 'clock' || k === 'info' ? v === 'true' : v;
    saveSettings(s); o.apply(s); renderSet(); setEl.scrollTop = sc;
  });

  function renderHome() {
    const m = o.summary();
    homeEl.innerHTML = `<h1>AquaScape</h1><div class="tg">L’aquarium qui vit sur ton deuxième écran</div>
      <div class="sm"><span>${m.name}</span><span><b>${m.fish}</b> poissons</span><span>état : <b>${m.state}</b></span></div>
      <div class="bt"><button class="main" data-a="enter">Entrer dans l’aquarium</button><button data-a="wall">Mode fond d’écran</button><button data-a="shop">Boutique</button></div>
      <div class="ft">Les poissons affichés sont des individus réellement simulés : croissance, santé et comportement se voient à l’écran.</div>`;
  }
  homeEl.addEventListener('click', (e) => {
    const a = ((e.target as HTMLElement).closest('[data-a]') as HTMLElement | null)?.dataset.a; if (!a) return;
    api.home(false); try { sessionStorage.setItem('aquascape.proto.home', '1'); } catch { /* ignoré */ }
    if (a === 'wall') o.go.wall(); else if (a === 'shop') o.go.shop(); else o.go.enter();
  });

  const api: Screens = {
    get settingsOpen() { return setOpen; },
    settings(show) { const on = show ?? !setOpen; setOpen = on; if (on) { o.onOpen(); renderSet(); } setEl.classList.toggle('on', on); },
    closeSettings() { setOpen = false; setEl.classList.remove('on'); },
    home(show) { if (show) { renderHome(); } homeEl.classList.toggle('on', !!show); },
  };
  return api;
}
