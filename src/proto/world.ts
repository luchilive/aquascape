import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { U } from './shading';
import { patch } from './shading';
import { rng } from './util';

export interface World {
  scene: THREE.Scene; root: THREE.Group; key: THREE.DirectionalLight; hemi: THREE.HemisphereLight; surface: THREE.Mesh; rays: THREE.Mesh[]; motes: THREE.Points; bubbles: THREE.Points;
  cab: THREE.Mesh; desk: THREE.Mesh; bar: THREE.Mesh; barBody: THREE.Mesh; back: THREE.Mesh; wall: THREE.Mesh; setDay(k: number): void; setTint(hex: string | null, k: number): void; update(t: number, dt: number): void; setWaterY(y: number): void; setWet(on: boolean): void; dims: { L: number; H: number; D: number };
}

const FOGCOMMON = /* glsl */`
uniform float uFogDen; uniform vec3 uFogCol; uniform vec3 uTank; varying vec3 vWP;
vec3 uwFog(vec3 c){ float fr = clamp((uTank.z*0.5 - vWP.z)/max(0.001, cameraPosition.z - vWP.z), 0.0, 1.0); float wd = length(vWP-cameraPosition)*fr; return mix(c, uFogCol, clamp(1.0-exp(-wd*uFogDen),0.0,0.92)); }`;

