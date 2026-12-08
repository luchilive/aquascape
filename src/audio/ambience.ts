/** Ambiance sonore 100 % synthétisée (aucun fichier) : bruit d'eau, souffle de filtre, bulles, éclaboussures. */
class Ambience {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private water!: GainNode; private hum!: GainNode; private pad!: GainNode;
  private lp!: BiquadFilterNode;
  enabled = true; volume = 0.5; private started = false; private nextBubble = 0; private lfo = 0;
  private noiseBuf(ctx: AudioContext, brown = true) {
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * 0.5; }
    return buf;
  }
  start() {
    if (this.started) { this.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = this.ctx = new AC();
      this.master = ctx.createGain(); this.master.gain.value = this.enabled ? this.volume : 0; this.master.connect(ctx.destination);
      // eau : bruit brun filtré, modulé lentement
      const n1 = ctx.createBufferSource(); n1.buffer = this.noiseBuf(ctx, true); n1.loop = true;
      this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 520; this.lp.Q.value = 0.6;
      this.water = ctx.createGain(); this.water.gain.value = 0.32; n1.connect(this.lp).connect(this.water).connect(this.master); n1.start();
      const n2 = ctx.createBufferSource(); n2.buffer = this.noiseBuf(ctx, false); n2.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
      const g2 = ctx.createGain(); g2.gain.value = 0.012; n2.connect(bp).connect(g2).connect(this.master); n2.start();
      // ronronnement de pompe
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 62; const og = ctx.createGain(); og.gain.value = 0.0; this.hum = og; o.connect(og).connect(this.master); o.start();
      // nappe douce
      this.pad = ctx.createGain(); this.pad.gain.value = 0.02; const plp = ctx.createBiquadFilter(); plp.type = 'lowpass'; plp.frequency.value = 600;
      for (const f of [110, 164.8, 220.5, 277.2]) { const p = ctx.createOscillator(); p.type = 'sine'; p.frequency.value = f; p.detune.value = (Math.random() - 0.5) * 12; const pg = ctx.createGain(); pg.gain.value = 0.25; p.connect(pg).connect(plp); p.start(); }
      plp.connect(this.pad).connect(this.master);
      this.started = true;
    } catch { /* audio indisponible */ }
  }
  resume() { if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume(); }
  setEnabled(b: boolean) { this.enabled = b; if (this.master) this.master.gain.setTargetAtTime(b ? this.volume : 0, this.ctx!.currentTime, 0.2); }
  setVolume(v: number) { this.volume = v; if (this.master && this.enabled) this.master.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.2); }
  /** à appeler régulièrement : s = { filters: bool, agitation 0..1.5, night 0..1 } */
  tick(s: { pumps: number; agit: number; night: number; underwater: boolean }) {
    if (!this.ctx || !this.started || !this.enabled) return;
    const t = this.ctx.currentTime; this.lfo += 0.016;
    this.lp.frequency.setTargetAtTime(380 + 260 * (0.5 + 0.5 * Math.sin(this.lfo * 0.6)) + s.agit * 260, t, 0.6);
    this.water.gain.setTargetAtTime(0.18 + Math.min(0.5, s.agit * 0.2 + s.pumps * 0.05), t, 0.8);
    this.hum.gain.setTargetAtTime(Math.min(0.02, s.pumps * 0.006), t, 1);
    this.pad.gain.setTargetAtTime(0.012 + 0.012 * s.night, t, 2);
    if (s.underwater && t > this.nextBubble) { this.bubble(); this.nextBubble = t + 1.2 + Math.random() * 4.5; }
  }
  bubble(f0 = 380 + Math.random() * 500) {
    if (!this.ctx || !this.enabled) return; const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.16);
  }
  splash(strength = 1) {
    if (!this.ctx || !this.enabled) return; const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf(this.ctx, false);
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(2600, t); bp.frequency.exponentialRampToValueAtTime(700, t + 0.25); bp.Q.value = 1.2;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * strength, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    src.connect(bp).connect(g).connect(this.master); src.start(t, Math.random() * 2, 0.35);
    this.bubble(300); setTimeout(() => this.bubble(420), 90);
  }
  chime(good = true) {
    if (!this.ctx || !this.enabled) return; const t = this.ctx.currentTime;
    for (const [i, f] of (good ? [523, 659, 784] : [330, 262]).entries()) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.1); g.gain.exponentialRampToValueAtTime(0.07, t + i * 0.1 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.6); o.connect(g).connect(this.master); o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.7); }
  }
}
export const audio = new Ambience();
