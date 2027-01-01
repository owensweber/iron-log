// Weekly plan, activity log, yoga, daily work, physical therapy and the guided timer that runs them.
import { POSES, YOGA, YKEYS, DAILY, FLOOR, PTLIB } from './moves.js';
import { figure, hasFigure, FIGS, figFiles } from './figure.js';
import { CREDITS } from './credits.js';
import { fromText, fromExport } from './watch.js';
export const PLAN = { lift: 'Lift', yoga: 'Yoga', out: 'Ride or hike', rest: 'Rest' };
const TYPES = { bike: 'Bike ride', hike: 'Hike', walk: 'Walk', run: 'Run', warmup: 'Warm-up', yoga: 'Yoga', daily: 'Daily routine', floor: 'Pelvic floor', pt: 'Physical therapy', other: 'Other' };
const MANUAL = ['bike', 'hike', 'walk', 'run', 'warmup', 'other'], DIST = ['bike', 'hike', 'walk', 'run'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WK = [1, 2, 3, 4, 5, 6, 0];
export function extras({ S, save, view, $, esc, go, toast, beep, awake, dt, mins, TICK, render, lift }) {
  const day0 = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0), same = (a, b = Date.now()) => day0(a) === day0(b);
  const plan = (d = new Date()) => S.plan[d.getDay()];
  const todays = (...types) => S.log.filter(x => same(x.end) && types.includes(x.type));
  const last = type => S.log.filter(x => x.type === type).at(-1);
  const km = () => S.settings.unit === 'kg', dist = mi => mi ? `${(km() ? mi * 1.609344 : mi).toFixed(1)} ${km() ? 'km' : 'mi'}` : '';
  const line = x => [`${Math.round(x.min)} min`, dist(x.mi), x.src === 'watch' ? 'from Apple Watch' : ''].filter(Boolean).join(', ');
  const pic = (x, small) => x.photo ? `<img class="photo" src="yoga/${x.photo}.jpg" alt="${esc(x.n)}">` : x.fig && hasFigure(x.fig) ? figure(x.fig, esc(x.n), small) : '';
  const thumb = x => `<span class="thumb">${pic(x, 1)}</span>`;
  const radio = (key, val, opts) => `<div class="chips">${opts.map(([v, n]) => `<button data-set="${key}" data-val="${v}" aria-pressed="${String(val) === String(v)}">${n}</button>`).join('')}</div>`;

  /* ---------- building guided routines ---------- */
  const both = (x, two) => two ? [{ ...x, side: 'Left side' }, { ...x, side: 'Right side' }] : [x];
  const yogaDone = l => S.log.filter(x => x.type === 'yoga' && x.level === l);
  const yogaNext = l => { const d = yogaDone(l).at(-1)?.day; return d === undefined ? 0 : (d + 1) % 3; };
  const grow = l => Math.min(3, Math.floor(yogaDone(l).length / 3)) * .1;
  function yogaSteps(l, i) {
    const f = 1 + grow(l), out = [];
    for (let [k, s] of YOGA[l].days[i].list) {
      if (S.easy && POSES[k].sh) k = POSES[k].sh;
      if (out.at(-1)?.k === k) continue;
      const p = POSES[k]; out.push(...both({ k, n: p.n, photo: p.photo, fig: p.fig, c: p.c, e: p.e, sec: k === 'savasana' || k === 'breath' ? s : Math.round(s * f / 5) * 5 }, p.two));
    }
    return out;
  }
  const length = st => Math.round(st.reduce((a, x) => a + (x.sec || 40) + 6, 0) / 60);
  const mk = (k, o = {}) => { const d = { ...DAILY[k], ...o }; return both({ k, n: d.n, fig: d.fig, c: d.c, reps: d.reps, pulse: d.pulse, words: d.words, sec: d.pulse ? (d.pulse[0] + d.pulse[1]) * d.pulse[2] : d.sec }, d.two); };
  const floorSteps = () => { const f = FLOOR[S.care.stage]; return [...mk('breathe'), ...mk('slow', { pulse: f.slow }), ...mk('fast', { pulse: f.fast })]; };
  const sore = () => { const x = last('daily'); return x && Date.now() - x.end < 2.5 * 864e5 ? x.feel : ''; };
  const light = () => plan() === 'lift' || !!todays('lift').length || S.sessions.some(x => same(x.end)) || ['hard', 'pain'].includes(sore());
  function dailySteps() {
    const c = S.care, li = light(), st = [];
    if (c.posture) (li ? ['chintuck', 'hipflexor'] : ['chintuck', 'thoracic', 'hipflexor', 'setting']).forEach(k => st.push(...mk(k)));
    if (c.core && sore() !== 'pain') (li ? ['deadbug'] : ['curlup', S.easy ? 'deadbug' : 'sideplank', 'birddog']).forEach(k => st.push(...mk(k)));
    if (c.floor === 'on') st.push(...floorSteps());
    return st;
  }
  const floorToday = () => todays('floor').length + todays('daily').filter(x => x.floor).length;
  const ptOn = (d = new Date()) => { const p = plan(d); return S.pt.filter(x => x.on && (x.days === 'every' || x.days === p || (x.days === 'most' && (p === 'lift' || p === 'yoga')))); };
  function ptSteps(list) {
    return list.flatMap(x => { const base = { n: x.n, fig: x.fig, c: x.c, ...(x.hold ? { pulse: [x.hold, x.hold >= 20 ? 15 : 4, x.reps], words: ['Hold', 'Relax'], sec: (x.hold + (x.hold >= 20 ? 15 : 4)) * x.reps } : { reps: `${x.reps} reps` }) }, out = [];
      for (let s = 1; s <= x.sets; s++) { out.push(...both({ ...base, set: x.sets > 1 ? `Set ${s} of ${x.sets}` : '' }, x.two)); if (s < x.sets) out.push({ rest: 1, n: 'Rest', c: `Next: ${x.n}, set ${s + 1}`, sec: 30 }); }
      return out; });
  }
  const amount = x => `${x.sets > 1 ? x.sets + ' × ' : ''}${x.reps}${x.hold ? ` holds of ${x.hold} sec` : ' reps'}${x.two ? ', each side' : ''}`;
  // does today's lifting workout already include something like this?
  const overlap = x => { if (!x.match) return ''; const re = new RegExp(x.match, 'i'); return lift.names().find(n => re.test(n)) || ''; };

  /* ---------- guided player ---------- */
  const R = () => S.run; let beat = '', wasLeft = null;
  const pre = i => R().steps[i].rest ? 0 : i ? 6 : 5;
  function begin(kind, title, steps, meta = {}) { if (!steps.length) return toast('There is nothing to run yet.'); S.run = { kind, title, steps, meta, at: 0, start: Date.now(), done: 0 }; setStep(0); awake(true); go('run'); }
  function setStep(i) { const r = R(), s = r.steps[i]; r.at = i; r.left = null; r.end = s.sec ? Date.now() + (pre(i) + s.sec) * 1000 : null; beat = ''; wasLeft = null; save(); }
  function move(by, finished) { const r = R(), i = r.at + by; if (finished && !r.steps[r.at].rest) r.done++; if (i >= r.steps.length) return stop(true); if (i < 0) return; setStep(i); render(); }
  function run() {
    const r = R(), s = r.steps[r.at], nx = r.steps.slice(r.at + 1).find(x => !x.rest);
    view.innerHTML = `<div class="stack"><div class="row sp"><button class="ghost" data-x="pauseleave">Leave</button><span class="mut num">${r.at + 1} of ${r.steps.length}</span><button class="ghost" data-x="end">Finish</button></div><div class="bar"><i style="width:${r.at / r.steps.length * 100}%"></i></div>
    ${s.rest ? '' : `<div class="pose">${pic(s)}</div>`}<header><h1>${esc(s.n)}</h1><p class="mut">${esc([s.side, s.set].filter(Boolean).join(', ')) || '&nbsp;'}</p></header>
    <div class="count"><p id="phase">${s.sec ? '' : 'At your own pace'}</p><b class="num" id="rc">${s.sec ? '' : esc(s.reps)}</b><p class="mut num" id="rn">&nbsp;</p></div>
    <p>${esc(s.c)}</p>${s.e ? `<p class="mut">Easier: ${esc(s.e)}</p>` : ''}${nx ? `<p class="mut">Next: ${esc(nx.n)}${nx.side ? ', ' + nx.side.toLowerCase() : ''}</p>` : ''}</div>
    <div class="foot"><div class="row"><button class="ghost" data-x="prev" ${r.at ? '' : 'disabled style="opacity:.35"'}>Back</button>${s.sec ? `<button class="pri grow" data-x="hold" id="hold">${r.left ? 'Carry on' : 'Pause'}</button>` : '<button class="pri grow" data-x="did">Done</button>'}<button class="ghost" data-x="next">Skip</button></div></div>`;
    tick();
  }
  function tick() {
    const r = R(), el = $('#rc'); if (!r || !el) return; const s = r.steps[r.at]; if (!s?.sec) return;
    const left = r.left ?? (r.end - Date.now()) / 1000;
    if (left < -600) { r.left = s.sec; save(); return render(); } // the phone was put away: wait here
    if (left <= 0) { beep(990, .35); return move(1, true); }
    const ph = $('#phase'), rn = $('#rn'); let label, n, count = '';
    if (left > s.sec) { label = 'Get ready'; n = left - s.sec; }
    else if (s.pulse) { const [on, off, t] = s.pulse, e = s.sec - left, i = Math.min(t - 1, Math.floor(e / (on + off))), q = e - i * (on + off), h = q < on; label = s.words[h ? 0 : 1]; n = h ? on - q : on + off - q; count = `${i + 1} of ${t}`; }
    else { label = s.rest ? 'Rest' : 'Hold'; n = left; }
    const key = label + count; if (key !== beat) { if (beat && !r.left) beep(label === s.words?.[1] ? 520 : 820, .14); beat = key; }
    const w = Math.ceil(left); if (!s.pulse && w !== wasLeft && w <= 3 && w > 0 && !r.left) beep(660); wasLeft = w;
    ph.textContent = r.left ? 'Paused' : label; el.textContent = n >= 60 ? `${Math.floor(Math.ceil(n) / 60)}:${String(Math.ceil(n) % 60).padStart(2, '0')}` : Math.ceil(n); rn.textContent = count || '\u00a0';
    view.querySelector('.count').classList.toggle('on', !r.left && left <= s.sec && !s.rest && label !== s.words?.[1]);
  }
  setInterval(tick, 200);
  function stop(full) {
    const r = R(); if (!r.done && !full) { if (confirm('Nothing is finished yet. Close this?')) { S.run = null; save(); awake(false); go('today'); } return; }
    if (!full && !confirm('Stop here and save what you did?')) return;
    const end = Date.now(), plan = r.steps.slice(0, r.at + 1).reduce((a, s) => a + (s.sec || 60) + 6, 0) / 60, x = { id: crypto.randomUUID(), type: r.kind, title: r.title, start: r.start, end, min: Math.max(1, Math.min((end - r.start) / 6e4, plan * 2)), src: 'guide', full, ...r.meta };
    if (r.kind === 'daily' && !full) x.floor = r.at >= r.steps.findIndex(s => s.k === 'fast') && r.steps.some(s => s.k === 'fast');
    S.log.push(x); S.run = null; save(); awake(false); doneId = x.id; go('ran');
  }
  let doneId = null;
  const ADVICE = { pain: 'Leave out the move that hurt. If the pain is sharp, or still there tomorrow, tell your doctor or physical therapist before you do it again.', hard: 'Next time will stay lighter. Tired is fine. Shaking, holding your breath or sore the next day means do less.' };
  function ran() {
    const x = S.log.find(y => y.id === doneId); if (!x) return go('today');
    view.innerHTML = `<div class="big"><header><h1>${esc(x.title)} is done</h1><p class="mut">${Math.round(x.min)} min logged.</p></header><section class="stack"><h2>How did it feel?</h2>${radio('feel', x.feel, [['easy', 'Easy'], ['ok', 'About right'], ['hard', 'Too much'], ['pain', 'It hurt']])}${ADVICE[x.feel] ? `<div class="note">${ADVICE[x.feel]}</div>` : ''}</section><button class="pri" data-tab="today">Done</button></div>`;
  }

  /* ---------- today ---------- */
  const row = (done, title, sub, btn) => `<div class="todo ${done ? 'ok' : ''}"><span class="tick">${done ? TICK : ''}</span><div class="grow"><b>${title}</b><p class="mut sm">${sub}</p></div>${btn || ''}</div>`;
  function dayDone(d) { const t = d.getTime(), on = x => same(x.end, t), p = S.plan[d.getDay()]; return p === 'lift' ? S.sessions.some(on) : p === 'yoga' ? S.log.some(x => on(x) && x.type === 'yoga') : p === 'out' ? S.log.some(x => on(x) && DIST.includes(x.type)) : false; }
  function weekRow() { const now = new Date(), m = new Date(day0()); m.setDate(m.getDate() - (now.getDay() + 6) % 7); return `<button class="weekrow" data-x="plan" aria-label="Your week. Tap to change it">${WK.map((d, i) => { const x = new Date(m); x.setDate(m.getDate() + i); return `<span class="day ${same(x) ? 'next' : ''} ${dayDone(x) ? 'done' : ''}"><b>${DAYS[d][0]}</b>${{ lift: 'Lift', yoga: 'Yoga', out: 'Out', rest: 'Rest' }[S.plan[d]]}</span>`; }).join('')}</button>`; }
  const dayTitle = () => ({ lift: 'Lift day', yoga: 'Yoga day', out: 'Ride or hike day', rest: 'Rest day' })[plan()];
  function ptRow(when) {
    const all = ptOn(), list = plan() === 'lift' ? all.filter(x => (x.when || 'after') === when) : when === 'before' ? all : []; if (!list.length) return '';
    const done = todays('pt').some(x => x.when === when), o = list.map(x => [x.n, overlap(x)]).filter(x => x[1]);
    return row(done, 'Physical therapy', `${list.map(x => esc(x.n)).join(', ')}${o.length ? `<br>Similar to ${esc([...new Set(o.map(x => x[1]))].join(' and '))} in today's workout. Ask your PT if that can count.` : ''}`, done ? '' : `<button data-x="pt" data-when="${when}">Start</button>`);
  }
  function extrasToday() {
    const p = plan(), isLift = p === 'lift', dl = todays('daily').length, st = dailySteps(), y = S.yoga.level, yi = yogaNext(y), wu = todays('warmup')[0], out = todays(...DIST), yd = todays('yoga')[0], before = [], after = [];
    if (isLift) before.push(row(wu, 'Your warm-up', wu ? line(wu) : 'Do your own, then log it or bring it in from your watch.', wu ? '' : '<button data-x="log" data-type="warmup">Log</button>'));
    before.push(ptRow('before'));
    if (p === 'yoga') before.push(row(yd, `Yoga: ${YOGA[y].days[yd?.day ?? yi].t.toLowerCase()}`, yd ? line(yd) : `${YOGA[y].name}, about ${length(yogaSteps(y, yi))} min. ${YOGA[y].days[yi].d}`, ''));
    if (p === 'out') before.push(row(out.length, 'Ride or hike', out.length ? out.map(x => `${esc(x.title)}, ${line(x)}`).join('<br>') : 'Get outside, then log it here.', ''));
    after.push(isLift ? ptRow('after') : '');
    if (st.length) after.push(row(dl, `Daily ${[S.care.posture && 'posture', S.care.core && sore() !== 'pain' && 'core', S.care.floor === 'on' && 'pelvic floor'].filter(Boolean).join(', ')}`, dl ? 'Done for today.' : `${length(st)} min${light() ? ', the light version' : ''}.${sore() === 'pain' ? ' Core is left out because it hurt last time.' : ''}`, dl ? '' : '<button data-x="daily">Start</button>'));
    if (S.care.floor === 'on') { const n = floorToday(); after.push(row(n >= S.care.perDay, 'Pelvic floor sets', `${n} of ${S.care.perDay} today`, n >= S.care.perDay ? '' : '<button data-x="floor">Do a set</button>')); }
    const pri = p === 'yoga' && !yd ? `<button class="pri" data-x="yoga" data-l="${y}" data-i="${yi}">Start yoga</button>` : p === 'out' && !out.length ? '<button class="pri" data-x="log" data-type="bike">Log a ride or hike</button>' : '';
    const other = todays(...Object.keys(TYPES)).filter(x => x.type === 'other' || (p !== 'out' && DIST.includes(x.type)) || (p !== 'yoga' && x.type === 'yoga'));
    return { before: before.join('') + other.map(x => row(1, esc(x.title), line(x))).join(''), after: after.join(''), pri, p };
  }

  /* ---------- yoga ---------- */
  let yl = null, yday = 0;
  function yoga() {
    const l = yl || S.yoga.level, Y = YOGA[l], n = yogaDone(l).length, nx = yogaNext(l), up = YKEYS[YKEYS.indexOf(l) + 1], rec = yogaDone(l).slice(-3), ready = up && l === S.yoga.level && n >= 12 && rec.every(x => !['hard', 'pain'].includes(x.feel));
    view.innerHTML = `<div class="big"><header class="stack"><h1>Yoga</h1><div class="chips">${YKEYS.map(k => `<button data-x="ylevel" data-l="${k}" aria-pressed="${k === l}">${YOGA[k].name}</button>`).join('')}</div><p class="mut">${Y.about}</p></header>
    ${ready ? `<div class="note stack"><p><b style="color:var(--ink)">You look ready for ${YOGA[up].name.toLowerCase()}.</b> ${n} sessions done, and the last three felt fine.</p><button class="wide" data-x="yup" data-l="${up}">Move up to ${YOGA[up].name.toLowerCase()}</button></div>` : ''}
    ${l !== S.yoga.level ? `<button class="wide" data-x="yup" data-l="${l}">Make ${Y.name.toLowerCase()} my level</button>` : ''}
    <section class="stack"><div class="row sp"><h2>Your week of yoga</h2><span class="mut sm num">${n} done</span></div>${up ? `<div class="bar"><i style="width:${Math.min(100, n / 12 * 100)}%"></i></div><p class="mut sm">${n < 12 ? `${12 - n} more at this level before moving up, about ${Math.ceil((12 - n) / 3)} weeks at three a week. Holds get a little longer as you go.` : 'Move up when it feels comfortable. Staying here is fine.'}</p>` : ''}
    <ul class="list">${Y.days.map((d, i) => `<li><button data-x="yday" data-l="${l}" data-i="${i}"><span class="grow"><b>${d.t}</b><br><span class="mut sm">${length(yogaSteps(l, i))} min. ${d.d}</span></span>${i === nx ? '<span class="tag">Next</span>' : ''}</button></li>`).join('')}</ul></section>
    <section class="stack"><h2>Go easy on my shoulder</h2><p class="mut sm">Swaps poses that load the shoulder, like plank, crow and wheel. Leave this on until your physical therapist is happy.</p>${radio('easy', S.easy, [[true, 'On'], [false, 'Off']])}</section>
    <p><button class="ghost wide" data-tab="credits">Photo credits</button></p></div>`;
    yday = { l, i: nx };
  }
  function yogaDay() {
    const { l, i } = yday, d = YOGA[l].days[i], st = yogaSteps(l, i);
    view.innerHTML = `<div class="stack"><button class="ghost" data-tab="yoga">Back</button><header><h1>${d.t}</h1><p class="mut">${YOGA[l].name}, ${length(st)} min. ${d.d}</p></header><button class="pri" data-x="yoga" data-l="${l}" data-i="${i}">Start yoga</button>
    <ul class="list">${st.filter(x => x.side !== 'Right side').map(x => `<li><details style="background:none;padding:0"><summary>${thumb(x)}<span class="grow">${x.n}<br><span class="mut sm">${x.sec} sec${x.side ? ' each side' : ''}</span></span></summary><div class="body">${pic(x)}<p>${x.c}</p>${x.e ? `<p>Easier: ${x.e}</p>` : ''}</div></details></li>`).join('')}</ul></div>`;
  }
  function credits() { view.innerHTML = `<div class="stack"><button class="ghost" data-tab="yoga">Back</button><h1>Photo credits</h1><p class="mut">Photos are from Wikimedia Commons, resized, and keep their own licences. The moving figures were made in Blender for this app, using the free MakeHuman person (CC0).</p><ul class="list">${Object.entries(CREDITS).map(([k, [by, lic, page, lu]]) => `<li style="padding:10px 0"><b>${esc(Object.values(POSES).find(p => p.photo === k)?.n || k)}</b><br><span class="sm">${esc(by)}, ${/^https?:/.test(lu) ? `<a href="${esc(lu)}" target="_blank" rel="noopener">${esc(lic)}</a>` : esc(lic)}, <a href="${esc(page)}" target="_blank" rel="noopener">source</a></span></li>`).join('')}</ul></div>`; }

  /* ---------- daily + PT ---------- */
  function daily() {
    const c = S.care, st = dailySteps(), n = floorToday(), wks = S.log.filter(x => ['floor', 'daily'].includes(x.type) && x.end > Date.now() - 14 * 864e5).length;
    view.innerHTML = `<div class="big"><header><h1>Daily and PT</h1><p class="mut">Short, easy work that supports your lifting.</p></header>
    <section class="stack"><h2>Physical therapy</h2>${S.pt.length ? `<ul class="list">${S.pt.map(x => `<li><button data-x="ptedit" data-id="${x.id}">${thumb(x)}<span class="grow">${esc(x.n)}<br><span class="mut sm">${amount(x)}. ${x.on ? DAYN[x.days] : 'Off'}</span></span></button></li>`).join('')}</ul>` : '<p class="mut">Add the exercises your physical therapist gave you. They will appear in your day at the right time.</p>'}<button class="wide" data-x="ptadd">Add an exercise</button>${S.pt.some(x => x.on) ? '<button class="ghost wide" data-x="pt" data-when="all">Do all of them now</button>' : ''}</section>
    <section class="stack"><h2>Daily routine</h2><p class="mut sm">${light() ? 'Light version today. ' : 'Full version today. '}It is shorter on lift days, and after any day you mark as too much.</p>${[['posture', 'Posture'], ['core', 'Core']].map(([k, t]) => `<div class="row sp"><span>${t}</span><button data-x="care" data-k="${k}" aria-pressed="${!!c[k]}" class="tog">${c[k] ? 'On' : 'Off'}</button></div>`).join('')}
    <ul class="list">${st.filter(x => x.side !== 'Right side').map(x => `<li><details style="background:none;padding:0"><summary>${thumb(x)}<span class="grow">${x.n}<br><span class="mut sm">${x.pulse ? `${x.pulse[2]} × ${x.pulse[0]} sec` : x.reps || x.sec + ' sec'}${x.side ? ', each side' : ''}</span></span></summary><div class="body">${pic(x)}<p>${x.c}</p></div></details></li>`).join('')}</ul>${st.length ? '<p class="mut sm">In the moving pictures, orange marks where you should feel the work or the stretch.</p><button class="wide" data-x="daily">Start the daily routine</button>' : ''}</section>
    <section class="stack"><h2>Pelvic floor</h2>${c.floor === 'on' ? `<p class="mut">${n} of ${c.perDay} sets done today.</p>${radio('stage', c.stage, FLOOR.map((f, i) => [i, f.n]))}<p class="mut sm">${FLOOR[c.stage].slow[2]} slow squeezes of ${FLOOR[c.stage].slow[0]} seconds, then ${FLOOR[c.stage].fast[2]} quick ones.${wks >= 20 && c.stage < 2 ? ' You have been steady for two weeks. Try the next stage if these feel easy.' : ''}</p><button class="wide" data-x="floor">Do a set now</button><label>Sets a day<select id="perday">${[1, 2, 3].map(i => `<option ${i === c.perDay ? 'selected' : ''}>${i}</option>`).join('')}</select></label><p class="mut sm">Changes can take 3 to 6 months. After that, one set a day keeps it up. Never practise by stopping your urine midstream.</p><button class="ghost wide" data-x="flooroff">Turn off</button>`
      : c.floor === 'no' ? '<div class="note">Squeezing exercises can make a tight pelvic floor worse. See a doctor or a pelvic health physical therapist first. They can check whether you need to strengthen or relax.</div><button class="ghost wide" data-x="floorask">Answer again</button>'
      : '<p>Before you start, do you have any of these?</p><p class="mut">Pelvic, groin or testicle pain. Pain when you pee or have sex. Trouble starting to pee. Ongoing constipation.</p><div class="two"><button data-x="floorok">None of these</button><button data-x="floorno">Yes, at least one</button></div>'}</section></div>`;
  }
  const DAYN = { lift: 'Lift days', yoga: 'Yoga days', most: 'Lift and yoga days', every: 'Every day' };
  let ed = null;
  function ptAdd() { view.innerHTML = `<div class="stack"><button class="ghost" data-tab="daily">Back</button><h1>Add an exercise</h1><button class="pri" data-x="ptnew">Type in my own</button><h2 style="margin-top:26px">Common shoulder exercises</h2><p class="mut sm">Only add ones your physical therapist has given you. You can change every number.</p><ul class="list">${PTLIB.map((x, i) => `<li><button data-x="ptlib" data-i="${i}">${thumb(x)}<span class="grow">${x.n}<br><span class="mut sm">${amount(x)}</span></span></button></li>`).join('')}</ul></div>`; }
  const num = (id, lab, v) => `<label>${lab}<input id="${id}" inputmode="numeric" value="${v}"></label>`, sel = (id, lab, v, o) => `<label>${lab}<select id="${id}">${o.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  function ptEdit() {
    const x = ed, isNew = !S.pt.some(y => y.id === x.id);
    view.innerHTML = `<div class="stack"><button class="ghost" data-tab="daily">Back</button><h1>${isNew ? 'New exercise' : 'Edit exercise'}</h1>${pic(x) ? `<div class="pose">${pic(x)}</div>` : ''}<label>Name<input id="pn" value="${esc(x.n)}" maxlength="60"></label><label>How to do it<input id="pc" value="${esc(x.c)}" maxlength="300"></label>
    <div class="two">${num('ps', 'Sets', x.sets)}${num('pr', 'Reps', x.reps)}</div>${num('ph', 'Hold for (seconds, 0 for none)', x.hold)}${sel('p2', 'Sides', x.two ? 1 : 0, [[0, 'Both together'], [1, 'Each side']])}${sel('pd', 'Which days', x.days, Object.entries(DAYN))}${sel('pw', 'On lift days', x.when || 'after', [['after', 'After lifting'], ['before', 'Before lifting']])}<p class="mut sm">Strengthening usually goes after lifting, so a small tired muscle is not holding up a heavy press. Do it first if your physical therapist said so.</p>${sel('pf', 'Moving picture', x.fig || '', [['', 'None'], ...FIGS.filter(f => ['pendulum', 'crossarm', 'sleeper', 'setting', 'row', 'extrot', 'introt', 'pullapart', 'wallangel', 'chintuck', 'doorway', 'thoracic', 'hipflexor', 'bridge', 'birddog', 'deadbug'].includes(f)).map(f => [f, FIGN[f]])])}${sel('po', 'In my plan', x.on ? 1 : 0, [[1, 'On'], [0, 'Off']])}
    <button class="pri" data-x="ptsave">Save</button>${isNew ? '' : '<button class="ghost wide" data-x="ptdel">Delete</button>'}</div>`;
  }
  const FIGN = { pendulum: 'Pendulum', crossarm: 'Crossover stretch', sleeper: 'Sleeper stretch', setting: 'Shoulder blades', row: 'Band row', extrot: 'Rotate out', introt: 'Rotate in', pullapart: 'Pull-apart', wallangel: 'Wall angel', chintuck: 'Chin tuck', doorway: 'Doorway stretch', thoracic: 'Upper back extension', hipflexor: 'Hip flexor stretch', bridge: 'Bridge', birddog: 'Bird dog', deadbug: 'Dead bug' };

  /* ---------- activity log + Apple Watch ---------- */
  let le = null;
  const loc = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  function logForm() {
    const x = le, isNew = !S.log.some(y => y.id === x.id), types = MANUAL.includes(x.type) ? MANUAL : [x.type, ...MANUAL];
    view.innerHTML = `<div class="stack"><button class="ghost" data-tab="${isNew ? 'today' : 'progress'}">Back</button><h1>${isNew ? 'Log activity' : 'Edit activity'}</h1><div class="chips">${types.map(t => `<button data-x="ltype" data-type="${t}" aria-pressed="${t === x.type}">${TYPES[t]}</button>`).join('')}</div>
    <label>Started<input id="lt" type="datetime-local" value="${loc(x.start)}"></label><div class="two"><label>Minutes<input id="lm" inputmode="decimal" value="${x.min ? Math.round(x.min) : ''}"></label>${DIST.includes(x.type) ? `<label>Distance (${km() ? 'km' : 'mi'})<input id="ld" inputmode="decimal" value="${x.mi ? (km() ? x.mi * 1.609344 : x.mi).toFixed(1) : ''}"></label>` : ''}</div><label>Notes<input id="ln" value="${esc(x.note || '')}" maxlength="200"></label>
    <button class="pri" data-x="lsave">Save</button>${isNew ? '<button class="ghost wide" data-tab="watch">Bring in from Apple Watch</button>' : '<button class="ghost wide" data-x="ldel">Delete</button>'}</div>`;
  }
  const keep = () => { const g = id => $('#' + id)?.value ?? '', n = id => parseFloat(g(id).replace(',', '.')) || 0; le.start = new Date(g('lt')).getTime() || Date.now(); le.min = n('lm'); if ($('#ld')) le.mi = n('ld') / (km() ? 1.609344 : 1); le.note = g('ln'); };
  function watch() {
    view.innerHTML = `<div class="stack"><button class="ghost" data-tab="settings">Back</button><h1>Apple Watch</h1><p>Apple does not let web apps read Health directly. There are two ways to bring workouts in. Repeats are ignored, and nothing leaves your phone.</p>
    <section class="card stack"><h2>Everyday: a Shortcut</h2><p class="mut">Run your shortcut, come back here and tap Paste.</p><button class="pri" data-x="paste">Paste workouts</button><textarea id="wt" rows="3" aria-label="Workout text" placeholder="Or paste the text here"></textarea><button class="wide" data-x="readtext">Add this text</button>
    <details style="background:var(--s2)"><summary>Set up the shortcut once</summary><div class="body" style="white-space:normal"><ol><li>Install the free app Actions by Sindre Sorhus and open it. Restart your phone if its actions do not appear in Shortcuts.</li><li>In Shortcuts, make a new shortcut and add Find Workout. Filter it to the last 7 days and allow access to workouts.</li><li>Add Repeat with Each. Inside it, add Format Date for the start date of Repeat Item, set to ISO 8601 with the time.</li><li>Still inside, add Text with these parts of Repeat Item and semicolons between them: type; formatted date; duration; distance.</li><li>After the repeat, add Combine Text with new lines, then Copy to Clipboard.</li></ol><p>A line should look like this:<br>Cycling; 2027-01-02T09:30:00-05:00; 65 min; 14.2 mi</p></div></details></section>
    <section class="card stack"><h2>Now and then: Health export</h2><p class="mut">In the Health app, tap your picture, then Export All Health Data. Save the zip to Files and choose it here. Large files can take a few minutes.</p><label>Health export file<input id="hx" type="file" accept=".zip,.xml,application/zip,text/xml" style="padding:10px"></label><p id="hxm" class="mut sm" role="status"></p></section></div>`;
  }
  // A short workout that ends just before lifting is the warm-up. Strength work during a lift belongs to that lift.
  function sortWarmups() { for (const x of S.log) if (x.src === 'watch' && !x.ed && x.type !== 'warmup' && x.type !== 'yoga' && x.min <= 30 && [...S.sessions, ...(S.active ? [S.active] : [])].some(s => s.start - x.end < 60 * 6e4 && s.start - x.end > -10 * 6e4)) { x.type = 'warmup'; x.title = TYPES.warmup; const m = S.log.find(y => y !== x && y.type === 'warmup' && y.src === 'manual' && same(y.start, x.start)); if (m) { x.note ||= m.note; m.gone = 1; } } S.log = S.log.filter(x => !x.gone); }
  function bring({ out, bad }) {
    let add = 0, old = 0; S.hk ||= [];
    for (const w of out) {
      const key = w.kind + Math.round(w.start / 6e4), end = w.start + w.min * 6e4; if (S.hk.includes(key)) { old++; continue; } S.hk.push(key);
      const s = w.kind === 'strength' && S.sessions.find(s => w.start < s.end && end > s.start); if (s && w.min > 20) { s.watch = Math.round(w.min); add++; continue; }
      const type = w.kind === 'strength' ? 'other' : w.kind, m = S.log.find(x => x.type === type && x.src !== 'watch' && Math.abs(x.start - w.start) < 3 * 36e5 && same(x.start, w.start));
      if (m) { Object.assign(m, { start: w.start, end, min: w.min, mi: w.mi || m.mi, src: 'watch', ed: 1 }); add++; continue; }
      S.log.push({ id: crypto.randomUUID(), type, title: TYPES[type] === 'Other' ? w.title : TYPES[type], start: w.start, end, min: w.min, mi: w.mi, src: 'watch' }); add++;
    }
    S.hk = S.hk.slice(-3000); S.log.sort((a, b) => a.end - b.end); sortWarmups(); save();
    toast(add ? `${add} workout${add > 1 ? 's' : ''} added${bad ? `, ${bad} could not be read` : ''}` : bad ? 'That text could not be read. Check the order: type; date; duration; distance.' : old ? 'Nothing new. You are up to date.' : 'No workouts found there.'); return add;
  }

  /* ---------- progress + plan ---------- */
  function progressTop() {
    const m = new Date(day0()); m.setDate(m.getDate() - (m.getDay() + 6) % 7); const wk = S.log.filter(x => x.end >= m), sum = (t, k) => wk.filter(x => t.includes(x.type)).reduce((a, x) => a + (x[k] || 0), 0), mi = sum(DIST, 'mi');
    return `<section class="stack"><h2>This week</h2><div class="tiles"><div><b class="num">${S.sessions.filter(x => x.end >= m).length}</b><span>lifts</span></div><div><b class="num">${Math.round(sum(['yoga'], 'min'))}</b><span>yoga minutes</span></div><div><b class="num">${mi ? (km() ? mi * 1.609344 : mi).toFixed(1) : Math.round(sum(DIST, 'min'))}</b><span>${mi ? (km() ? 'km' : 'miles') + ' outside' : 'minutes outside'}</span></div><div><b class="num">${new Set(wk.filter(x => ['daily', 'pt', 'floor'].includes(x.type)).map(x => day0(x.end))).size}</b><span>days of daily or PT work</span></div></div><button class="wide" data-x="log" data-type="bike">Log activity</button></section>`;
  }
  const activity = () => { const l = S.log.filter(x => x.type !== 'floor').slice().reverse().slice(0, 40); return l.length ? `<section><h2>Activity</h2><ul class="list">${l.map(x => `<li><button data-x="ledit" data-id="${x.id}"><span class="grow">${esc(x.type === 'yoga' && x.level ? `Yoga: ${x.title}` : x.title)}<br><span class="mut sm">${dt(x.end)}, ${line(x)}${x.note ? '. ' + esc(x.note) : ''}</span></span></button></li>`).join('')}</ul></section>` : ''; };
  const planForm = () => `<section class="stack" id="planform"><h2>Your week</h2>${WK.map(d => `<label>${DAYS[d]}<select data-plan="${d}">${Object.entries(PLAN).map(([k, n]) => `<option value="${k}" ${S.plan[d] === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</section><button class="wide" data-tab="watch">Apple Watch workouts</button>`;

  /* ---------- events ---------- */
  async function click(d) {
    if (d.set) { const v = d.val; if (d.set === 'easy') S.easy = v === 'true'; else if (d.set === 'stage') S.care.stage = +v; else if (d.set === 'feel') { const x = S.log.find(y => y.id === doneId); if (x) x.feel = v; } save(); render(); return true; }
    if (!d.x) return false; const c = S.care, busy = () => S.run && !confirm('Stop the routine you left and start this one?');
    switch (d.x) {
      case 'log': le = { id: crypto.randomUUID(), type: d.type, start: Date.now() - (d.type === 'warmup' ? 10 : 60) * 6e4, min: d.type === 'warmup' ? last('warmup')?.min || 10 : 0, src: 'manual' }; go('log'); break;
      case 'ledit': le = { ...S.log.find(x => x.id === d.id) }; go('log'); break;
      case 'ltype': keep(); le.type = d.type; render(); break;
      case 'lsave': { keep(); if (!(le.min > 0)) { toast('Enter how many minutes it took.'); break; } le.end = le.start + le.min * 6e4; if (!['yoga', 'daily', 'pt', 'floor'].includes(le.type) && !(le.src === 'watch' && le.type === 'other')) le.title = TYPES[le.type]; le.ed = 1; S.log = S.log.filter(x => x.id !== le.id).concat(le).sort((a, b) => a.end - b.end); save(); go(same(le.end) ? 'today' : 'progress'); toast('Saved'); break; }
      case 'ldel': if (confirm('Delete this activity?')) { S.log = S.log.filter(x => x.id !== le.id); save(); go('progress'); } break;
      case 'paste': try { const t = await navigator.clipboard.readText(); if (bring(fromText(t))) go('today'); } catch { toast('Paste the text in the box instead.'); $('#wt').focus(); } break;
      case 'readtext': if (bring(fromText($('#wt').value))) go('today'); break;
      case 'plan': go('settings'); $('#planform').scrollIntoView(); break;
      case 'yoga': if (!busy()) begin('yoga', YOGA[d.l].days[d.i].t, yogaSteps(d.l, +d.i), { level: d.l, day: +d.i }); break;
      case 'ylevel': yl = d.l; render(); break;
      case 'yup': S.yoga.level = d.l; yl = null; save(); render(); toast(`${YOGA[d.l].name} it is`); break;
      case 'yday': yday = { l: d.l, i: +d.i }; go('yogaday'); break;
      case 'daily': if (!busy()) begin('daily', 'Daily routine', dailySteps(), { floor: c.floor === 'on' }); break;
      case 'floor': if (!busy()) begin('floor', 'Pelvic floor set', floorSteps()); break;
      case 'pt': { const l = d.when === 'all' ? S.pt.filter(x => x.on) : plan() === 'lift' ? ptOn().filter(x => (x.when || 'after') === d.when) : ptOn(); if (!busy()) begin('pt', 'Physical therapy', ptSteps(l), { when: d.when === 'all' ? 'before' : d.when }); break; }
      case 'care': c[d.k] = !c[d.k]; save(); render(); break;
      case 'floorok': c.floor = 'on'; save(); render(); break;
      case 'floorno': c.floor = 'no'; save(); render(); break;
      case 'floorask': case 'flooroff': c.floor = ''; save(); render(); break;
      case 'ptadd': go('ptadd'); break;
      case 'ptnew': ed = { id: crypto.randomUUID(), n: '', c: '', sets: 2, reps: 10, hold: 0, days: 'most', when: 'after', on: true }; go('ptedit'); break;
      case 'ptlib': { const { kind, ...x } = PTLIB[d.i]; ed = { id: crypto.randomUUID(), ...x, when: 'after', on: true }; go('ptedit'); break; }
      case 'ptedit': ed = { ...S.pt.find(x => x.id === d.id) }; go('ptedit'); break;
      case 'ptsave': { const v = id => $('#' + id).value.trim(), n = (id, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v(id)) || 0)); if (!v('pn')) { toast('Give the exercise a name.'); break; } Object.assign(ed, { n: v('pn'), c: v('pc'), sets: n('ps', 1, 10), reps: n('pr', 1, 100), hold: n('ph', 0, 300), two: +v('p2'), days: v('pd'), when: v('pw'), fig: v('pf'), on: v('po') === '1' }); const i = S.pt.findIndex(x => x.id === ed.id); i < 0 ? S.pt.push(ed) : S.pt[i] = ed; save(); go('daily'); toast('Saved'); break; }
      case 'ptdel': if (confirm(`Delete ${ed.n}?`)) { S.pt = S.pt.filter(x => x.id !== ed.id); save(); go('daily'); } break;
      case 'hold': { const r = R(); if (r.left) { r.end = Date.now() + r.left * 1000; r.left = null; } else r.left = Math.max(.1, (r.end - Date.now()) / 1000); save(); $('#hold').textContent = r.left ? 'Carry on' : 'Pause'; tick(); break; }
      case 'did': move(1, true); break; case 'next': move(1); break; case 'prev': move(-1); break;
      case 'end': stop(false); break;
      case 'pauseleave': { const r = R(); if (r.end && !r.left) r.left = Math.max(.1, (r.end - Date.now()) / 1000); save(); awake(false); go('today'); break; }
      case 'backin': awake(true); go('run'); break;
    }
    return true;
  }
  async function change(t) {
    if (t.dataset.plan) { S.plan[t.dataset.plan] = t.value; save(); return true; }
    if (t.id === 'perday') { S.care.perDay = +t.value; save(); render(); return true; }
    if (t.id === 'hx' && t.files[0]) { const m = $('#hxm'); t.disabled = true; try { const r = await fromExport(t.files[0], Date.now() - 90 * 864e5, n => { m.textContent = `Reading, ${Math.round(n / 1e6)} MB so far. Keep the app open.`; }); m.textContent = `Found ${r.out.length} workouts from the last 90 days.`; bring(r); } catch (e) { console.error(e); m.textContent = 'That file could not be read. Choose the zip that the Health app made.'; } t.disabled = false; t.value = ''; return true; }
    return false;
  }
  return { screens: { yoga, yogaday: yogaDay, credits, daily, ptadd: ptAdd, ptedit: ptEdit, log: logForm, watch, run, ran }, click, change, extrasToday, weekRow, dayTitle, progressTop, activity, planForm, sortWarmups, photos: () => [...Object.keys(CREDITS).map(k => `yoga/${k}.jpg`), ...figFiles()] };
}