export function buildWorld(renderer: THREE.WebGLRenderer, L: number, H: number, D: number, waterY: number): World {
  const scene = new THREE.Scene(); const root = new THREE.Group(); scene.add(root);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  U.uTank.value.set(L, H, D); U.uWaterY.value = waterY;

  // Lumière principale : barre LED (ombres douces) + hémisphérique
  const key = new THREE.DirectionalLight('#fff3e0', 3.2); key.position.set(-L * 0.15, H * 3.2, D * 0.55); key.target.position.set(0, 0, -D * 0.1); root.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); const sc = key.shadow.camera; sc.left = -L * 0.62; sc.right = L * 0.62; sc.top = D * 1.6; sc.bottom = -D * 1.6; sc.near = H * 1.2; sc.far = H * 6;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.35; key.shadow.radius = 5; key.shadow.blurSamples = 16;
  const hemi = new THREE.HemisphereLight('#bfeaf0', '#3a2a1c', 0.7); root.add(hemi);
  const fill = new THREE.DirectionalLight('#7fbfd0', 0.5); fill.position.set(L, H * 0.5, D * 2); root.add(fill);

  // Verre, silicone, meuble
  const gt = 0.9; const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cfeeee', roughness: 0.03, metalness: 0, transmission: 0, transparent: true, opacity: 0.07, envMapIntensity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const glass = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat); m.position.set(x, y, z); m.renderOrder = 5; m.userData.glass = true; root.add(m); return m; };
  glass(L + gt * 2, H + 2, gt, 0, H / 2, D / 2 + gt / 2); glass(gt, H + 2, D, -L / 2 - gt / 2, H / 2, 0); glass(gt, H + 2, D, L / 2 + gt / 2, H / 2, 0); glass(L + gt * 2, gt, D + gt * 2, 0, -gt / 2, 0);
  const sil = new THREE.MeshStandardMaterial({ color: '#0a0c0e', roughness: 0.4 });
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, H, 0.6), sil); m.position.set(sx * (L / 2 + 0.2), H / 2, D / 2 + 0.2); m.userData.glass = true; root.add(m); }
  const rim = new THREE.MeshStandardMaterial({ color: '#07090b', roughness: 0.5, metalness: 0.6 });
  for (const [w, d, x, z] of [[L + 4, 3, 0, D / 2 + 1.5], [L + 4, 3, 0, -D / 2 - 1.5], [3, D + 4, -L / 2 - 1.5, 0], [3, D + 4, L / 2 + 1.5, 0]] as number[][]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, d), rim); m.position.set(x, H + 1, z); m.userData.glass = true; root.add(m); }
  const wood = new THREE.MeshStandardMaterial({ color: '#2b1f17', roughness: 0.55, metalness: 0.05 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(L + 8, 72, D + 8), wood); cab.position.set(0, -36 - 1.2, 0); cab.castShadow = true; cab.receiveShadow = true; root.add(cab);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), new THREE.MeshStandardMaterial({ color: '#15110d', roughness: 0.85 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -72.5; desk.receiveShadow = true; root.add(desk);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(900, 520), new THREE.MeshStandardMaterial({ color: '#12171b', roughness: 0.95 })); wall.position.set(0, 160, -D / 2 - 60); wall.receiveShadow = true; root.add(wall);
  // barre LED au-dessus
  const barMat = new THREE.MeshStandardMaterial({ color: '#e8f0f4', emissive: '#fff2dd', emissiveIntensity: 3, roughness: 0.4 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(L * 0.86, 2.2, 5), barMat); bar.position.set(0, H + 6.5, D * 0.12); bar.userData.glass = true; root.add(bar);
  const barBody = new THREE.Mesh(new THREE.BoxGeometry(L * 0.9, 1.4, 7), rim); barBody.position.set(0, H + 8, D * 0.12); barBody.userData.glass = true; root.add(barBody);

  // Fond intérieur (dégradé peint)
  const backMat = new THREE.ShaderMaterial({ uniforms: { ...U, uDay: { value: 1 } }, vertexShader: 'varying vec3 vWP; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${FOGCOMMON} uniform float uDay; uniform float uTime; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 top = mix(vec3(0.02,0.07,0.12), vec3(0.10,0.42,0.48), uDay); vec3 bot = mix(vec3(0.005,0.02,0.04), vec3(0.01,0.07,0.11), uDay);
        vec3 c = mix(bot, top, pow(vUv.y,0.8)); c += (h(vUv*800.0)-0.5)*0.012; c *= 0.8 + 0.3*smoothstep(0.0,0.5,0.5-abs(vUv.x-0.5));
        gl_FragColor = vec4(uwFog(c)*1.0,1.0); }` });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(L, H), backMat); back.position.set(0, H / 2, -D / 2); root.add(back);

  // Surface de l'eau
  const surfMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...U, uDay: { value: 1 } },
    vertexShader: 'varying vec3 vWP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime; uniform float uDay; uniform vec3 uFogCol; varying vec3 vWP;
      vec3 nrm(vec2 p){ float t=uTime; vec2 g=vec2(0.0);
        g += vec2(cos(p.x*0.21+t*0.9), cos(p.y*0.17-t*0.7))*0.05; g += vec2(cos(p.x*0.53+p.y*0.3-t*1.3), cos(p.y*0.47-p.x*0.2+t*1.1))*0.03; g += vec2(cos(p.x*1.1-t*1.9+p.y*0.6), cos(p.y*1.3+t*1.7))*0.012;
        return normalize(vec3(-g.x,1.0,-g.y)); }
      void main(){ vec3 N = nrm(vWP.xz); vec3 V = normalize(cameraPosition - vWP); bool below = cameraPosition.y < vWP.y; if(below) N = -N;
        float cosT = clamp(dot(N,V),0.0,1.0); float fres = pow(1.0-cosT, below?2.2:4.0)*0.9+0.04;
        vec3 sky = mix(vec3(0.02,0.04,0.07), vec3(0.75,0.9,0.95), uDay);
        vec3 col = below ? mix(uFogCol*1.1, sky*0.9, fres) : sky*fres;
        float spec = pow(max(dot(reflect(-normalize(vec3(-0.15,3.2,0.55)),N),V),0.0), 120.0)*uDay*(below?0.0:1.5);
        float a = below ? clamp(0.15+fres*1.1,0.0,0.92) : clamp(fres*0.8+spec,0.0,0.7);
        gl_FragColor = vec4(col + spec, a); }` });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(L, D, 1, 1), surfMat); surface.rotation.x = -Math.PI / 2; surface.position.y = waterY; surface.renderOrder = 6; root.add(surface);
  // ménisque + trait de niveau le long du verre est suggéré par la surface elle-même

  // Rayons de lumière
  const rays: THREE.Mesh[] = []; const rr = rng(21);
  const rayMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, uInt: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vWP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${FOGCOMMON} uniform float uTime; uniform float uInt; varying vec2 vUv;
      void main(){ float x = vUv.x; float edge = smoothstep(0.0,0.35,x)*smoothstep(1.0,0.65,x); float vert = pow(vUv.y,1.6);
        float sh = 0.55 + 0.45*sin(uTime*0.6 + vUv.x*9.0 + vWP.x*0.05) * sin(uTime*0.37 + vWP.x*0.11);
        float a = edge*vert*sh*0.2*uInt; vec3 c = uwFog(vec3(0.7,0.95,1.0)); gl_FragColor = vec4(c*a, a); }` });
  for (let i = 0; i < 7; i++) {
    const w = L * (0.07 + rr() * 0.09); const g = new THREE.PlaneGeometry(w, waterY * 1.05, 1, 1); g.translate(0, -waterY * 0.525, 0);
    const m = new THREE.Mesh(g, rayMat); m.position.set(-L * 0.45 + (i + rr() * 0.6) * (L * 0.9 / 7), waterY, -D * 0.1 + (rr() - 0.5) * D * 0.4); m.rotation.z = 0.1 + rr() * 0.12; m.rotation.y = (rr() - 0.5) * 0.7; m.renderOrder = 4; root.add(m); rays.push(m);
  }

  // Particules en suspension
  const N = 900; const pp = new Float32Array(N * 3), ps = new Float32Array(N), pph = new Float32Array(N);
  for (let i = 0; i < N; i++) { pp[i * 3] = (rr() - 0.5) * L; pp[i * 3 + 1] = rr() * waterY; pp[i * 3 + 2] = (rr() - 0.5) * D; ps[i] = 0.3 + rr() * 0.9; pph[i] = rr() * 6.28; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); mg.setAttribute('aS', new THREE.BufferAttribute(ps, 1)); mg.setAttribute('aP', new THREE.BufferAttribute(pph, 1));
  const moteMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 }, uInt: { value: 1 } },
    vertexShader: `uniform float uTime; uniform float uPx; uniform vec3 uTank; uniform float uWaterY; attribute float aS; attribute float aP; varying float vA; varying vec3 vWP;
      void main(){ vec3 p = position; p.x += sin(uTime*0.12 + aP)*3.0; p.y += sin(uTime*0.08 + aP*2.0)*2.0 - mod(uTime*0.15*aS + aP*3.0, uWaterY) * 0.0; p.z += cos(uTime*0.1 + aP*1.4)*3.0;
        vWP = (modelMatrix*vec4(p,1.)).xyz; vec4 mv = viewMatrix*vec4(vWP,1.); gl_Position = projectionMatrix*mv; gl_PointSize = aS*uPx*320.0/(-mv.z);
        vA = (0.25+0.5*aS)*smoothstep(0.0,18.0,uWaterY - p.y)*(0.6+0.4*sin(uTime*0.8+aP*5.0)); }`,
    fragmentShader: `${FOGCOMMON} uniform float uInt; varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float a = smoothstep(0.5,0.0,d)*vA*uInt; gl_FragColor = vec4(uwFog(vec3(0.75,0.95,1.0))*a, a); }` });
  const motes = new THREE.Points(mg, moteMat); motes.frustumCulled = false; motes.renderOrder = 3; root.add(motes);

  // Bulles (pierre à air, côté droit)
  const NB = 60; const bp = new Float32Array(NB * 3), bs = new Float32Array(NB), bph = new Float32Array(NB);
  for (let i = 0; i < NB; i++) { bs[i] = 0.5 + rr(); bph[i] = rr(); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aS', new THREE.BufferAttribute(bs, 1)); bg.setAttribute('aP', new THREE.BufferAttribute(bph, 1));
  const bubMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uX: { value: L * 0.42 }, uZ: { value: -D * 0.15 }, uPx: { value: 1 } },
    vertexShader: `uniform float uTime; uniform float uX; uniform float uZ; uniform float uWaterY; uniform float uPx; attribute float aS; attribute float aP; varying float vA; varying vec3 vWP;
      void main(){ float ph = fract(uTime*(0.12+0.05*aS) + aP); float y = 2.0 + ph*(uWaterY-2.0); vec3 p = vec3(uX + sin(ph*18.0+aP*30.0)*1.2*ph + (aP-0.5)*2.0, y, uZ + cos(ph*14.0+aP*20.0)*1.0*ph);
        vWP = (modelMatrix*vec4(p,1.)).xyz; vec4 mv = viewMatrix*vec4(vWP,1.); gl_Position = projectionMatrix*mv; gl_PointSize = aS*(0.9+ph*0.9)*uPx*520.0/(-mv.z); vA = 1.0-smoothstep(0.92,1.0,ph); }`,
    fragmentShader: `${FOGCOMMON} varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c)*2.0; if(d>1.0) discard; float ring = smoothstep(0.65,0.95,d)*(1.0-smoothstep(0.95,1.0,d)); float hl = smoothstep(0.35,0.0,length(c-vec2(-0.18,-0.2)))*0.9; float a = (ring*0.55+hl+0.06)*vA; gl_FragColor = vec4(uwFog(vec3(0.85,0.97,1.0)), a); }` });
  const bubbles = new THREE.Points(bg, bubMat); bubbles.frustumCulled = false; bubbles.renderOrder = 7; root.add(bubbles);
  // pierre à air
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 1.2, 14), new THREE.MeshStandardMaterial({ color: '#5b5f63', roughness: 0.9 })); stone.position.set(L * 0.42, 3.4, -D * 0.15); root.add(stone);

  const dayCol = new THREE.Color('#0f6f7c'), nightCol = new THREE.Color('#031624');
  let wet = true;
  const world: World = { scene, root, key, hemi, surface, rays, motes, bubbles, cab, desk, bar, barBody, back, wall, dims: { L, H, D },
    // Bac vide : ni fond bleu, ni surface, ni rayons, ni particules, ni voile d'eau (la scène montre le verre et le meuble secs).
    setWet(on) { wet = on; back.visible = surface.visible = on; for (const r of rays) r.visible = on; motes.visible = bubbles.visible = on; if (!on) U.uFogDen.value = 0; },
    setWaterY(y) { U.uWaterY.value = y; surface.position.y = y; },
    /** Teinte d'une rampe haut de gamme (couleur selon l'heure) ; `null` = lumière classique inchangée. À appeler après setDay. */
    setTint(hex, k) { fill.color.set('#7fbfd0'); hemi.color.set('#bfeaf0'); barMat.emissive.set('#fff2dd'); if (!hex) return; const c = new THREE.Color(hex); key.color.lerp(c, 0.85); barMat.emissive.copy(c); fill.color.lerp(c, 0.35); hemi.color.lerp(c, 0.25); void k; },
    setDay(k: number) {
      key.intensity = 0.35 + 3.0 * k; key.color.set('#8fb2ff').lerp(new THREE.Color('#fff1dc'), Math.pow(k, 0.6)); hemi.intensity = 0.12 + 0.6 * k; fill.intensity = 0.08 + 0.45 * k;
      scene.environmentIntensity = 0.10 + 0.28 * k; U.uCaustic.value = 0.05 + 0.95 * k; (barMat.emissiveIntensity) = 0.15 + 2.85 * k;
      U.uFogCol.value.copy(nightCol).lerp(dayCol, k); U.uFogDen.value = wet ? 0.0075 - 0.0035 * k : 0;
      (rayMat.uniforms.uInt as { value: number }).value = 0.12 + 0.88 * k; (backMat.uniforms.uDay as { value: number }).value = k; (surfMat.uniforms.uDay as { value: number }).value = k;
      (moteMat.uniforms.uInt as { value: number }).value = 0.35 + 0.65 * k;
    },
    update(t) { U.uTime.value = t; } };
  void patch;
  return world;
}
