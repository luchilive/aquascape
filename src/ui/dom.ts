type Child = string | number | Node | null | undefined | false | Child[];
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> | null = null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v; else if (v === true) el.setAttribute(k, ''); else el.setAttribute(k, String(v));
  }
  const add = (c: Child) => { if (Array.isArray(c)) c.forEach(add); else if (c === null || c === undefined || c === false) return; else el.append(c instanceof Node ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  return el;
}
export const ICONS: Record<string, string> = {
  feed: '<path d="M12 3c3 4 5 6.5 5 9.5a5 5 0 0 1-10 0C7 9.500 9 7 12 3z"/><path d="M9.5 13.500a2.500 2.500 0 0 0 2.500 2.500"/>',
  build: '<path d="M3 20l5-9 4 5 3-4 6 8z"/><path d="M14 6l2-3 2 3-2 2z"/>',
  care: '<path d="M5 8h14l-1.500 12h-11z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/><path d="M9 13h6"/>',
  water: '<path d="M12 2.500C8 8 5.500 11 5.500 14.500a6.500 6.500 0 0 0 13 0C18.500 11 16 8 12 2.500z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  shop: '<path d="M4 8h16l-1.500 12h-13z"/><path d="M8 8a4 4 0 0 1 8 0"/>',
  more: '<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>',
};
export function icon(name: string): SVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = ICONS[name] ?? ''; return s;
}
export function toast(msg: string, kind: 'info' | 'good' | 'bad' | 'warn' = 'info') {
  const root = document.getElementById('toasts')!;
  const el = h('div', { class: `toast ${kind}` }, msg); root.append(el);
  while (root.children.length > 3) root.firstElementChild!.remove();
  setTimeout(() => el.remove(), 4200);
}
export interface SheetHandle { close: () => void; el: HTMLElement; body: HTMLElement; setTitle: (s: string) => void }
let current: SheetHandle | null = null; let onCloseCb: (() => void) | null = null;
export function closeSheet() { current?.close(); }
export function sheetOpen() { return !!current; }
export function openSheet(title: string, build: (body: HTMLElement, sheet: SheetHandle) => void | (() => void), opts: { tall?: boolean; onClose?: () => void; tabs?: HTMLElement } = {}): SheetHandle {
  closeSheet();
  const root = document.getElementById('sheet-root')!;
  const scrim = h('div', { class: 'scrim', onClick: () => close() });
  const titleEl = h('h2', null, title);
  const body = h('div', { class: 'body' });
  const sheet = h('div', { class: 'sheet' + (opts.tall ? ' tall' : '') }, h('div', { class: 'handle' }), h('header', null, titleEl, h('button', { class: 'x', 'aria-label': 'Fermer', onClick: () => close() }, '✕')), opts.tabs ?? null, body);
  root.append(scrim, sheet);
  let cleanup: (() => void) | void;
  const handle: SheetHandle = { close, el: sheet, body, setTitle: (s) => { titleEl.textContent = s; } };
  function close() { cleanup?.(); scrim.remove(); sheet.remove(); if (current === handle) current = null; onCloseCb?.(); onCloseCb = null; opts.onClose?.(); }
  current = handle; cleanup = build(body, handle);
  return handle;
}
export function confirmBox(msg: string, okLabel: string, onOk: () => void, danger = false) {
  openSheet('Confirmer', (b, s) => { b.append(h('p', null, msg), h('div', { class: 'row' }, h('button', { class: 'btn sec grow', onClick: () => s.close() }, 'Annuler'), h('button', { class: 'btn grow' + (danger ? ' bad' : ''), onClick: () => { s.close(); onOk(); } }, okLabel))); });
}
export const fmtAge = (hours: number) => { const d = hours / 24; return d < 60 ? `${Math.round(d)} j` : d < 730 ? `${(d / 30.4).toFixed(1)} mois` : `${(d / 365).toFixed(1)} ans`; };
