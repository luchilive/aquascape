// Petits effets 3D déclenchés par les événements du moteur (manger, mordre) : bulles qui partent de la bouche du poisson.
import * as THREE from 'three';

const MAX = 120;
export function makeEffets(root: THREE.Object3D, getWaterY: () => number) {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3);
  const vy = new Float32Array(MAX), ph = new Float32Array(MAX), life = new Float32Array(MAX), tint = new Float32Array(MAX * 3);
  let n = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setDrawRange(0, 0);
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!;
  cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(16, 16, 11, 0, 6.2832); cx.stroke();
  const gr = cx.createRadialGradient(12, 12, 1, 12, 12, 6); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: true, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 8; root.add(pts);

  /** Lâche `k` bulles à une position monde ; `warm` : teinte rosée (morsure). */
  function puff(x: number, y: number, z: number, k: number, warm = false) {
    for (let i = 0; i < k && n < MAX; i++, n++) {
      pos[n * 3] = x + (Math.random() - 0.5) * 0.8; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z + (Math.random() - 0.5) * 0.8;
      vy[n] = 6 + Math.random() * 8; ph[n] = Math.random() * 6; life[n] = 1;
      tint[n * 3] = warm ? 1 : 0.8; tint[n * 3 + 1] = warm ? 0.55 : 0.95; tint[n * 3 + 2] = warm ? 0.5 : 1;
    }
  }
  function update(dt: number) {
    const wy = getWaterY();
    for (let i = n - 1; i >= 0; i--) {
      life[i] -= dt * 0.55; pos[i * 3 + 1] += vy[i] * dt; pos[i * 3] += Math.sin(ph[i] + life[i] * 9) * 1.6 * dt;
      if (life[i] <= 0 || (wy > 0 && pos[i * 3 + 1] >= wy - 0.3)) { // fin de vie : on recopie le dernier à sa place
        const l = n - 1; if (i !== l) { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = pos[l * 3 + c]; tint[i * 3 + c] = tint[l * 3 + c]; } vy[i] = vy[l]; ph[i] = ph[l]; life[i] = life[l]; }
        n--; continue;
      }
    }
    for (let i = 0; i < n; i++) { const a = Math.min(1, life[i] * 1.4) * 0.8; col[i * 3] = tint[i * 3] * a; col[i * 3 + 1] = tint[i * 3 + 1] * a; col[i * 3 + 2] = tint[i * 3 + 2] * a; }
    geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  return { puff, update, get count() { return n; } };
}
