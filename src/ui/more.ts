import { PROFILES, profileOf } from '../core/perf';
import { TIME_SCALES, setTimeScale } from '../core/types';
import { eur, fmt } from '../core/util';
import { audio } from '../audio/ambience';
import { SPECIES, speciesById } from '../data/species';
import { encodeTransfer, decodeTransfer } from '../core/transfer';
import { backups, readBackup, snapshotBeforeImport } from '../core/store';
import { ACHIEVEMENTS, currentSaveKey, eraseSave, exportSave, importSave, INCOME_PER_HOUR, LEVELS, level, save } from '../sim/game';
import { derive } from '../sim/tank';
import { app, say } from './ctx';
import { confirmBox, h, openSheet, toast } from './dom';
import { openTanks } from './tanks';
import { fishThumb, openShop } from './shop';
import { openWater } from './water';

export interface Step { id: string; label: string; done: boolean; go: () => void }
export function guideSteps(): Step[] {
  const t = app.tank(); const D = derive(t);
  const has = (k: string) => D.eq.some((e) => e.def.kind === k);
  return [
    { id: 'sub', label: 'Choisir un substrat', done: !!t.substrate, go: () => openShop('sub') },
    { id: 'hard', label: 'Poser roches / racines', done: t.items.some((i) => i.kind === 'rock' || i.kind === 'wood'), go: () => openShop('hard') },
    t.waterType === 'salt'
      ? { id: 'eq', label: 'Installer brassage, écumeur, chauffage et lumière', done: has('pump') && has('skimmer') && has('heater') && has('light'), go: () => openShop('eq') }
      : { id: 'eq', label: 'Installer filtre, chauffage et lumière', done: has('filter') && has('heater') && has('light'), go: () => openShop('eq') },
    { id: 'fill', label: 'Remplir et conditionner l’eau', done: t.filled, go: () => openWater() },
    { id: 'plant', label: 'Planter (optionnel mais conseillé)', done: t.items.some((i) => i.kind === 'plant'), go: () => openShop('plant') },
    { id: 'cycle', label: 'Lancer le cycle de l’azote (bactéries + source d’ammoniaque)', done: t.stats.cycled, go: () => openShop('cons') },
    { id: 'test', label: 'Tester NH₃ / NO₂ / NO₃ jusqu’à stabilité', done: (app.g.learned.tests ?? 0) >= 6, go: () => openWater() },
    { id: 'fish', label: 'Introduire les premiers poissons, progressivement', done: t.fish.length > 0, go: () => openShop('fish') },
  ];
}
export function openGuide() {
  openSheet('Mise en route', (b, sh) => {
    b.append(h('p', { class: 'hint' }, 'Un aquarium sain se prépare : le « cycle de l’azote » laisse aux bactéries le temps de s’installer avant l’arrivée des poissons. Le jeu ne vous interdit rien — il vous informe.'));
    guideSteps().forEach((s, i) => b.append(h('div', { class: 'step' + (s.done ? ' done' : '') }, h('div', { class: 'n' }, s.done ? '✓' : String(i + 1)), h('div', { class: 'grow' }, s.label), s.done ? '' : h('button', { class: 'btn sm sec', onClick: () => { sh.close(); s.go(); } }, 'Ouvrir'))));
    b.append(h('div', { class: 'card' }, h('h3', null, 'Astuces'), h('ul', { class: 'hint', style: { margin: 0, paddingLeft: '18px' } },
      h('li', null, '1 minute réelle ≈ 1 heure de vie du bac : les bactéries, plantes et poissons évoluent même quand vous êtes absent (jusqu’à 7 jours).'),
      h('li', null, 'Un cycle complet prend ≈ 3 à 6 heures réelles. Des bactéries de démarrage l’accélèrent.'),
      h('li', null, 'Mode « Aménager » : glissez les éléments, pivotez-les, et activez la vue technique pour voir les courants et les zones mortes.'),
      h('li', null, 'Touchez un poisson pour voir son état. Nourrissez en petites quantités : tout excès pollue l’eau.'))));
  });
}

