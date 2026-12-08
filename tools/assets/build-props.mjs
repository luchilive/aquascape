import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import sharp from 'sharp';
import { pixelTools, packFrames } from './pixels.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const scratch=resolve(root,'.asset-build/props'), qa=resolve(root,'.asset-build/qa'), dest=resolve(root,'public/assets/sprites');
await Promise.all([scratch,qa,dest].map(p=>mkdir(p,{recursive:true})));
const source=stripTypeScriptTypes(await readFile(resolve(root,'src/data/materials.ts'),'utf8'));
const {HARDSCAPE}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const palette=JSON.parse(await readFile(resolve(root,'tools/assets/palette.json'),'utf8'));
const {png8,indexed}=pixelTools(palette);
const families={
  dragon:[0,20,28,29,52,53,54,55], limestone:[0,20,21,22,23,52,53,54,55,6,7],
  seiryu:[0,1,2,3,48,49,50,51,6,7], lava:[0,1,20,24,48,49,50,52],
  slate:[0,1,2,3,48,49,50,51], liverock:[0,20,22,23,52,53,54,55,60,61,62,63],
  dryrock:[0,20,21,22,23,52,53,54,55,6,7],
  mopani:[0,20,21,22,23,52,53,54,55,56,57,58,59],
  mangrove:[0,20,21,22,23,52,53,54,55,56,57,58,59],
  driftwood:[0,20,21,22,23,52,53,54,55,56,57,58,59]
};
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7)||'';
if(only)for(const id of only.split(','))if(!HARDSCAPE.some(d=>d.id===id))throw Error(`Unknown hardscape id ${id}`);
const defs=HARDSCAPE.filter(d=>!only||only.split(',').includes(d.id));
const entries=[];
for(const def of defs) {
  if(!families[def.id])throw Error(`Missing palette for ${def.id}`);
  const sizes=def.sizes.length===3?def.sizes:[{...def.sizes[0],label:'Petite (visuelle)',w:Math.round(def.sizes[0].w*.6),h:Math.round(def.sizes[0].h*.6),d:Math.round(def.sizes[0].d*.6)},...def.sizes];
  for(let shape=0;shape<(def.kind==='rock'?4:3);shape++)for(let size=0;size<3;size++) {
    const dim=sizes[size],sizeName=['small','medium','large'][size];
    entries.push({id:def.id,kind:def.kind,shape,size:sizeName,variant:`${sizeName}-${shape}`,worldWidth:dim.w,worldHeight:dim.h,worldDepth:dim.d,width:Math.round(dim.w)+6,height:Math.round(dim.h)+6});
  }
}
await writeFile(resolve(scratch,'manifest.json'),JSON.stringify(entries,null,2)+'\n');
if(!process.argv.includes('--pack-only')) {
  const result=spawnSync(process.env.BLENDER||'blender',['-b','-t','4','-P',resolve(root,'tools/assets/render_props.py'),'--','--manifest',resolve(scratch,'manifest.json'),'--output',scratch],{stdio:'inherit',cwd:root});
  if(result.error)throw Error(`Blender 4.5 not found; set BLENDER. ${result.error.message}`);
  if(result.status!==0)throw Error(`Blender failed (${result.status}); shipped props were not changed.`);
}
const frames=[];
for(const entry of entries) {
  const {id,variant,width:w,height:h}=entry;
  const rgba=await sharp(resolve(scratch,`${id}-${variant}.png`)).resize(w,h,{kernel:'nearest'}).ensureAlpha().raw().toBuffer();
  const allowed=families[id];
  const pixels=indexed(rgba,w,h,allowed);
  const used=[...new Set(pixels)].filter(Boolean).sort((a,b)=>a-b);
  if(used.length>24)throw Error(`Too many colours: ${id}/${variant}`);
  let bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[y*w+x])bottom=y;
  if(bottom<0)throw Error(`Empty sprite: ${id}/${variant}`);
  // Bottom contact is measured on the indexed silhouette, including its outline.
  const rect={x:0,y:0,w,h,cx:Math.floor(w/2),cy:bottom,paletteIndices:used};
  frames.push({id,variant,frame:0,rect,pixels,entry});
}
const {atlas,pixels}=packFrames(frames,palette,'props',1024);
const output=only?qa:dest;
await writeFile(resolve(output,'props.png'),png8(atlas.width,atlas.height,pixels));
await writeFile(resolve(output,'props.json'),JSON.stringify(atlas,null,2)+'\n');

// Model contact sheets, always from final indexed frames. SVG is labels only.
async function contact(file,filter,background) {
  const selected=frames.filter(f=>filter(f.entry));
  const groups=defs.filter(d=>selected.some(f=>f.id===d.id));
  const allSizes=new Set(selected.map(f=>f.entry.size)).size>1, scale=allSizes?2:4;
  const columns=allSizes?12:4,cellW=allSizes?206:352,header=88;
  const heights=groups.map(d=>Math.max(150,...selected.filter(f=>f.id===d.id).map(f=>f.rect.h*scale+70)));
  const tops=heights.map((_,i)=>header+heights.slice(0,i).reduce((a,b)=>a+b,0));
  const W=columns*cellW,H=header+heights.reduce((a,b)=>a+b,0);
  const bg=Buffer.alloc(W*H*4);
  const rgb=background?.match(/\w\w/g)?.map(v=>parseInt(v,16));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=(y*W+x)*4,v=(Math.floor(x/12)+Math.floor(y/12))%2?34:41;
    bg[k]=rgb?.[0]??v-5;bg[k+1]=rgb?.[1]??v;bg[k+2]=rgb?.[2]??v+6;bg[k+3]=255;
  }
  const layers=[],labels=[];
  for(let row=0;row<groups.length;row++) {
    const def=groups[row], items=selected.filter(f=>f.id===def.id),top=tops[row],rowH=heights[row];
    labels.push(`<text x="12" y="${top+18}" font-size="17">${def.id}</text>`);
    for(let i=0;i<items.length;i++) {
      const f=items[i],{w,h}=f.rect;
      // All forms × all sizes, x2 so the largest driftwood stays inside a cell.
      const s=scale;
      const left=i*cellW;
      const image=await sharp(png8(w,h,f.pixels)).resize(w*s,h*s,{kernel:'nearest'}).png().toBuffer();
      layers.push({input:image,left:left+Math.floor((cellW-w*s)/2),top:top+30+Math.max(0,Math.floor((rowH-70-h*s)/2))});
      labels.push(`<text x="${left+8}" y="${top+rowH-16}" font-size="11" fill="#b0bcba">${f.variant} · ${w}×${h}</text>`);
    }
  }
  const label=Buffer.from(`<svg width="${W}" height="${H}"><g fill="#f2f6e8" font-family="monospace"><text x="16" y="30" font-size="23">AQUASCAPE / LOT A — ROCHES ET BOIS</text><text x="16" y="57" font-size="14" fill="#b0bcba">Blender 4.5 · volumes originaux · PNG-8 · 1 pixel ≈ 1 cm · contour inclus</text>${labels.join('')}</g></svg>`);
  layers.push({input:label,left:0,top:0});
  await sharp(bg,{raw:{width:W,height:H,channels:4}}).composite(layers).png().toFile(resolve(qa,file));
}
// Full coverage has a wider cell for the largest roots.
await contact('props-all.png',()=>true);
await contact('props-water.png',e=>e.size==='medium','0a3a52');
await contact('props-light.png',e=>e.size==='medium','1a6f8a');
console.log(`Props: ${defs.length} ids, ${frames.length} frames, ${atlas.width}×${atlas.height}. QA: ${qa}`);
