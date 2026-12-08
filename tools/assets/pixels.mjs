import { deflateSync } from 'node:zlib';

/** Shared fish/props quantizer and PNG-8 encoder. Palette slots are never sorted. */
export function pixelTools(palette) {
  const rgb = palette.colors.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  if (rgb.length > 255) throw Error('PNG-8 needs one slot for transparency');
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
  function png8(width, height, pixels) {
    const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height,4); header[8]=8; header[9]=3;
    const scanlines = Buffer.alloc((width+1)*height);
    for (let y=0;y<height;y++) pixels.copy(scanlines,y*(width+1)+1,y*width,(y+1)*width);
    const plte = Buffer.from([rgb[0], ...rgb].flat());
    const alpha = Buffer.from([0,...rgb.map(()=>255)]);
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',header), chunk('PLTE',plte), chunk('tRNS',alpha), chunk('IDAT',deflateSync(scanlines,{level:9})), chunk('IEND',Buffer.alloc(0))]);
  }
  function indexed(data, width, height, allowed, outline = 0) {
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
      if(!mask[i] && (mask[i-1]||mask[i+1]||mask[i-width]||mask[i+width])) pixels[i]=outline+1;
    }
    return pixels;
  }
  return { png8, indexed };
}

/** Stable shelves; each rectangle has its own one-pixel transparent gutter. */
export function packFrames(frames, palette, category, sheetW = 1024) {
  let x=1,y=1,rowH=0;
  for (const f of frames) {
    const {w,h}=f.rect;
    if (w+2>sheetW) throw Error(`${f.id}: frame wider than atlas`);
    if(x+w+1>sheetW) { x=1; y+=rowH+2; rowH=0; }
    f.rect.x=x; f.rect.y=y; x+=w+2; rowH=Math.max(rowH,h);
  }
  const sheetH=2**Math.ceil(Math.log2(y+rowH+1));
  if(sheetH>2048) throw Error(`${category} atlas exceeds 2048px`);
  const pixels=Buffer.alloc(sheetW*sheetH);
  const atlas={version:1,category,image:category+'.png',width:sheetW,height:sheetH,padding:1,palette:palette.colors,assets:{}};
  for (const f of frames) {
    const {x,y,w,h}=f.rect;
    for(let row=0;row<h;row++) f.pixels.copy(pixels,(y+row)*sheetW+x,row*w,(row+1)*w);
    const variants=atlas.assets[f.id]??={};
    const list=variants[f.variant]??=[];
    list[f.frame??0]=f.rect;
  }
  return {atlas,pixels};
}
