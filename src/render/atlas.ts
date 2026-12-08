export type AtlasCategory = 'fish' | 'props' | 'plants' | 'equipment' | 'ui-decor';
export interface FrameRect {
  x: number; y: number; w: number; h: number; cx: number; cy: number;
  bodyWidth?: number; paletteIndices: number[];
}
export interface AtlasData {
  version: 1; category: AtlasCategory; image: string; width: number; height: number;
  padding: number; palette: string[];
  assets: Record<string, Record<string, FrameRect[]>>;
}
export interface AtlasFrame extends FrameRect { image: HTMLImageElement; palette: string[] }
// Add categories as their art passes are delivered. The fish checkpoint must not
// request files that have not been generated yet.
export const SHIPPED_ATLASES: AtlasCategory[] = ['fish'];
const loaded = new Map<AtlasCategory, { data: AtlasData; image: HTMLImageElement }>();
let pending: Promise<void> | undefined;
export const atlasFailures = new Map<AtlasCategory, string>();

export function validAtlas(data: unknown, category: AtlasCategory): data is AtlasData {
  if (!data || typeof data !== 'object') return false;
  const d = data as AtlasData;
  if (d.version !== 1 || d.category !== category || d.image !== `${category}.png` ||
    !Number.isInteger(d.width) || !Number.isInteger(d.height) || d.width < 1 || d.height < 1 ||
    d.width > 2048 || d.height > 2048 || !Array.isArray(d.palette) ||
    !d.palette.every(c => /^#[0-9a-f]{6}$/i.test(c)) || !d.assets || typeof d.assets !== 'object') return false;
  return Object.values(d.assets).every(variants => variants && typeof variants === 'object' &&
    Object.values(variants).every(frames => Array.isArray(frames) && frames.length > 0 && frames.every(f =>
      f && [f.x, f.y, f.w, f.h, f.cx, f.cy].every(Number.isInteger) &&
      f.x >= 0 && f.y >= 0 && f.w > 0 && f.h > 0 && f.x + f.w <= d.width && f.y + f.h <= d.height &&
      f.cx >= 0 && f.cx < f.w && f.cy >= 0 && f.cy < f.h &&
      Array.isArray(f.paletteIndices) && f.paletteIndices.length <= 24 &&
      f.paletteIndices.every(i => Number.isInteger(i) && i > 0 && i <= d.palette.length))));
}

/** Bounded boot preload. A missing/corrupt/offline atlas enables procedural art. */
export function preloadAtlases(): Promise<void> {
  return pending ??= Promise.all(SHIPPED_ATLASES.map(async category => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 8000);
    try {
      const base = `${import.meta.env.BASE_URL}assets/sprites/`;
      const response = await fetch(`${base}${category}.json`, { signal: abort.signal });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const data: unknown = await response.json();
      if (!validAtlas(data, category)) throw Error('Atlas invalide');
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => { image.src = ''; reject(Error('Délai image dépassé')); }, 8000);
        image.onload = () => { clearTimeout(timeout); resolve(); };
        image.onerror = () => { clearTimeout(timeout); reject(Error('PNG indisponible')); };
        image.src = `${base}${data.image}`;
      });
      if (image.naturalWidth !== data.width || image.naturalHeight !== data.height) throw Error('Dimensions incohérentes');
      loaded.set(category, { data, image });
    } catch (error) {
      atlasFailures.set(category, String(error));
      if (import.meta.env.DEV) console.warn(`[atlas/${category}] Rendu procédural utilisé :`, error);
    } finally { clearTimeout(timer); }
  })).then(() => {});
}

/** No implicit variant substitution: a missing entry always uses the fallback. */
export function getFrame(category: AtlasCategory, id: string, variant = 'default', frame = 0): AtlasFrame | undefined {
  const atlas = loaded.get(category);
  const frames = atlas?.data.assets[id]?.[variant];
  if (!atlas || !frames?.length) return;
  const index = ((Math.floor(frame) % frames.length) + frames.length) % frames.length;
  return { ...frames[index], image: atlas.image, palette: atlas.data.palette };
}

export function atlasEntries(): [AtlasCategory, AtlasData][] {
  return [...loaded].map(([category, { data }]) => [category, data]);
}
