// IMPOSTER'S SEALED NOTES (2.31.345): the room server sends every message to everyone, so a role written in plain words
// can be read on every phone (the browser's console: RS.director.imposter). Each game makes a key pair (Diffie-Hellman
// over the 2048-bit MODP group of RFC 3526, BigInt), sends the public half (imKey), and the host seals each player's
// own note (your role, your killer, a refusal) with the key only the two of them share (ChaCha20). A note that isn't
// yours doesn't open. Plain JavaScript, so it works on any page (WebCrypto needs https, the test pages don't have it).
// It keeps the roles off the other phones; it's not armour: the host's game is the referee and knows them.
const P = BigInt('0x' + 'FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DDEF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7EDEE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3BE39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA051015728E5A8AACAA68FFFFFFFFFFFFFFFF');
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const big = (u8) => BigInt('0x' + Array.from(u8, b => b.toString(16).padStart(2, '0')).join(''));
function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; e >>= 1n; b = b * b % m; } return r; }
// ChaCha20's block: 64 bytes of key stream for (key, nonce, counter)
function block(key, nonce, ctr) {
  const s = new Uint32Array(16); s[0] = 0x61707865; s[1] = 0x3320646e; s[2] = 0x79622d32; s[3] = 0x6b206574; s.set(key, 4); s[12] = ctr; s.set(nonce, 13);
  const x = s.slice(), R = (v, n) => (v << n) | (v >>> (32 - n));
  const Q = (a, b, c, d) => { x[a] += x[b]; x[d] = R(x[d] ^ x[a], 16); x[c] += x[d]; x[b] = R(x[b] ^ x[c], 12); x[a] += x[b]; x[d] = R(x[d] ^ x[a], 8); x[c] += x[d]; x[b] = R(x[b] ^ x[c], 7); };
  for (let i = 0; i < 10; i++) { Q(0, 4, 8, 12); Q(1, 5, 9, 13); Q(2, 6, 10, 14); Q(3, 7, 11, 15); Q(0, 5, 10, 15); Q(1, 6, 11, 12); Q(2, 7, 8, 13); Q(3, 4, 9, 14); }
  for (let i = 0; i < 16; i++) x[i] += s[i]; return new Uint8Array(x.buffer);
}
const xor = (key, nonce, bytes) => { const out = new Uint8Array(bytes.length); for (let i = 0; i < bytes.length; i += 64) { const ks = block(key, nonce, 1 + i / 64); for (let j = 0; j < 64 && i + j < bytes.length; j++) out[i + j] = bytes[i + j] ^ ks[j]; } return out; };
const b64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };

// this page's key pair (one for the page: a new game keeps it, so the host's list of keys stays good)
let MINE = null;
export function myKeys() { if (!MINE) { const x = big(rnd(32)) | 1n; MINE = { x, pk: modpow(2n, x, P).toString(16), cache: new Map() }; } return MINE; }
export function newKeys() { const x = big(rnd(32)) | 1n; return { x, pk: modpow(2n, x, P).toString(16), cache: new Map() }; }      // (each fake player its own)
export const fp = (pk) => String(pk || '').slice(-10);      // (a short fingerprint: "is the key you have for me my current one?")
// the key two players share: mine x their public half
export function keyWith(me, pk) {
  if (typeof pk !== 'string' || !/^[0-9a-f]{64,520}$/.test(pk)) return null; let k = me.cache.get(pk); if (k) return k;
  const y = BigInt('0x' + pk); if (y <= 1n || y >= P - 1n) return null;
  const s = modpow(y, me.x, P).toString(16).padStart(512, '0'), f = new Uint8Array(32); for (let i = 0; i < 256; i++) f[i % 32] ^= parseInt(s.substr(i * 2, 2), 16);
  k = new Uint32Array(block(new Uint32Array(f.buffer), new Uint32Array(3), 0).buffer.slice(0, 32)); me.cache.set(pk, k); return k;
}
// seal an object for whoever shares `key` (padded to `pad` characters, so a role's note is the same size whatever's in it)
export function seal(key, obj, pad = 0) {
  if (!key) key = new Uint32Array(rnd(32).buffer);      // (no key: a dummy nobody can open, the same size as a real one)
  let s = 'RS1' + JSON.stringify(obj); if (s.length < pad) s += ' '.repeat(pad - s.length);
  const n = rnd(12); return b64(n) + b64(xor(key, new Uint32Array(n.buffer), new TextEncoder().encode(s)));
}
export function open(key, str) {
  if (!key || typeof str !== 'string' || str.length < 20 || str.length > 8000) return null;
  try { const n = unb64(str.slice(0, 16)), b = xor(key, new Uint32Array(n.buffer), unb64(str.slice(16))), s = new TextDecoder().decode(b);
    if (!s.startsWith('RS1')) return null; const o = JSON.parse(s.slice(3)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
// the first note in a list that opens with `key` (the list's notes aren't labelled with who they're for)
export function openAny(key, list) { if (!Array.isArray(list)) return null; for (const s of list.slice(0, 24)) { const o = open(key, s); if (o) return o; } return null; }