export function openMore() {
  openSheet('Menu', (b, sh) => {
    const it = (ic: string, label: string, sub: string, fn: () => void) => h('button', { class: 'card item', style: { width: '100%', textAlign: 'left', alignItems: 'center' }, onClick: () => { sh.close(); fn(); } }, h('div', { style: { fontSize: '24px', width: '36px', textAlign: 'center' } }, ic), h('div', { class: 'meta' }, h('b', null, label), h('div', { class: 'hint' }, sub)));
    b.append(it('🧭', 'Mise en route', 'Checklist de préparation', openGuide), it('🐟', 'Mes aquariums', `${app.g.tanks.length} bac(s) · changer, acheter, transférer`, openTanks),
      it('📖', 'Encyclopédie', 'Espèces, succès et journal', () => openEncyclo()), it('🔬', 'Vue technique', 'Courants, zones calmes, brassage', () => { app.view.tech = !app.view.tech; toast(app.view.tech ? 'Vue technique activée' : 'Vue technique désactivée'); app.refresh(); }),
      it('🌌', 'Mode contemplation', 'Interface masquée, ambiance seule', () => { document.body.classList.add('contemplate'); app.view.contemplation = true; app.view.reset(app.tank(), true); }),
      it('🖥️', 'Mode fond d’écran', 'Aquarium autonome en plein écran (nouvel onglet) — touche F : plein écran, C : horloge', () => { window.open('?wallpaper=1', '_blank'); }),
      it('⚙️', 'Réglages', 'Son, qualité, sauvegarde', openSettings));
  });
}

export function openEncyclo(tab: 'sp' | 'ach' | 'log' = 'sp') {
  let cur = tab; const tb = h('div', { class: 'tabs' });
  openSheet('Encyclopédie', (b) => {
    const render = () => {
      b.replaceChildren(); tb.replaceChildren(...([['sp', 'Espèces'], ['ach', 'Succès'], ['log', 'Journal']] as const).map(([k, l]) => h('button', { class: 'tab' + (k === cur ? ' on' : ''), onClick: () => { cur = k; render(); } }, l)));
      const g = app.g;
      if (cur === 'sp') {
        b.append(h('div', { class: 'hint' }, `Niveau ${level(g)} · ${g.xp} XP${level(g) < LEVELS.length ? ` (prochain palier : ${LEVELS[level(g)]})` : ''}. Les espèces rencontrées sont marquées.`));
        for (const s of SPECIES) b.append(h('button', { class: 'card item', style: { width: '100%', textAlign: 'left' }, onClick: () => speciesSheet(s.id) }, h('div', { class: 'thumb' }, fishThumb(s)), h('div', { class: 'meta' }, h('b', null, s.fr), h('div', { class: 'hint', style: { fontStyle: 'italic' } }, s.latin), h('div', null, h('span', { class: 'tag' }, s.water === 'salt' ? 'mer' : 'douce'), h('span', { class: 'tag' }, s.origin), g.seen.includes('sp:' + s.id) ? h('span', { class: 'tag good' }, 'rencontrée') : ''))));
      } else if (cur === 'ach') {
        for (const a of ACHIEVEMENTS) { const d = g.ach.includes(a.id); b.append(h('div', { class: 'card row' + (d ? '' : ' lock') }, h('div', { style: { fontSize: '22px' } }, d ? '🏆' : '🔒'), h('div', { class: 'grow' }, h('b', null, a.fr), h('div', { class: 'hint' }, `+${a.xp} XP${a.cash ? ` · +${eur(a.cash)}` : ''}`)))); }
      } else {
        const L = [...g.log].reverse().slice(0, 80); if (!L.length) b.append(h('p', { class: 'hint' }, 'Rien à signaler.'));
        for (const e of L) b.append(h('div', { class: 'card' }, h('div', { class: 'hint' }, new Date(e.t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })), h('div', { style: { color: e.lvl === 'bad' ? 'var(--bad)' : e.lvl === 'warn' ? 'var(--warn)' : e.lvl === 'good' ? 'var(--leaf)' : 'inherit' } }, e.msg)));
      }
    }; render();
  }, { tall: true, tabs: tb });
}

function speciesSheet(id: string) {
  const s = speciesById(id);
  openSheet(s.fr, (b) => {
    const row = (k: string, v: string) => h('div', { class: 'kv' }, h('span', null, k), h('b', null, v));
    b.append(h('div', { style: { textAlign: 'center' } }, fishThumb(s, 110)), h('div', { class: 'hint', style: { fontStyle: 'italic', textAlign: 'center' } }, `${s.latin} · famille ${s.family} · ${s.origin}`), h('p', null, s.desc),
      h('div', { class: 'card' }, row('Taille adulte', `${fmt(s.adult, 1)} cm`), row('Espérance de vie', `${fmt(s.life, 0)} ans`), row('Température', `${s.temp[0]}–${s.temp[2]} °C (idéal ${s.temp[1]})`),
        s.sal ? row('Salinité', `${s.sal[0]}–${s.sal[1]} ‰`) : row('pH', `${s.ph[0]}–${s.ph[1]}`), s.gh ? row('Dureté GH', `${s.gh[0]}–${s.gh[1]} °d`) : '', row('Volume minimum', `${s.minL} L`), row('Groupe', s.school >= 4 ? `banc de ${s.school}+` : 'solitaire ou couple'),
        row('Régime', s.predator ? 'carnivore / prédateur' : s.herb > 0.6 ? 'plutôt herbivore' : 'omnivore'), row('Comportement', s.aggr > 0.6 ? 'agressif / territorial' : s.aggr > 0.25 ? 'semi-agressif' : 'paisible'), row('Activité', s.noct > 0.6 ? 'nocturne' : 'diurne')),
      h('div', { class: 'card' }, h('h3', null, 'Conseils d’élevage'), h('ul', { class: 'hint', style: { margin: 0, paddingLeft: '18px' } }, ...s.tips.map((x) => h('li', null, x)))),
      h('button', { class: 'btn', onClick: () => openShop('fish') }, 'Voir en boutique'));
  });
}

