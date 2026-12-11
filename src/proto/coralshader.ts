import * as THREE from 'three';
/* eslint-disable */
// Shader de corail livré par Codex (lot Montipora/Acropora, `shader-reference.mjs`), copié tel quel hors typage.
// Les couleurs de sommet portent des MASQUES (R courant, G polype, B hauteur), pas l'albédo : ce hook remplace la multiplication standard.
/** Reference shader used unchanged by the control gallery. Three.js r187.
 * COLOR_0 holds data, NOT albedo. Default glTF viewers therefore do not show
 * the intended appearance until this hook is installed.
 * _POLYP_DELTA -> GLTFLoader geometry.attributes._polyp_delta (vec3 cm).
 * RGB masks: R flexible polyp sway, G polyp, B normalized Y height.
 * Skeleton stays rigid (R=G=delta=0). Displacement occurs before instancing.
 * ORM alpha is hue-variation mask; base alpha remains opacity (opaque here).
 */
export function attachCoralShader(material: THREE.MeshStandardMaterial, visual: Record<string, number> = {}) {
 const state={polypOpen:1,bleach:0,tissueLoss:0,flow:.3,time:0,variation:0,fade:1,fadeSide:0,...visual};
 const u: Record<string, { value: number }> = {};for(const [k,v]of Object.entries(state))u[k]={value:v};
 material.vertexColors=true;material.userData.coralUniforms=u;
 material.onBeforeCompile=(shader: any)=>{
  for(const [k,v]of Object.entries(u))shader.uniforms['uCoral_'+k]=v;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 _polyp_delta;
varying vec3 vCoralMask;
varying vec4 vCoralVisual;
varying float vCoralVariation;
uniform float uCoral_polypOpen, uCoral_bleach, uCoral_tissueLoss, uCoral_flow, uCoral_time, uCoral_variation;
#ifdef USE_INSTANCING
attribute vec4 coralVisual; // polypOpen, bleach, tissueLoss, flow, all 0..1
attribute float coralVariation; // signed hue amount, recommended -0.04..0.04
#endif
float coralLiving(float b, float loss) { if(loss<0.00001)return 1.0;if(loss>0.99999)return 0.0;return 1.0-smoothstep(1.0-loss-0.006,1.0-loss+0.006,b); }
`);
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vCoralMask=color.rgb;
#ifdef USE_INSTANCING
vCoralVisual=coralVisual;vCoralVariation=coralVariation;
#else
vCoralVisual=vec4(uCoral_polypOpen,uCoral_bleach,uCoral_tissueLoss,uCoral_flow);vCoralVariation=uCoral_variation;
#endif
float alive=coralLiving(vCoralMask.b,vCoralVisual.z);
float opening=clamp(vCoralVisual.x,0.0,1.0)*alive;
transformed += _polyp_delta*(opening-1.0)*vCoralMask.g;
float phase=position.x*5.7+position.z*3.1+uCoral_time*2.09439510239;
transformed += vec3(sin(phase),0.18*cos(phase+0.7),cos(phase+1.3))*0.16*vCoralMask.r*vCoralVisual.w*opening;
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCoralMask;
varying vec4 vCoralVisual;
varying float vCoralVariation;
uniform float uCoral_fade, uCoral_fadeSide;
float coralLiving(float b,float loss) {if(loss<0.00001)return 1.0;if(loss>0.99999)return 0.0;return 1.0-smoothstep(1.0-loss-0.006,1.0-loss+0.006,b);}
`);
  // Deliberately suppress the stock color multiplication: RGB carries masks.
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`float tissue=coralLiving(vCoralMask.b,vCoralVisual.z);
float variationMask=texture2D(roughnessMap,vRoughnessMapUv).a;
vec3 tissueColor=diffuseColor.rgb;
tissueColor+=vec3(-0.2,0.38,0.12)*vCoralVariation*variationMask;
float bleach=pow(clamp(vCoralVisual.y,0.0,1.0),1.6);
float grey=dot(tissueColor,vec3(0.2126,0.7152,0.0722));
tissueColor=mix(tissueColor,vec3(grey),bleach*0.72);
tissueColor=mix(tissueColor,vec3(0.78,0.765,0.71),bleach*0.9);
// Original normal map and geometric calices remain on exposed aragonite.
vec3 skeletonColor=vec3(0.72,0.695,0.625);
diffuseColor.rgb=mix(skeletonColor,tissueColor,tissue);
float screenNoise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
if(uCoral_fadeSide<0.5){if(screenNoise>uCoral_fade)discard;}else{if(screenNoise<1.0-uCoral_fade)discard;}
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(0.91,roughnessFactor,coralLiving(vCoralMask.b,vCoralVisual.z));`);
 };
 material.customProgramCacheKey=()=> 'aquascape-coral-masks-2';material.needsUpdate=true;
 return {set(values: Record<string, number>){for(const [k,v]of Object.entries(values))if(u[k])u[k].value=v;},uniforms:u};
}
/** Host chooses at most two stages and renders opaque dithered fades.
 * One draw at rest, two during a stage transition. No CPU vertex update.
 * This is a visual crossfade, not continuous biological growth topology.
 */
export function growthStages(growth: number){const g=Math.min(1,Math.max(0,growth)),x=g*2,i=Math.min(1,Math.floor(x)),f=x-i,names=['young','mature','dense'];return [{stage:names[i],weight:1-f,fadeSide:0},{stage:names[i+1],weight:f,fadeSide:1}].filter((x)=>x.weight>0);}
