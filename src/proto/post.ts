import * as THREE from 'three';

export interface PixelMode { id: string; label: string; px: number; levels: number; dither: number; edge: number; aa: boolean }
export const MODES: PixelMode[] = [
  { id: 'natural', label: '3D naturelle', px: 1, levels: 0, dither: 0, edge: 0, aa: true },
  { id: 'fine', label: 'Pixel très fin', px: 2, levels: 96, dither: 0.2, edge: 0, aa: false },
  { id: 'cinema', label: 'Pixel cinéma', px: 3, levels: 40, dither: 0.5, edge: 0.18, aa: false },
  { id: 'strong', label: 'Pixel marqué', px: 5, levels: 18, dither: 0.8, edge: 0.4, aa: false },
];

/** Rendu hors écran à résolution réduite, puis passe finale : tonemapping, étalonnage, vignette, pixel/posterize/contours. */
export class Post {
  rt!: THREE.WebGLRenderTarget; mat: THREE.ShaderMaterial; quad: THREE.Mesh; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scene = new THREE.Scene();
  mode: PixelMode = MODES[0]; exposure = 1.0; scale = 1; w = 1; h = 1; day = 1;
  constructor(public r: THREE.WebGLRenderer) {
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uExp: { value: 1 }, uLevels: { value: 0 }, uDither: { value: 0 }, uEdge: { value: 0 }, uDay: { value: 1 }, uTime: { value: 0 }, uVig: { value: 0.35 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uExp; uniform float uLevels; uniform float uDither; uniform float uEdge; uniform float uDay; uniform float uTime; uniform float uVig; varying vec2 vUv;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
        float bayer(vec2 p){ p = mod(floor(p),4.0); float v = mod(p.x*1.0 + p.y*2.0 + mod(p.x,2.0)*0.0, 4.0); const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return m[int(p.y)*4+int(p.x)]/16.0; }
        float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          // halo léger (bloom bon marché) : moyenne de voisins lumineux
          vec2 px = 1.0/uRes; vec3 bl = vec3(0.0);
          for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) bl += max(texture2D(tDiffuse, vUv + vec2(float(i),float(j))*px*2.5).rgb - 1.0, 0.0);
          c += bl/25.0*0.9;
          if (uEdge > 0.0) { float l0 = lum(c); float e = 0.0; e = max(e, abs(l0 - lum(texture2D(tDiffuse, vUv+vec2(px.x,0.)).rgb))); e = max(e, abs(l0 - lum(texture2D(tDiffuse, vUv+vec2(0.,px.y)).rgb))); c *= 1.0 - clamp(e*3.0,0.0,1.0)*uEdge; }
          c *= uExp; c = aces(c);
          // étalonnage : ombres teintées bleu-vert, hautes lumières chaudes
          float l = lum(c); c = mix(c, c*vec3(0.92,1.02,1.06), 1.0-smoothstep(0.0,0.5,l)); c = mix(c, c*vec3(1.04,1.0,0.95), smoothstep(0.55,1.0,l)*uDay);
          c = pow(c, vec3(0.96));
          vec2 d = vUv-0.5; float vig = 1.0 - uVig*smoothstep(0.35,0.95,length(d*vec2(1.0,1.15))); c *= vig;
          if (uLevels > 0.0) { float b = bayer(floor(vUv*uRes))-0.5; c += b*uDither/uLevels; c = floor(c*uLevels+0.5)/uLevels; }
          gl_FragColor = linearToOutputTexel(vec4(c,1.0));
        }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.scene.add(this.quad);
  }
  setMode(m: PixelMode) { this.mode = m; this.resize(this.w, this.h); }
  resize(cssW: number, cssH: number) {
    this.w = cssW; this.h = cssH; const dpr = this.r.getPixelRatio(); const W = cssW * dpr, H = cssH * dpr;
    const m = this.mode; const px = m.px === 1 ? 1 / this.scale : Math.max(1, m.px * Math.max(1, H / 1080) * 0.9);
    const rw = Math.max(64, Math.floor(W / px)), rh = Math.max(64, Math.floor(H / px));
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, samples: m.aa ? 4 : 0, depthBuffer: true, minFilter: m.px === 1 ? THREE.LinearFilter : THREE.NearestFilter, magFilter: m.px === 1 ? THREE.LinearFilter : THREE.NearestFilter });
    this.mat.uniforms.tDiffuse.value = this.rt.texture; (this.mat.uniforms.uRes.value as THREE.Vector2).set(rw, rh);
    this.mat.uniforms.uLevels.value = m.levels; this.mat.uniforms.uDither.value = m.dither; this.mat.uniforms.uEdge.value = m.edge;
  }
  render(scene: THREE.Scene, cam: THREE.Camera, t: number) {
    this.mat.uniforms.uExp.value = this.exposure; this.mat.uniforms.uDay.value = this.day; this.mat.uniforms.uTime.value = t;
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, cam); this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
