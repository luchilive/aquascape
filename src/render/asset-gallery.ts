import { atlasEntries, atlasFailures, getFrame } from './atlas';

/** Loaded through a DEV-only branch: no save access, timers or game mutation. */
export function showAssetGallery() {
  document.title = 'Aquascape — contrôle des sprites';
  const style = document.createElement('style');
  style.textContent = `body{overflow:auto!important;background:#102633;color:#e5f2f1;padding:24px;font:14px system-ui}#asset-qa{max-width:1600px;margin:auto}#asset-qa h1{font-size:26px}#asset-qa section{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}#asset-qa article{border:1px solid #426176;padding:12px;border-radius:8px;overflow:auto}#asset-qa .stage{display:flex;flex-wrap:wrap;gap:12px;min-height:120px;padding:12px;background:repeating-conic-gradient(#293844 0% 25%,#354754 0% 50%) 0/24px 24px}#asset-qa canvas{image-rendering:pixelated;object-fit:contain;align-self:center}#asset-qa label{display:block;margin:10px 0}#asset-qa small{color:#9fb9c6}`;
  const root = document.createElement('main'); root.id = 'asset-qa';
  const title = document.createElement('h1'); title.textContent = 'Atlas — contrôle visuel';
  const intro = document.createElement('p'); intro.textContent = 'Toutes les poses, variantes, ancrages et calques. Échelle ×3. Les catégories suivantes seront ajoutées après validation des poissons.';
  const label = document.createElement('label'); label.textContent = 'Fond : ';
  const select = document.createElement('select');
  for (const [value, text] of [['', 'Damier'], ['#0a3a52', 'Eau profonde'], ['#1a6f8a', 'Eau éclairée']]) {
    const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option);
  }
  label.append(select); root.append(title, intro, label);
  select.onchange = () => root.querySelectorAll<HTMLElement>('.stage').forEach(el => { el.style.background = select.value || ''; });
  for (const [category, data] of atlasEntries()) {
    const heading = document.createElement('h2'); heading.textContent = `${category} — ${data.width}×${data.height}`;
    const grid = document.createElement('section'); root.append(heading, grid);
    for (const [id, variants] of Object.entries(data.assets)) for (const [variant, frames] of Object.entries(variants)) {
      const article = document.createElement('article');
      const heading = document.createElement('h3'); heading.textContent = `${id} / ${variant}`;
      const stage = document.createElement('div'); stage.className = 'stage';
      frames.forEach((rect, n) => {
        const f = getFrame(category, id, variant, n)!;
        const cv = document.createElement('canvas'); cv.width = rect.w; cv.height = rect.h;
        cv.style.width = rect.w * 3 + 'px'; cv.style.height = rect.h * 3 + 'px';
        const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false;
        if (variant.endsWith('-sick')) {
          const base = getFrame(category, id, variant.slice(0, -5), n);
          if (base) c.drawImage(base.image, base.x, base.y, base.w, base.h, 0, 0, base.w, base.h);
        }
        c.drawImage(f.image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
        cv.title = `Pose ${n} · ${rect.w}×${rect.h} · ancrage ${rect.cx},${rect.cy}`;
        stage.append(cv);
      });
      const info = document.createElement('small'); info.textContent = `${frames.length} pose(s) · ancrage (${frames[0].cx}, ${frames[0].cy})`;
      article.append(heading, stage, info); grid.append(article);
    }
  }
  for (const [category, error] of atlasFailures) {
    const message = document.createElement('p'); message.textContent = `${category} : ${error} — rendu procédural actif.`; root.append(message);
  }
  document.body.replaceChildren(style, root);
}
