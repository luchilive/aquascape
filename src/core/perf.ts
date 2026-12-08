/** Profils de performance et gouverneur de qualité (fond d'écran). */
export type ProfileId = 'eco' | 'standard' | 'fluid' | 'ultra';
export interface Profile { id: ProfileId; label: string; fps: number; pixelBias: number }
export const PROFILES: Profile[] = [
  { id: 'eco', label: 'Éco : 15 images/s, pixels plus gros', fps: 15, pixelBias: 1 },
  { id: 'standard', label: 'Standard : 30 images/s', fps: 30, pixelBias: 0 },
  { id: 'fluid', label: 'Fluide : 60 images/s', fps: 60, pixelBias: 0 },
  { id: 'ultra', label: 'Ultra : 60 images/s, pixels fins', fps: 60, pixelBias: -1 },
];
export function profileOf(id: string | undefined, legacyFps?: number): Profile {
  const p = PROFILES.find((x) => x.id === id);
  if (p) return p;
  return legacyFps && legacyFps >= 60 ? PROFILES[2] : PROFILES[1];
}

const TIERS = [15, 30, 60];
/**
 * Adapte la cadence à la charge réelle, avec hystérésis :
 * descend d'un palier si le temps de calcul dépasse 70 % du budget pendant 6 s,
 * remonte (jamais au-dessus du profil choisi) après 90 s sous 30 % du budget.
 */
export class Governor {
  tier = 30; private max = 30; private over = 0; private under = 0; private ema = 0;
  enabled = true;
  setMax(fps: number) { this.max = fps; this.tier = fps; this.over = this.under = 0; }
  /** @param workMs temps de calcul + rendu de l'image ; @param dt secondes réelles écoulées */
  update(workMs: number, dt: number): number {
    this.ema = this.ema ? this.ema * 0.9 + workMs * 0.1 : workMs;
    if (!this.enabled) return this.tier;
    const budget = 1000 / this.tier;
    if (this.ema > budget * 0.7) { this.over += dt; this.under = 0; } else if (this.ema < budget * 0.3) { this.under += dt; this.over = 0; } else { this.over = this.under = 0; }
    const i = TIERS.indexOf(this.tier);
    if (this.over > 6 && i > 0) { this.tier = TIERS[i - 1]; this.over = 0; this.ema = 0; }
    else if (this.under > 90 && this.tier < this.max && i < TIERS.length - 1) { this.tier = Math.min(this.max, TIERS[i + 1]); this.under = 0; this.ema = 0; }
    return this.tier;
  }
}
