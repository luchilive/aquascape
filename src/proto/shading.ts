import * as THREE from 'three';

/** Uniformes partagés par tous les matériaux sous l'eau. */
export const U = {
  uTime: { value: 0 },
  uCaustic: { value: 1 },       // intensité des caustiques (0 la nuit)
  uWaterY: { value: 50 },       // hauteur de la surface
  uTint: { value: new THREE.Color('#0f6f78') },
  uTank: { value: new THREE.Vector3(100, 50, 50) },
  uFogDen: { value: 0.012 },
  uFogCol: { value: new THREE.Color('#0b5560') },
};

const CAUSTIC = /* glsl */`
float caustic(vec2 uv, float t){
  vec2 p = mod(uv*6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; const float inten = .005;
  for (int n=0;n<4;n++){ float tt = t*(1.0-(3.5/float(n+1))); i = p + vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x));
    c += 1.0/length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0);
}`;

export type Patch = { sway?: 'blade' | 'fish'; caustics?: boolean; extraVert?: string; fogScale?: number; variation?: boolean; sat?: number };

/** Ajoute caustiques, atténuation par la profondeur et animation de sommets à un matériau PBR. */
export function patch(mat: THREE.Material, o: Patch = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); if (mat.userData.fishU) Object.assign(sh.uniforms, mat.userData.fishU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec3 uTank;
        varying vec3 vWP; varying vec3 vWN;
        ${o.sway === 'blade' ? 'attribute float aSway; attribute float aPhase;' : ''}
        ${o.sway === 'fish' ? `attribute float aFin; attribute float aType; attribute float aSide;
          uniform float uL; uniform float uSwim; uniform float uPhase; uniform float uOmega;` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.sway === 'blade' ? `{
          float w = aSway*aSway;
          float s1 = sin(uTime*0.9 + aPhase + position.x*0.04 + position.z*0.03);
          float s2 = sin(uTime*1.7 + aPhase*1.7 + position.y*0.05);
          transformed.x += w*(s1*1.7 + s2*0.5) * (0.6 + 0.4*aSway);
          transformed.z += w*(sin(uTime*0.7 + aPhase*1.3)*1.2 + s2*0.4);
        }` : ''}
        ${o.sway === 'fish' ? `{
          float n = (0.5*uL - position.x)/uL;                  // 0 museau → 1 pédoncule → >1 caudale
          float t = uTime*uOmega + uPhase;
          float amp = uSwim*uL*(0.012 + 0.11*pow(clamp(n,0.0,1.4), 2.0));
          float yaw = sin(t - n*3.4);
          transformed.z += amp*yaw;
          transformed.x -= amp*amp*0.0 ;
          if (aFin > 0.001) {
            float f = aFin;
            if (aType < 0.5)       transformed.z += f*f*uL*0.035*sin(t*0.9 - position.x*9.0/uL*3.0 + 1.0);               // dorsale : ondulation
            else if (aType < 1.5)  transformed.z += f*f*uL*0.035*sin(t*0.9 - position.x*9.0/uL*3.0 + 2.0);               // anale
            else if (aType < 2.5)  transformed.z += f*uL*0.03*sin(t*0.6 + 0.8) + aSide*f*uL*0.02*sin(t*0.5);            // pelviennes
            else if (aType < 3.5)  { float fl = 0.5 + 0.5*sin(t*1.6 + (aSide>0.0?0.0:1.2)); transformed.z += aSide*f*uL*0.11*fl; transformed.y += f*uL*0.02*sin(t*1.6); } // pectorales : battement indépendant
            else                   transformed.z += f*uL*0.05*sin(t*1.3 - n*5.0 + 0.5) * (0.5+uSwim);                  // caudale : voile
          }
        }` : ''}
        vWP = (modelMatrix*vec4(transformed,1.0)).xyz;
        vWN = normalize(mat3(modelMatrix)*objectNormal);`)
      ;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime; uniform float uCaustic; uniform float uWaterY; uniform vec3 uTint; uniform vec3 uTank; uniform float uFogDen; uniform vec3 uFogCol;
        ${o.variation ? 'uniform float uVarHue; uniform float uVarVal;' : ''}
        varying vec3 vWP; varying vec3 vWN;
        ${CAUSTIC}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${o.sat ? `diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), diffuseColor.rgb, ${o.sat.toFixed(3)});` : ''}
        ${o.variation ? `{
          #ifdef USE_ROUGHNESSMAP
          float vm = texture2D(roughnessMap, vRoughnessMapUv).a;
          #else
          float vm = 0.0;
          #endif
          // variation individuelle : rotation de teinte autour de l'axe des gris + léger changement de valeur, pondérés par le masque ORM-alpha
          float ca = cos(uVarHue*vm), sa = sin(uVarHue*vm);
          vec3 k = vec3(0.57735);
          vec3 c0 = diffuseColor.rgb;
          vec3 cr = c0*ca + cross(k, c0)*sa + k*dot(k, c0)*(1.0-ca);
          diffuseColor.rgb = max(cr, vec3(0.0)) * mix(1.0, uVarVal, vm);
        }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${o.caustics === false ? '' : `{
          float depth = max(0.0, uWaterY - vWP.y);
          float c = min(1.6, caustic(vWP.xz*0.012 + vec2(vWP.y*0.002), uTime*0.45) + 0.5*caustic(vWP.xz*0.021 + 3.1, uTime*0.62));
          float up = smoothstep(0.15, 0.85, normalize(vWN).y) * 0.85 + 0.15 * smoothstep(-0.2, 0.6, normalize(vWN).y);
          float fade = exp(-depth*0.016) * step(vWP.y, uWaterY);
          totalEmissiveRadiance += vec3(0.62,0.9,1.0) * c * uCaustic * up * fade * 0.22 * (0.25 + diffuseColor.rgb);
        }`}`)
      .replace('#include <fog_fragment>', `
        {
          float fr = clamp((uTank.z*0.5 - vWP.z)/max(0.001, cameraPosition.z - vWP.z), 0.0, 1.0);
          float wd = length(vWP - cameraPosition)*fr;
          float fogF = 1.0 - exp(-wd*uFogDen*${(o.fogScale ?? 1).toFixed(3)});
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogCol, clamp(fogF,0.0,0.92));
        }`);
    (mat as THREE.Material & { userData: { shader?: unknown } }).userData.shader = sh;
  };
  mat.customProgramCacheKey = () => `${o.sway ?? 'n'}-${o.caustics === false ? 0 : 1}-${o.fogScale ?? 1}-${o.variation ? 1 : 0}-${o.sat ?? 1}`;
  return mat;
}
