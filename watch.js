// Reads Apple Watch workouts from pasted Shortcut text or an Apple Health export. Everything stays on the phone.
const KIND = [[/cycl|bik/i, 'bike'], [/hik/i, 'hike'], [/yoga/i, 'yoga'], [/walk/i, 'walk'], [/run/i, 'run'], [/strength|weight/i, 'strength']];
export const kindOf = s => (KIND.find(([r]) => r.test(s)) || [, 'other'])[1];
const nice = s => s.replace(/^HKWorkoutActivityType/, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
export function minutes(s) {
  s = String(s).trim(); let m;
  if (m = s.match(/^(\d+):(\d\d):(\d\d)/)) return +m[1] * 60 + +m[2] + m[3] / 60;
  if (m = s.match(/^(\d+):(\d\d)$/)) return +m[1] + m[2] / 60;
  const h = s.match(/([\d.,]+) ?h/i), n = s.match(/([\d.,]+) ?m/i), c = s.match(/([\d.,]+) ?s/i), f = x => x ? parseFloat(x[1].replace(',', '.')) : 0;
  if (h || n || c) return f(h) * 60 + f(n) + f(c) / 60;
  const v = parseFloat(s.replace(',', '.')); return v >= 300 ? v / 60 : v || 0; // a bare number from Shortcuts is seconds
}
export function miles(s) {
  const m = String(s || '').match(/([\d.,]+) ?(km|mi|m|ft|yd)\b/i); if (!m) return 0;
  return parseFloat(m[1].replace(',', '.')) * { km: .621371, mi: 1, m: .000621371, ft: 1 / 5280, yd: 1 / 1760 }[m[2].toLowerCase()];
}
const when = s => { const t = Date.parse(String(s).replace(/[\u202f\u00a0]/g, ' ').replace(/ at /i, ' ').trim().replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) ([+-]\d\d)(\d\d)$/, '$1T$2$3:$4')); return t; };
export function fromText(text) {
  const out = []; let bad = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [t, d, m, x] = line.split(/\s*[;|\t]\s*/), start = when(d), min = minutes(m || '');
    if (!t || !start || !(min > 0) || min > 1440) { bad++; continue; }
    out.push({ kind: kindOf(t), title: nice(t), start, min, mi: miles(x) });
  }
  return { out, bad };
}
const attr = (s, k) => (s.match(new RegExp(`\\b${k}="([^"]*)"`)) || [])[1];
async function xmlStream(file) {
  if (!/\.zip$/i.test(file.name) && !/zip/.test(file.type)) return file.stream();
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()); let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  const size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true), cd = new DataView(await file.slice(off, off + size).arrayBuffer()); let best = null;
  for (let p = 0; p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50;) {
    const nl = cd.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(cd.buffer, p + 46, nl)), x = { m: cd.getUint16(p + 10, true), c: cd.getUint32(p + 20, true), u: cd.getUint32(p + 24, true), at: cd.getUint32(p + 42, true) };
    if (/\.xml$/i.test(name) && !/cda/i.test(name) && (!best || x.u > best.u)) best = x;
    p += 46 + nl + cd.getUint16(p + 30, true) + cd.getUint16(p + 32, true);
  }
  if (!best) throw new Error('no export');
  const lh = new DataView(await file.slice(best.at, best.at + 30).arrayBuffer()), from = best.at + 30 + lh.getUint16(26, true) + lh.getUint16(28, true), part = file.slice(from, from + best.c).stream();
  return best.m === 8 ? part.pipeThrough(new DecompressionStream('deflate-raw')) : part;
}
export async function fromExport(file, since, onProgress = () => {}) {
  const rd = (await xmlStream(file)).getReader(), dec = new TextDecoder(), out = []; let buf = '', seen = 0;
  const take = end => {
    for (;;) {
      const a = buf.indexOf('<Workout '); if (a < 0) { buf = buf.slice(-20); return; }
      const g = buf.indexOf('>', a); if (g < 0) { buf = buf.slice(a); return; }
      const self = buf[g - 1] === '/', z = self ? g + 1 : buf.indexOf('</Workout>', g); if (z < 0 && !end) { buf = buf.slice(a); return; }
      const tag = buf.slice(a, g), body = self || z < 0 ? '' : buf.slice(g, z); buf = buf.slice(z < 0 ? g : z);
      const start = when(attr(tag, 'startDate')), stop = when(attr(tag, 'endDate')), d = parseFloat(attr(tag, 'duration')), u = attr(tag, 'durationUnit') || 'min', ds = (body.match(/<WorkoutStatistics [^>]*Distance[^>]*>/) || [])[0] || '';
      const min = d ? (u === 'hr' ? d * 60 : u === 's' ? d / 60 : d) : (stop - start) / 6e4;
      if (start >= since && min > 0) out.push({ kind: kindOf(attr(tag, 'workoutActivityType') || ''), title: nice(attr(tag, 'workoutActivityType') || 'Workout'), start, min, mi: miles(ds ? `${attr(ds, 'sum')} ${attr(ds, 'unit')}` : `${attr(tag, 'totalDistance')} ${attr(tag, 'totalDistanceUnit')}`) });
    }
  };
  for (;;) { const { done, value } = await rd.read(); if (done) break; seen += value.length; buf += dec.decode(value, { stream: true }); take(false); onProgress(seen); }
  take(true); return { out, bad: 0 };
}
