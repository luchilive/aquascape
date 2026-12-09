// Code de transfert d'une partie entre appareils : aucun serveur, juste du texte à copier-coller.
// Format : "AQS1:" + base64url(gzip(JSON)) + "." + somme de contrôle (détecte un collage tronqué).
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (t: string) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
export function checksum(s: string): string { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = stream.writable.getWriter(); void w.write(data as BufferSource); void w.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
export const canCompress = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function encodeTransfer(json: string): Promise<string> {
  const raw = new TextEncoder().encode(json);
  const body = b64(canCompress() ? await pipe(raw, new CompressionStream('gzip')) : raw);
  return `${canCompress() ? 'AQS1' : 'AQS0'}:${body}.${checksum(body)}`;
}
/** Retourne le JSON, ou null si le code est invalide, tronqué ou altéré. */
export async function decodeTransfer(code: string): Promise<string | null> {
  try {
    const m = /^(AQS[01]):([A-Za-z0-9_-]+)\.([0-9a-z]+)$/.exec(code.replace(/\s+/g, ''));
    if (!m || checksum(m[2]) !== m[3]) return null;
    const bytes = unb64(m[2]);
    if (m[1] === 'AQS1') { if (!canCompress()) return null; return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip'))); }
    return new TextDecoder().decode(bytes);
  } catch { return null; }
}