export function openSettings() {
  openSheet('Réglages', (b, sh) => {
    const g = app.g;
    const chk = (label: string, val: boolean, set: (v: boolean) => void) => h('label', { class: 'sw2' }, h('input', { type: 'checkbox', checked: val, onChange: (e: Event) => { set((e.target as HTMLInputElement).checked); app.persist(); } }), label);
    const codeBox = h('textarea', { rows: 3, placeholder: 'Code de transfert : collez-le ici si le presse-papiers est refusé', style: { width: '100%', marginTop: '8px', fontSize: '12px' } }) as HTMLTextAreaElement;
    const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: g.settings.volume, onInput: (e: Event) => { g.settings.volume = +(e.target as HTMLInputElement).value; audio.setVolume(g.settings.volume); } });
    const q = h('select', { onChange: (e: Event) => { g.settings.quality = (e.target as HTMLSelectElement).value as typeof g.settings.quality; app.view.quality = g.settings.quality; app.view.resize(); app.persist(); } }, ...([['auto', 'Qualité : automatique'], ['high', 'Qualité : élevée'], ['low', 'Qualité : économe (batterie)']] as const).map(([v, l]) => h('option', { value: v, selected: g.settings.quality === v }, l)));
    const wall = app.isWall();
    const modeRow = h('div', { class: 'card' }, h('h3', null, 'Mode d’affichage'),
      h('div', { class: 'row' }, h('button', { class: 'btn grow' + (wall ? ' sec' : ''), onClick: () => { sh.close(); app.setWall(false); } }, '🎮 Jeu'), h('button', { class: 'btn grow' + (wall ? '' : ' sec'), onClick: () => { sh.close(); app.setWall(true); } }, '🖥️ Fond d’écran')),
      h('p', { class: 'hint' }, 'Fond d’écran : interface masquée, caméra qui dérive, cadence réglable (profil Éco / Standard / Fluide / Ultra), écran maintenu allumé. Pour revenir : touchez le logo qui apparaît au bord de l’écran, ou touche G. F ou double-clic = plein écran.'),
      chk('Afficher l’horloge', !!g.settings.wallClock, (v) => { g.settings.wallClock = v; }),
      h('select', { onChange: (e: Event) => { g.settings.wallProfile = (e.target as HTMLSelectElement).value; app.persist(); } }, ...PROFILES.map((p) => h('option', { value: p.id, selected: profileOf(g.settings.wallProfile, g.settings.wallFps).id === p.id }, p.label))),
      chk('Adapter automatiquement la cadence si l’appareil peine', g.settings.wallAdapt !== false, (v) => { g.settings.wallAdapt = v; }));
    const timeRow = h('div', { class: 'card' }, h('h3', null, 'Échelle de temps'),
      h('select', { onChange: (e: Event) => { g.settings.timeScale = (e.target as HTMLSelectElement).value; setTimeScale(g.settings.timeScale); app.persist(); } }, ...(Object.entries(TIME_SCALES) as [string, { label: string }][]).map(([id, t]) => h('option', { value: id, selected: (g.settings.timeScale ?? 'fast') === id }, t.label))),
      h('p', { class: 'hint' }, 'Temps réel : la simulation la plus fidèle (un cycle de l’azote dure 4 à 8 semaines, un poisson grandit en mois). L’aquarium continue de vivre pendant vos absences, dans la limite de 7 jours.'));
    b.append(modeRow, timeRow, chk('Son d’ambiance', g.settings.sound, (v) => { g.settings.sound = v; audio.start(); audio.setEnabled(v); }), h('div', { class: 'row' }, h('span', { class: 'grow' }, 'Volume')), vol, q,
      chk('Mode pédagogique : afficher les valeurs exactes de l’eau', g.settings.pedagogic, (v) => { g.settings.pedagogic = v; }),
      h('div', { class: 'card' }, h('h3', null, 'Économie'), h('div', { class: 'kv' }, h('span', null, 'Revenu passif'), h('b', null, `${eur(INCOME_PER_HOUR)} / heure réelle (même absent)`)), h('div', { class: 'kv' }, h('span', null, 'Dépenses totales'), h('b', null, eur(g.ledger.spent))), h('div', { class: 'kv' }, h('span', null, 'Électricité'), h('b', null, eur(g.ledger.power)))),
      h('div', { class: 'card' }, h('h3', null, 'Sauvegarde'), h('p', { class: 'hint' }, 'La partie est enregistrée automatiquement dans ce navigateur. Exportez-la pour la sauvegarder ou la transférer sur un autre appareil.'),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn sm sec', onClick: () => { save(g); const blob = new Blob([exportSave(g)], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `aquascape-${new Date().toISOString().slice(0, 10)}.json` }); document.body.append(a); a.click(); a.remove(); } }, 'Exporter'),
          h('button', { class: 'btn sm sec', onClick: () => { const f = h('input', { type: 'file', accept: 'application/json,.json' }); f.onchange = async () => { const file = f.files?.[0]; if (!file) return; const ng = importSave(await file.text()); if (!ng) { toast('Fichier invalide.', 'bad'); return; } confirmBox('Remplacer la partie actuelle par cette sauvegarde ? Un instantané de la partie actuelle est conservé.', 'Importer', () => { snapshotBeforeImport(currentSaveKey()); Object.assign(g, ng); app.view.reset(app.tank()); app.refresh(); app.persist(); toast('Sauvegarde importée.', 'good'); sh.close(); }, true); }; f.click(); } }, 'Importer'),
          h('button', { class: 'btn sm sec', onClick: async () => { save(g); const code = await encodeTransfer(exportSave(g)); try { await navigator.clipboard.writeText(code); toast(`Code copié (${Math.round(code.length / 1024)} Ko) : collez-le sur l’autre appareil.`, 'good'); } catch { codeBox.value = code; codeBox.select(); toast('Copiez le code affiché ci-dessous.', 'info'); } } }, 'Copier un code de transfert'),
          h('button', { class: 'btn sm sec', onClick: async () => { let raw = codeBox.value.trim(); if (!raw) { try { raw = (await navigator.clipboard.readText()).trim(); } catch { /* collage manuel */ } } const json = raw ? await decodeTransfer(raw) : null; const ng = json ? importSave(json) : null; if (!ng) { toast('Code invalide ou incomplet : collez-le dans la zone, en entier.', 'bad'); return; } confirmBox('Remplacer la partie de cet appareil par celle du code ? Un instantané de la partie actuelle est conservé.', 'Importer', () => { snapshotBeforeImport(currentSaveKey()); Object.assign(g, ng); app.view.reset(app.tank()); app.refresh(); app.persist(); codeBox.value = ''; toast('Partie transférée.', 'good'); sh.close(); }, true); } }, 'Importer un code'),
          h('button', { class: 'btn sm bad', onClick: () => confirmBox('Effacer définitivement cette partie, ses copies de secours comprises, et repartir de zéro (premier choix : eau douce ou eau de mer) ? Aucun retour en arrière possible.', 'Tout effacer', () => { eraseSave(); location.reload(); }, true) }, 'Nouvelle partie')), codeBox,
        h('div', { class: 'hint' }, 'Sauvegardes automatiques de secours (une toutes les 10 min au plus) :'),
        h('div', { class: 'row wrap' }, ...(backups(currentSaveKey()).length ? backups(currentSaveKey()).map((b) => h('button', { class: 'btn sm sec', onClick: () => { const raw = readBackup(currentSaveKey(), b.slot); const ng = raw ? importSave(raw) : null; if (!ng) { toast('Cette sauvegarde de secours est illisible.', 'bad'); return; } confirmBox('Revenir à cette sauvegarde de secours ? La partie actuelle sera remplacée.', 'Restaurer', () => { snapshotBeforeImport(currentSaveKey()); Object.assign(g, ng); app.view.reset(app.tank()); app.refresh(); app.persist(); toast('Sauvegarde restaurée.', 'good'); sh.close(); }, true); } }, `${b.slot === 'preimport' ? 'Avant le dernier import' : b.slot === 'bak1' ? 'Secours récent' : 'Secours ancien'} (${Math.round(b.bytes / 1024)} Ko)`)) : [h('span', { class: 'hint' }, 'Aucune pour l’instant.')]))),
      h('div', { class: 'hint', style: { textAlign: 'center' } }, 'AquaScape · prototype v0.1 — simulation pédagogique simplifiée'));
  });
  void say;
}
