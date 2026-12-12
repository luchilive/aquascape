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
function attachHard(material: THREE.MeshStandardMaterial, visual: Record<string, number> = {}) {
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

/* Coraux mous (lot Sarcophyton / Xenia / Zoanthus de Codex) : branche « soft » de shader.mjs, copiée telle quelle hors typage. Repli sur le shader dur si l'id n'est pas mou. */
function attachSoft(material: THREE.MeshStandardMaterial, visual: Record<string, number> = {}){
 const meta=(material.userData.aquascape||{}) as Record<string, any>;if(meta.lpsCoralKind)return attachLps(material,visual);const id=meta.softCoralKind||material.name.replace('_pbr',''),kind=({sarcophyton:1,xenia:2,zoanthus:3} as Record<string, number>)[id];if(!kind)return attachHard(material,visual);
 const state: Record<string, number>={polypOpen:1,bleach:0,tissueLoss:0,flow:.3,time:0,variation:0,fade:1,fadeSide:0,pulse:kind===2?1:0,featherCutout:meta.featherCutout?1:0,kind,heightCm:meta.heightCm||10,swayCm:meta.swayCm||.4,...visual},u: Record<string, { value: number }>={};for(const[k,v]of Object.entries(state))u[k]={value:v};material.vertexColors=true;material.userData.coralUniforms=u;
 material.onBeforeCompile=(shader: any)=>{
  for(const[k,v]of Object.entries(u))shader.uniforms['uCoral_'+k]=v;
  const common=`
attribute vec3 _polyp_delta;
varying vec3 vCoralMask;
varying vec4 vCoralVisual;
varying float vCoralVariation;
uniform float uCoral_polypOpen,uCoral_bleach,uCoral_tissueLoss,uCoral_flow,uCoral_time,uCoral_variation,uCoral_kind,uCoral_heightCm,uCoral_swayCm,uCoral_pulse;
#ifdef USE_INSTANCING
attribute vec4 coralVisual;
attribute float coralVariation;
#endif
float softLiving(float b,float loss){if(loss<0.00001)return 1.0;if(loss>0.99999)return 0.0;return 1.0-smoothstep(1.0-loss-0.006,1.0-loss+0.006,b);}
`;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>'+common);
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vCoralMask=color.rgb;
#ifdef USE_INSTANCING
vCoralVisual=coralVisual;vCoralVariation=coralVariation;
#else
vCoralVisual=vec4(uCoral_polypOpen,uCoral_bleach,uCoral_tissueLoss,uCoral_flow);vCoralVariation=uCoral_variation;
#endif
float anchor=vCoralMask.b;
#ifdef USE_COLOR_ALPHA
anchor=color.a;
#endif
float phase=6.28318530718*fract(anchor*17.37);
float pulsing=0.5-0.5*cos(uCoral_time*3.14159265359+phase);
float pulseFactor=(uCoral_kind>1.5&&uCoral_kind<2.5)?mix(1.0,pulsing,uCoral_pulse):1.0;
float opening=clamp(vCoralVisual.x,0.0,1.0)*pulseFactor*(1.0-0.18*vCoralVisual.y)*softLiving(anchor,vCoralVisual.z);
transformed+=_polyp_delta*(opening-1.0)*vCoralMask.g;
if(uCoral_kind<1.5){float capOpen=clamp(vCoralVisual.x*(1.0-0.18*vCoralVisual.y)*(1.0-0.55*vCoralVisual.z),0.0,1.0);transformed*=vec3(mix(0.66,1.0,capOpen),mix(0.78,1.0,capOpen),mix(0.66,1.0,capOpen));}
// Positive affine collapse: no cream skeleton. Tissue fades to matte grey below.
transformed*=vec3(1.0-0.04*vCoralVisual.z,1.0-0.42*vCoralVisual.z,1.0-0.04*vCoralVisual.z);
// R=B in the files. R/B=1, including on retractile masses after local closure.
// This makes the current a single affine shear of every triangle, not separate oscillators.
float weight=vCoralMask.b>0.000001?vCoralMask.r/vCoralMask.b:1.0;
float amplitude=uCoral_swayCm*vCoralVisual.w*(1.0-0.8*vCoralVisual.z);
float sy=transformed.y/max(uCoral_heightCm,0.001);
transformed.x+=amplitude*sy*sin(uCoral_time*3.14159265359)*weight;
transformed.z+=amplitude*sy*0.65*cos(uCoral_time*3.14159265359)*weight;
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCoralMask;varying vec4 vCoralVisual;varying float vCoralVariation;
uniform float uCoral_fade,uCoral_fadeSide,uCoral_kind,uCoral_featherCutout;
float softLiving(float b,float loss){if(loss<0.00001)return 1.0;if(loss>0.99999)return 0.0;return 1.0-smoothstep(1.0-loss-0.006,1.0-loss+0.006,b);}
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`// Analytic pinnule cutouts on cambered double-row fronds. Material remains
// OPAQUE, base alpha stays 1; no blending, extra texture or extra draw call.
if(uCoral_featherCutout>0.5&&uCoral_kind>1.5&&uCoral_kind<2.5&&vCoralMask.g>0.5&&vMapUv.x>0.35&&vMapUv.x<0.65){
 float across=abs((vMapUv.x-0.5)/0.145);float along=(vMapUv.y-0.06)/0.88;
 float rib=abs(fract(along*20.0-across*0.65)-0.5);float width=mix(0.36,0.14,clamp(across,0.0,1.0));
 if(across>0.075&&rib>width)discard;
}
float living=softLiving(vCoralMask.b,vCoralVisual.z);
float variationMask=texture2D(roughnessMap,vRoughnessMapUv).a;
vec3 tissueColor=diffuseColor.rgb+vec3(-0.2,0.38,0.12)*vCoralVariation*variationMask;
if(uCoral_kind>2.5){float folded=smoothstep(0.08,0.85,vCoralVisual.x);tissueColor=mix(tissueColor,mix(vec3(0.052,0.023,0.012),tissueColor,folded),vCoralMask.g);}
float bleach=pow(clamp(vCoralVisual.y,0.0,1.0),1.5);float grey=dot(tissueColor,vec3(0.2126,0.7152,0.0722));
tissueColor=mix(tissueColor,vec3(grey),bleach*0.85);tissueColor=mix(tissueColor,vec3(0.57,0.53,0.46),bleach*0.64);
vec3 necrotic=vec3(0.055,0.050,0.046)*(0.86+0.14*texture2D(roughnessMap,vRoughnessMapUv).r);
diffuseColor.rgb=mix(necrotic,tissueColor,living);
float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
if(uCoral_fadeSide<0.5){if(noise>uCoral_fade)discard;}else{if(noise<1.0-uCoral_fade)discard;}
`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=mix(0.94,roughnessFactor,softLiving(vCoralMask.b,vCoralVisual.z));`);
 };
 material.customProgramCacheKey=()=> 'aquascape-soft-corals-v3';material.needsUpdate=true;return{set(values: Record<string, number>){for(const[k,v]of Object.entries(values))if(u[k])u[k].value=v;},uniforms:u};
}

/* Coraux durs « LPS » (lot Euphyllia / Goniopora / Tubastraea de Codex) : hook de référence shader-lps.mjs, copié hors typage ; choisi par `lpsCoralKind` dans les extras du matériau, clé de cache distincte. */
function attachLps(material: THREE.MeshStandardMaterial, visual: Record<string, number> = {}){

 const meta=(material.userData.aquascape||{}) as Record<string, any>,id=meta.lpsCoralKind;if(!id)throw Error('LPS metadata missing');const state: Record<string, any>={polypOpen:1,bleach:0,tissueLoss:0,flow:.3,time:0,variation:0,fade:1,fadeSide:0,heightCm:meta.heightCm,swayCm:meta.swayCm,photosynthetic:id==='tubastraea'?0:1,...visual},u: Record<string, { value: number }>=Object.fromEntries(Object.entries(state).map(([k,v])=>[k,{value:v as number}]));material.vertexColors=true;
 material.onBeforeCompile=(shader: any)=>{for(const[k,v]of Object.entries(u))shader.uniforms['uLps_'+k]=v;
 shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 _polyp_delta;varying vec3 vLpsMask;varying vec4 vLpsVisual;varying float vLpsVariation;
uniform float uLps_polypOpen,uLps_bleach,uLps_tissueLoss,uLps_flow,uLps_time,uLps_heightCm,uLps_swayCm,uLps_variation,uLps_photosynthetic;
#ifdef USE_INSTANCING
attribute vec4 coralVisual;attribute float coralVariation;
#endif
`);
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vLpsMask=color.rgb;
#ifdef USE_INSTANCING
vLpsVisual=coralVisual;vLpsVariation=coralVariation;
#else
vLpsVisual=vec4(uLps_polypOpen,uLps_bleach,uLps_tissueLoss,uLps_flow);vLpsVariation=uLps_variation;
#endif
float anchor=color.a;float loss=vLpsVisual.z;float alive=1.0-smoothstep(1.0-loss-.005,1.0-loss+.005,anchor);if(loss<.00001)alive=1.0;if(loss>.99999)alive=0.0;
float opening=clamp(vLpsVisual.x,0.0,1.0)*(1.0-.12*vLpsVisual.y*uLps_photosynthetic)*alive;
transformed+=_polyp_delta*(opening-1.0)*vLpsMask.g;
float flex=max(0.0,transformed.y-anchor*uLps_heightCm)/max(1.0,uLps_heightCm);
float weight=vLpsMask.b>.000001?vLpsMask.r/vLpsMask.b:0.0;float phase=6.2831853*fract(anchor*11.37);transformed.x+=uLps_swayCm*vLpsVisual.w*flex*sin(uLps_time*1.5707963+phase)*weight;transformed.z+=uLps_swayCm*.6*vLpsVisual.w*flex*cos(uLps_time*1.5707963+phase)*weight;
`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vLpsMask;varying vec4 vLpsVisual;varying float vLpsVariation;
uniform float uLps_photosynthetic,uLps_fade,uLps_fadeSide;
`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`float loss=vLpsVisual.z;float alive=1.0-smoothstep(1.0-loss-.005,1.0-loss+.005,vLpsMask.b);if(loss<.00001)alive=1.0;if(loss>.99999)alive=0.0;
float mask=texture2D(roughnessMap,vRoughnessMapUv).a;vec3 tissue=diffuseColor.rgb+vLpsVariation*mask*vec3(-.12,.25,.07);
float bleach=pow(clamp(vLpsVisual.y,0.0,1.0),1.5)*uLps_photosynthetic;float grey=dot(tissue,vec3(.2126,.7152,.0722));tissue=mix(tissue,vec3(grey),bleach*.8);tissue=mix(tissue,vec3(.66,.62,.52),bleach*.6);
vec3 skeleton=vec3(.55,.48,.35)*(.85+.15*texture2D(roughnessMap,vRoughnessMapUv).r);diffuseColor.rgb=mix(skeleton,tissue,alive);
float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(uLps_fadeSide<.5){if(noise>uLps_fade)discard;}else{if(noise<1.0-uLps_fade)discard;}
`);
 };
 material.customProgramCacheKey=()=> 'aquascape-lps-v1';material.needsUpdate=true;return{uniforms:u,set(values: Record<string, number>){for(const[k,v]of Object.entries(values))if(u[k])u[k].value=v;}};

}

export function attachCoralShader(material: THREE.MeshStandardMaterial, visual: Record<string, number> = {}) { return attachSoft(material, visual); }
