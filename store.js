// Workouts: encrypted files, unlocked once per phone. Progress: kept only on this phone.
const KEY = 'ironlog';
const blank = { settings: { prog: 'beaxstppl3', level: 'beaxstppl3', unit: 'lb', sound: true, bodyweight: 0, oneRM: {}, cycle: {} }, sessions: [], marks: {}, active: null, backedUp: 0,
  plan: { 0: 'out', 1: 'lift', 2: 'yoga', 3: 'lift', 4: 'yoga', 5: 'lift', 6: 'yoga' }, log: [], yoga: { level: 'b' }, easy: true, care: { core: true, posture: true, floor: '', stage: 0, perDay: 3 }, pt: [], run: null, hk: [] };
let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
const state = { ...blank, ...s, settings: { ...blank.settings, ...s?.settings } };
export const store = { state, save() { localStorage.setItem(KEY, JSON.stringify(state)); } };
navigator.storage?.persist?.().catch(() => {});

const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const db = () => new Promise((ok, no) => { const r = indexedDB.open('ironlog', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const r = fn(d.transaction('k', mode).objectStore('k')); r.onsuccess = () => { ok(r.result); d.close(); }; r.onerror = () => { no(r.error); d.close(); }; }); };
let vault, key;
export class Locked extends Error {}
const getVault = async () => { if (vault) return vault; const r = await fetch('data/vault.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('vault'); return vault = await r.json(); };
export async function unlock(pass) {
  const v = await getVault(), base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveKey']);
  const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(v.salt), iterations: v.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let raw; try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(v.iv) }, kek, bytes(v.key)); } catch { return false; }
  key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']); // cannot be read back out
  await kv('readwrite', o => o.put({ key, salt: v.salt }, 'key')); return true;
}
async function get(id) {
  const v = await getVault();
  if (!key) { const k = await kv('readonly', o => o.get('key')); if (!k || k.salt !== v.salt) throw new Locked(); key = k.key; }
  const { f, iv } = v.files[id], r = await fetch('data/' + f); if (!r.ok) throw new Error(id);
  const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(iv), additionalData: new TextEncoder().encode(id) }, key, await r.arrayBuffer());
  return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
export const loadPrograms = () => get('index');
export const loadProgram = id => get(id);
export const cacheAll = async () => { for (const id of Object.keys(vault.files)) await fetch('data/' + vault.files[id].f).catch(() => {}); };
