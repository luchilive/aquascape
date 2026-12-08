import { HARDSCAPE } from '../data/materials';
import { getFrame, type AtlasFrame } from './atlas';

/** Stable visual selection only; neither item sizes nor saved seeds are changed. */
export function hardscapeVariant(id: string, sizeIndex: number, seed: number): string | undefined {
  const def = HARDSCAPE.find(d => d.id === id);
  if (!def) return;
  const sizes = def.sizes.length === 3 ? ['small', 'medium', 'large'] : ['medium', 'large'];
  const size = sizes[sizeIndex] ?? sizes[0];
  const count = def.kind === 'rock' ? 4 : 3;
  const n = Number.isFinite(seed) ? Math.trunc(seed) : 0;
  const form = ((n % count) + count) % count;
  return `${size}-${form}`;
}

/** Undefined means the existing procedural renderer should handle this item. */
export function getHardscapeFrame(id: string, sizeIndex: number, seed: number): AtlasFrame | undefined {
  const variant = hardscapeVariant(id, sizeIndex, seed);
  return variant ? getFrame('props', id, variant) : undefined;
}

/** Renderer adapter for Claude Code: false leaves the procedural path in charge. */
export function drawHardscapeAtlas(ctx: CanvasRenderingContext2D, id: string, sizeIndex: number, seed: number,
  x: number, y: number, pixelsPerCm: number, flip = false): boolean {
  const f = getHardscapeFrame(id, sizeIndex, seed);
  if (!f) return false;
  const t = ctx.getTransform();
  const k = Math.max(1, Math.round(pixelsPerCm * Math.hypot(t.a, t.b)));
  ctx.save();
  try {
    ctx.setTransform(1, 0, 0, 1, Math.round(t.a * x + t.c * y + t.e), Math.round(t.b * x + t.d * y + t.f));
    ctx.scale(flip ? -k : k, k);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(f.image, f.x, f.y, f.w, f.h, -f.cx, -f.cy, f.w, f.h);
  } finally { ctx.restore(); }
  return true;
}
