import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { stripTypeScriptTypes } from 'node:module';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const scratch = resolve(root, '.asset-build/fish');
const dest = resolve(root, 'public/assets/sprites');
const qa = resolve(root, '.asset-build/qa');
await Promise.all([scratch, dest, qa].map(p => mkdir(p, { recursive: true })));
const palette = JSON.parse(await readFile(resolve(root, 'tools/assets/palette.json'), 'utf8'));
const rgb = palette.colors.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const source = await readFile(resolve(root, 'src/data/species.ts'), 'utf8');
const outputText = stripTypeScriptTypes(source);
const { SPECIES } = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
const widths = { neon:22, cardinal:24, guppy:22, cory:28, rasbora:22, ancistrus:40, angel:48, discus:56, piranha:44, oscar:64, clown:32, chromis:26, gramma:30, pseudo:30, yellowtang:46, bluetang:52 };
// Every colour family uses three deliberate master-palette shades. Index 0 is
// transparent; opaque outlines use index 1 (same dark RGB, different alpha).
const families = {
  neon:[3,4,5,6,12,13,14,24,25,26], cardinal:[3,4,5,6,12,13,14,24,25,26],
  guppy:[16,17,18,19,20,21,22,23,24,25,26,44,45,46],
  cory:[16,17,20,21,22,23], rasbora:[24,25,28,29,30,31],
  ancistrus:[20,21,22,23], angel:[2,3,4,5,6,7,24,25,26],
  discus:[12,13,14,28,29,30,31,24,25,26], piranha:[2,3,4,5,6,24,25,26,28,29,30],
  oscar:[16,20,21,22,28,29,30,24,25,26], clown:[24,25,28,29,30,31,5,6,7],
  chromis:[12,13,14,15,16,17,18,19], gramma:[32,33,34,35,36,37,38,39],
  pseudo:[36,37,38,39,40,41,42,43], yellowtang:[28,29,30,31,32,33,34,35,6,7],
  bluetang:[32,33,34,35,44,45,46,47,3,4,5]
};
const entries = SPECIES.flatMap(species => (species.id === 'guppy' ? ['m','f'] : ['default']).map(variant => ({ species, variant, width: widths[species.id] })));
for (const s of SPECIES) if (!widths[s.id]) throw Error(`Missing fish dimensions: ${s.id}`);
await writeFile(resolve(scratch, 'manifest.json'), JSON.stringify(entries, null, 2));
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7) || '';
if (!process.argv.includes('--pack-only')) {
  const blender = process.env.BLENDER || 'blender';
  const result = spawnSync(blender, ['-b', '-t', '4', '-P', resolve(root, 'tools/assets/render_fish.py'), '--', '--manifest', resolve(scratch, 'manifest.json'), '--output', scratch, '--only', only], { stdio:'inherit', cwd:root });
  if (result.error) throw Error(`Blender 4.5 not found. Set BLENDER to its executable. ${result.error.message}`);
  if (result.status !== 0) throw Error(`Blender failed (${result.status}); existing shipped atlases were not changed.`);
}

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) { c ^= byte; for (let i=0;i<8;i++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0); }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(name, data) {
  const type = Buffer.from(name), size = Buffer.alloc(4), crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([type,data])));
  return Buffer.concat([size,type,data,crc]);
}
// Explicit indexed PNG encoder keeps the shared palette indices intact. Sharp's
// palette encoder may reorder/merge them, which would break hue remapping.
function png8(width, height, pixels) {
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height,4); header[8]=8; header[9]=3;
  const scanlines = Buffer.alloc((width+1)*height);
  for (let y=0;y<height;y++) pixels.copy(scanlines,y*(width+1)+1,y*width,(y+1)*width);
  const plte = Buffer.from([rgb[0], ...rgb].flat());
  const alpha = Buffer.from([0,...rgb.map(()=>255)]);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',header), chunk('PLTE',plte), chunk('tRNS',alpha), chunk('IDAT',deflateSync(scanlines,{level:9})), chunk('IEND',Buffer.alloc(0))]);
}
function indexed(data, width, height, allowed) {
  const pixels=Buffer.alloc(width*height);
  for(let i=0;i<pixels.length;i++) {
    if(data[i*4+3]<128) continue;
    let best=allowed[0], score=Infinity;
    for (const p of allowed) {
      const col=rgb[p]; const d=col.reduce((n,c,k)=>n+(c-data[i*4+k])**2,0);
      if(d<score) { score=d; best=p; }
    }
    pixels[i]=best+1;
  }
  const mask=Buffer.from(pixels);
  for(let y=1;y<height-1;y++) for(let x=1;x<width-1;x++) {
    const i=y*width+x;
    if(!mask[i] && (mask[i-1]||mask[i+1]||mask[i-width]||mask[i+width])) pixels[i]=1;
  }
  return pixels;
}
const frames=[];
const selected=entries.filter(e=>!only||only.split(',').includes(e.species.id));
for(const entry of selected) {
  const id=entry.species.id, variant=entry.variant;
  const meta=JSON.parse(await readFile(resolve(scratch,`${id}-${variant}.json`),'utf8'));
  const allowed=[...new Set([0,1,7,23,...families[id]])];
  if(allowed.length>24) throw Error(`Too many colours: ${id}`);
  const swimming=[];
  for(let n=0;n<6;n++) {
    const {data}=await sharp(resolve(scratch,`${id}-${variant}-${n}.png`)).resize(meta.width,meta.height,{kernel:'nearest'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const pixels=indexed(data,meta.width,meta.height,allowed);
    swimming.push(pixels);
    frames.push({id,variant,n,meta,pixels,paletteIndices:allowed.map(i=>i+1)});
  }
  const dead=Buffer.alloc(meta.width*meta.height);
  for(let y=0;y<meta.height;y++) swimming[0].copy(dead,y*meta.width,(meta.height-1-y)*meta.width,(meta.height-y)*meta.width);
  frames.push({id,variant:variant+'-dead',n:0,meta:{...meta,cy:meta.height-1-meta.cy},pixels:dead,paletteIndices:allowed.map(i=>i+1)});
  // Sparse deterministic ich overlay, clipped to each pose's opaque silhouette.
  // Only clinical white spots are added; all fish artwork comes from Blender.
  for(let n=0;n<6;n++) {
    const pixels=Buffer.alloc(meta.width*meta.height);
    for(let y=2;y<meta.height-2;y++) for(let x=2;x<meta.width-2;x++) {
      const i=y*meta.width+x;
      if(swimming[n][i]>2 && (x*17+y*31)%53===0) pixels[i]=8;
    }
    frames.push({id,variant:variant+'-sick',n,meta,pixels,paletteIndices:[8]});
  }
}
// Stable shelf packing, 1px clear padding on every side of every frame.
const sheetW=512; let x=1,y=1,rowH=0;
for(const f of frames) {
  const {width:w,height:h}=f.meta;
  if(x+w+1>sheetW) { x=1;y+=rowH+2;rowH=0; }
  f.x=x;f.y=y;x+=w+2;rowH=Math.max(rowH,h);
}
const sheetH=2**Math.ceil(Math.log2(y+rowH+1));
if(sheetH>2048) throw Error('Atlas exceeds 2048px');
const pixels=Buffer.alloc(sheetW*sheetH);
const atlas={version:1,category:'fish',image:'fish.png',width:sheetW,height:sheetH,padding:1,palette:palette.colors,assets:{}};
for(const f of frames) {
  const {width:w,height:h,cx,cy,bodyWidth}=f.meta;
  for(let row=0;row<h;row++) f.pixels.copy(pixels,(f.y+row)*sheetW+f.x,row*w,(row+1)*w);
  const asset=atlas.assets[f.id]??={};
  const list=asset[f.variant]??=[];
  list[f.n]={x:f.x,y:f.y,w,h,cx,cy,bodyWidth,paletteIndices:f.paletteIndices};
}
// Partial previews never overwrite the complete shipped atlas.
const target=only?qa:dest;
await writeFile(resolve(target,'fish.png'),png8(sheetW,sheetH,pixels));
await writeFile(resolve(target,'fish.json'),JSON.stringify(atlas,null,2)+'\n');

// Contact sheet: neutral checkerboard + the actual two tank background colours,
// all six poses, a belly-up pose, and a composited clinical overlay. Text is QA
// labelling only; no drawn fish silhouettes or vector substitute artwork.
const scale=4, cellW=276, contactW=1104;
const rowHeights=Array.from({length:Math.ceil(selected.length/4)},(_,row)=>Math.max(164,...selected.slice(row*4,row*4+4).map(e=>frames.find(f=>f.id===e.species.id&&f.variant===e.variant).meta.height*4+76)));
const rowTops=rowHeights.map((_,row)=>96+rowHeights.slice(0,row).reduce((a,b)=>a+b,0));
const contactH=96+rowHeights.reduce((a,b)=>a+b,0);
const bg=Buffer.alloc(contactW*contactH*4);
for(let yy=0;yy<contactH;yy++) for(let xx=0;xx<contactW;xx++) {
  const k=(yy*contactW+xx)*4; const v=(Math.floor(xx/16)+Math.floor(yy/16))%2?34:42;
  bg[k]=v-5;bg[k+1]=v;bg[k+2]=v+6;bg[k+3]=255;
}
const composite=[],labels=[];
for(let i=0;i<selected.length;i++) {
  const e=selected[i], id=e.species.id, variant=e.variant;
  const f=frames.find(f=>f.id===id&&f.variant===variant&&f.n===0);
  const left=(i%4)*cellW, top=rowTops[Math.floor(i/4)], rowHeight=rowHeights[Math.floor(i/4)];
  const preview=await sharp(png8(f.meta.width,f.meta.height,f.pixels)).resize(f.meta.width*scale,f.meta.height*scale,{kernel:'nearest'}).png().toBuffer();
  const t=top+30+Math.floor((rowHeight-76-f.meta.height*scale)/2);
  composite.push({input:preview,left:left+Math.floor((cellW-f.meta.width*scale)/2),top:Math.max(top+28,t)});
  labels.push(`<text x="${left+14}" y="${top+18}">${id}${variant==='default'?'':' / '+variant} · ${f.meta.width}×${f.meta.height}</text>`);
  labels.push(`<text x="${left+14}" y="${top+rowHeight-14}" fill="#97acbb" font-size="12">6 poses · ventre en l’air · ich</text>`);
}
const title=`<svg width="${contactW}" height="${contactH}"><g font-family="monospace" font-size="15" fill="#e6f4f4"><text x="20" y="32" font-size="22">AQUASCAPE / POISSONS — RENDUS 3D</text><text x="20" y="58" fill="#9fb9c6">Blender 4.5 · orthographique · palette commune · pixels ×4</text>${labels.join('')}</g></svg>`;
composite.push({input:Buffer.from(title),left:0,top:0});
await sharp(bg,{raw:{width:contactW,height:contactH,channels:4}}).composite(composite).png().toFile(resolve(qa,'fish-contact.png'));
// Full frame strip for animation/death/overlay inspection.
const strips=[];let stripY=0;
for(const e of selected) {
  const meta=frames.find(f=>f.id===e.species.id&&f.variant===e.variant).meta;
  for(let n=0;n<8;n++) {
    const variant=n===6?e.variant+'-dead':e.variant;
    const f=frames.find(f=>f.id===e.species.id&&f.variant===variant&&f.n===(n<6?n:0));
    let pix=f.pixels;
    if(n===7) { pix=Buffer.from(pix);const sick=frames.find(f=>f.id===e.species.id&&f.variant===e.variant+'-sick'&&f.n===0);for(let j=0;j<pix.length;j++) if(sick.pixels[j])pix[j]=sick.pixels[j]; }
    const input=await sharp(png8(meta.width,meta.height,pix)).resize(meta.width*3,meta.height*3,{kernel:'nearest'}).png().toBuffer();
    strips.push({input,left:160+n*200+Math.floor((192-meta.width*3)/2),top:stripY+28});
  }
  const label=Buffer.from(`<svg width="160" height="32"><text x="8" y="22" fill="#e6f4f4" font-family="monospace" font-size="16">${e.species.id}/${e.variant}</text></svg>`);
  strips.push({input:label,left:0,top:stripY+24});
  stripY+=Math.max(110,meta.height*3+48);
}
await sharp({create:{width:1760,height:stripY,channels:4,background:'#0a3a52'}}).composite(strips).png().toFile(resolve(qa,'fish-poses.png'));
const bytes=(await stat(resolve(target,'fish.png'))).size+(await stat(resolve(target,'fish.json'))).size;
if(bytes>1.5*1024*1024)throw Error('Asset budget exceeded');
console.log(`Fish: ${selected.length} variants, ${frames.length} frames, ${sheetW}×${sheetH}, ${bytes} bytes. QA: ${qa}`);
