import { loadPrograms, loadProgram, store, unlock as openVault, Locked, cacheAll } from './store.js';
import { method, plainSet, GLOSSARY } from './methods.js';
import { extras } from './extra.js';
const $ = s => document.querySelector(s), view = $('#view'), restEl = $('#rest'), tabs = $('#tabs');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = store.state;
const save = () => store.save();
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const ico = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const TICK = ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
let programs = [], P = null, tab = 'today', openWeek = null, preview = null;

/* ---------- program position ---------- */
const lvl = () => (P.levels.some(l => l.id === S.settings.level) ? S.settings.level : P.levels.find(l => l.default)?.id || P.levels[0].id);
const keys = () => P.order;
const dayOf = k => P.days[lvl()][k];
const cyc = () => S.settings.cycle[P.id] || 1;
const isDone = k => !!S.marks[`${P.id}|${cyc()}|${k}`];
function nextKey() {
  let last = -1, at = -1;
  keys().forEach((k, i) => { const t = S.marks[`${P.id}|${cyc()}|${k}`]; if (t && t >= at) { at = t; last = i; } });
  return keys()[last + 1] || null;
}
const label = k => { const [, w, d] = k.match(/w(\d+)d(\d+)/); return `Week ${w}, day ${d}`; };

/* ---------- steps: alternates merged, supersets linked ---------- */
function stepsOf(day) {
  const steps = []; let pend = [], sec = '';
  for (const b of day.blocks) {
    if (b.k === 'head') { sec = b.text; continue; }
    if (b.k === 'note') { pend.push(b.text); continue; }
    if (b.k !== 'ex') continue;
    const prev = steps[steps.length - 1];
    if (b.n && prev && prev.n === b.n && !pend.length) { prev.opts.push(b); continue; }
    steps.push({ n: b.n, sec, notes: pend, opts: [b], sup: b.circuit ? -1 : /^\d+[A-Z]$/.test(b.n || '') ? parseInt(b.n) : null }); pend = [];
  }
  return { steps, tail: pend };
}
const A = () => S.active;
let cur = null; // {day, steps}
function hydrate() { const d = P.days[A().level]?.[A().key]; cur = { day: d, ...stepsOf(d) }; }
const exAt = i => cur.steps[i].opts[A().pick[i] || 0];
const logs = i => A().sets.filter(s => s.step === i);
const nSets = e => e.er ? null : e.sets[1];
const minSets = e => e.sets[0];
function erDone(i) { const e = exAt(i), l = logs(i); return l.slice(1).reduce((a, s) => a + s.r, 0) >= e.er; }
const stepDone = i => { const e = exAt(i); return e.er ? logs(i).length > 0 && erDone(i) : logs(i).length >= nSets(e); };
const enough = i => { const e = exAt(i); return e.er ? stepDone(i) : logs(i).length >= minSets(e); };

/* ---------- plain-English load ---------- */
function loadHelp(e) {
  const l = e.load || ''; let m;
  if (/^BW$/i.test(l)) return ['Bodyweight', ''];
  if (m = l.match(/^([\d.]+)(?:-([\d.]+))? ?%1RM$/i)) {
    const rm = S.settings.oneRM[e.name], a = +m[1], b = m[2] ? +m[2] : null;
    return [`${m[1]}${b ? '–' + m[2] : ''}% of max`, rm ? `Your target: ${round(rm * a / 100)}${b ? '–' + round(rm * b / 100) : ''} ${S.settings.unit}` : 'Add your one-rep max in Settings to see the weight to load.'];
  }
  if (m = l.match(/^([\d.-]+) ?%BW$/i)) { const bw = +S.settings.bodyweight, a = parseFloat(m[1]); return [`${m[1]}% bodyweight`, bw ? `That is ${round(bw * a / 100)} ${S.settings.unit}` : 'Add your bodyweight in Settings to see the weight.']; }
  if (m = l.match(/^([\d-]+) ?RIR$/i)) return [`${m[1]} in reserve`, `Stop when you could still do ${m[1]} more good rep${m[1] === '1' ? '' : 's'}.`];
  if (m = l.match(/^([\d.-]+) ?RPE$/i)) return [`Effort ${m[1]}/10`, `RPE ${m[1]}: about ${/^\d+$/.test(m[1]) ? 10 - m[1] : 'a few'} reps left when you stop.`];
  if (m = l.match(/^([\d-]+) ?RM$/i)) return [`${m[1]} rep max`, `Use a weight you could lift ${m[1].replace('-', ' to ')} times and no more.`];
  if (m = l.match(/^([\d-]+) ?FF$/i)) return [`Fail at ${m[1]}`, `Use a weight that breaks your form at ${m[1].replace('-', ' to ')} reps.`];
  if (m = l.match(/^([\d-]+) ?WT$/i)) return [`${m[1]} lb`, ''];
  if (/^TBD$/.test(l)) return ['You pick the weight', ''];
  if (/^TBD|\[/.test(l)) return ['Varies by set', ''];
  return [l || '–', ''];
}
const LEVEL = ['', 'Easy', 'Reps left over', 'Until form slips', 'Nothing left'];
function howTo(e, idx, info) {
  const h = method(e, idx, info), same = idx > 0 && JSON.stringify(method(e, idx - 1, info)) === JSON.stringify(h);
  const body = `<p>${esc(h.text)}</p>${h.steps.length ? `<h4>${esc(h.name)}</h4><ol>${h.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}`;
  return `<div class="how" data-l="${h.level}"><div class="row sp"><span class="sm">When to stop</span>${h.level ? `<span class="meter" role="img" aria-label="Effort ${h.level} of 4: ${LEVEL[h.level]}">${[1, 2, 3, 4].map(n => `<i${n <= h.level ? ' class="on"' : ''}></i>`).join('')}</span>` : ''}</div><h3>${esc(h.title)}</h3>${same ? `<details><summary>${esc(h.name || 'Explain')}</summary>${body}</details>` : body}</div>`;
}
const glossary = () => GLOSSARY.map(([t, l]) => `<h3>${t}</h3><dl>${l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`).join('');
const round = x => { const s = S.settings.unit === 'kg' ? 2.5 : 5; return Math.round(x / s) * s; };
const inGroup = i => cur.steps[i].sup && cur.steps[i + 1]?.sup === cur.steps[i].sup;
const restLabel = (e, i) => e.er ? restText(e.rp) : inGroup(i) ? 'None' : e.restSeq ? e.restSeq.map(restText).join(', ') : e.rest ? restText(e.rest) : e.restSrc === 'minimal' ? 'Minimal' : 'As needed';
const restText = s => s >= 60 ? mmss(s) : s + ' sec';

/* ---------- sound + wake lock ---------- */
let ac, wl;
const unlock = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
function beep(f = 880, d = .16, at = 0) { if (!S.settings.sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.frequency.value = f; g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
async function awake(on) { try { if (on) wl ||= await navigator.wakeLock?.request('screen'); else { await wl?.release(); wl = null; } } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wl = null; if (A()) awake(true); tick(); } });
document.addEventListener('pointerdown', unlock, { passive: true });
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };

/* ---------- timers (clock-based, so they stay right if the phone sleeps) ---------- */
let lastBeep = null, mini = false;
function startTimer(sec, mode, next) { A().timer = { end: Date.now() + sec * 1000, total: sec, mode, next, }; lastBeep = null; mini = false; save(); drawRest(); }
function stopTimer() { if (A()) { A().timer = null; save(); } restEl.hidden = true; }
function drawRest() {
  const t = A()?.timer; if (!t || Date.now() - t.end > 6e5) { if (t) { A().timer = null; save(); } restEl.hidden = true; return; }
  restEl.hidden = false; const work = t.mode === 'work';
  restEl.className = mini ? 'min' : '';
  restEl.innerHTML = mini
    ? `<b class="num" id="clk"></b><div class="grow"><div id="rlab" class="sm"></div></div><button data-a="restmax">Expand</button><button data-a="skip">${work ? 'Stop' : 'Skip'}</button>`
    : `<div class="stack"><h2 id="rlab"></h2><p class="mut">${esc(t.next || '')}</p></div>
       <div class="clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" stroke="currentColor" opacity=".15" stroke-width="5"/><circle id="ring" cx="50" cy="50" r="46" stroke="var(--acc)" stroke-width="5" pathLength="1" stroke-dasharray="1"/></svg><b class="num" id="clk"></b></div>
       <div class="btns"><button data-a="less">−15 sec</button><button data-a="more">+30 sec</button><button class="pri" data-a="skip">${work ? 'Stop and enter reps' : 'Start next set'}</button><button class="ghost" style="grid-column:1/-1" data-a="restmin">Show the exercise</button></div>`;
  tick();
}
function tick() {
  const t = A()?.timer; if (!t || restEl.hidden) return;
  const left = (t.end - Date.now()) / 1000, work = t.mode === 'work', c = $('#clk'); if (!c) return;
  const over = left <= 0;
  c.textContent = over ? '+' + mmss(-left) : mmss(left);
  $('#rlab').textContent = work ? (over ? 'Time. Stop there.' : 'Work') : over ? 'Go. Next set.' : t.mode === 'rp' ? 'Quick breather' : 'Rest';
  restEl.classList.toggle('go', over);
  const r = $('#ring'); if (r) r.style.strokeDashoffset = 1 - Math.max(0, Math.min(1, left / t.total));
  const s = Math.ceil(left);
  if (s !== lastBeep) { if (s > 0 && s <= 3) beep(660); if (s === 0 && lastBeep !== null) { beep(990, .5); beep(990, .5, .25); } lastBeep = s; }
}
setInterval(tick, 200);

/* ---------- screens ---------- */
const TABS = [['today', 'Today', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'], ['program', 'Lift', '<path d="M4 12h2M18 12h2M6 8v8M18 8v8M9 6v12M15 6v12M9 12h6"/>'], ['yoga', 'Yoga', '<circle cx="12" cy="5" r="2"/><path d="M12 9v6M12 11l-6 4M12 11l6 4M5 19c3 1 5-1 7-4 2 3 4 5 7 4"/>'], ['daily', 'Daily', '<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.600 12 20 12 20z"/>'], ['progress', 'Progress', '<path d="M4 19h16M6 15l4-4 3 3 5-7"/>']];
const GEAR = '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>';
const PARENT = { preview: 'program', yogaday: 'yoga', credits: 'yoga', ptadd: 'daily', ptedit: 'daily' };
function render() {
  if (tab === 'run' && !S.run) tab = 'today';
  const inWork = (A() && tab === 'work') || tab === 'run';
  tabs.hidden = inWork || !P;
  tabs.innerHTML = TABS.map(([id, n, p]) => `<button data-tab="${id}" ${(PARENT[tab] || tab) === id ? 'aria-current="page"' : ''}>${ico(p)}${n}</button>`).join('');
  if (inWork && tab === 'work') return work();
  restEl.hidden = true;
  ({ today, program, progress, settings, preview: previewDay, done: summary, ...X.screens })[tab]();
}
const go = t => { tab = t; render(); scrollTo(0, 0); };

function weekStrip(w) {
  const n = nextKey();
  return `<div class="week">${keys().filter(k => k.startsWith(`w${w}d`)).map(k => { const d = dayOf(k), dn = k.split('d')[1]; return `<button class="day ${d.off ? 'rest' : ''} ${isDone(k) ? 'done' : ''} ${k === n ? 'next' : ''}" data-day="${k}" aria-label="Day ${dn}: ${esc(d.t)}${isDone(k) ? ', done' : ''}"><b>${dn}</b>${d.off ? 'Rest' : esc(short(d.t))}</button>`; }).join('')}</div>`;
}
const short = t => { const m = t.match(/\b(pull|push|legs|zen|challenge|conditioning|strength|body|regeneration)\b/i); const w = (m ? m[1] : t.split(' ')[0]).toLowerCase(); return ({ regeneration: 'Regen', conditioning: 'Cond.', challenge: 'Test', strength: 'Lift' })[w] || w[0].toUpperCase() + w.slice(1, 6); };

function today() {
  // The next training day. The program's own rest days are skipped, because your week decides when you rest.
  const n = nextKey(), k = n && keys().slice(keys().indexOf(n)).find(x => !dayOf(x).off), e = X.extrasToday(), did = S.sessions.filter(s => new Date(s.end).toDateString() === new Date().toDateString()), isLift = e.p === 'lift';
  let hero = '';
  if (A()) hero = `<section class="card stack"><div><h2>${esc(P.id === A().prog ? P.days[A().level][A().key].t : 'Workout in progress')}</h2><p class="mut sm">Started ${new Date(A().start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, ${A().sets.length} sets logged</p></div><button class="pri" data-a="resume">Resume workout</button></section>`;
  else if (did.length) hero = did.map(s => `<div class="todo ok"><span class="tick">${TICK}</span><div class="grow"><b>${esc(s.title)}</b><p class="mut sm">${s.sets.length} sets, ${s.watch || mins(s)} min</p></div></div>`).join('');
  else if (!k) hero = `<section class="card stack"><div><h2>Program finished</h2><p class="mut sm">Run it again or pick another program in Settings.</p></div><button class="${isLift ? 'pri' : 'wide'}" data-a="restart">Start again from week 1</button></section>`;
  else if (isLift) { const d = dayOf(k), st = stepsOf(d).steps; hero = `<section class="card stack"><div><h2>${esc(d.t)}</h2><p class="mut sm">${esc(P.name)}, ${label(k).toLowerCase()}. ${st.length} exercises.${d.eq ? '<br>' + esc(d.eq) : ''}</p></div>${st.length ? `<button class="pri" data-skip="${k}">Start workout</button>` : ''}<button class="wide" data-day="${k}">See the full workout</button></section>`; }
  const r = S.run, now = new Date();
  view.innerHTML = `<div class="stack"><header class="row sp"><div><p class="mut">${now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p><h1>${X.dayTitle()}</h1></div><button class="gear" data-tab="settings" aria-label="Settings">${ico(GEAR)}</button></header>${X.weekRow()}
  ${r ? `<section class="card stack"><div><h2>${esc(r.title)}</h2><p class="mut sm">Paused at step ${r.at + 1} of ${r.steps.length}</p></div><button class="wide" data-x="backin">Carry on</button></section>` : ''}
  ${e.before}${e.pri}${hero}${e.after}
  <section class="stack" style="margin-top:26px"><h2>Something else today</h2><div class="two"><button data-x="log" data-type="bike">Log activity</button>${isLift || did.length || !k || A() ? '<button data-tab="yoga">Do yoga</button>' : `<button data-day="${k}">Lift instead</button>`}</div></section>
  ${unsaved() >= 10 ? `<div class="note stack"><p>${unsaved()} entries are only on this phone. Save a backup to iCloud Drive so you can't lose them.</p><button class="wide" data-a="export">Save a backup</button></div>` : ''}</div>`;
}
const P0 = id => programs.find(p => p.id === id);

function program() {
  const n = nextKey(); const cw = openWeek || (n || 'w1d1').match(/w(\d+)/)[1];
  const weeks = [...new Set(keys().map(k => k.match(/w(\d+)/)[1]))];
  let h = `<div class="stack"><h1>${esc(P.name)}</h1>`;
  if (P.levels.length > 1) h += `<div class="chips">${P.levels.map(l => `<button data-level="${l.id}" aria-pressed="${l.id === lvl()}">${esc(l.name)}</button>`).join('')}</div>`;
  let ph = '';
  for (const w of weeks) { const p = dayOf(`w${w}d1`)?.phase; if (p && p !== ph) { h += `<h2 style="margin-top:26px">${esc(p)}</h2>`; ph = p; } h += `<p class="mut sm">Week ${w}${w === cw ? ', current' : ''}</p>${weekStrip(w)}`; }
  view.innerHTML = h + '</div>';
}

function media(e, id) {
  if (e.video) return `<div class="media"><video src="${esc(e.video)}" muted loop autoplay playsinline preload="metadata" aria-label="${esc(e.name)} demo"></video></div>`;
  if (e.image) return `<div class="media"><img src="${esc(e.image)}" alt="${esc(e.name)}"></div>`;
  return '';
}
const site = (prog, level, key) => { const [, w, d] = key.match(/w(\d+)d(\d+)/); return `https://portal.athleanx.com/programs/index/${encodeURIComponent(level)}/w${w}/d${d}/v1`; };
const setTxt = e => e.er ? `1 + ${e.er} rep` : e.sets[0] === e.sets[1] ? e.sets[0] : e.sets.join('–');

function previewDay() {
  const k = preview, d = dayOf(k), { steps, tail } = stepsOf(d);
  view.innerHTML = `<div class="stack"><button class="ghost" data-tab="program">Back</button><header><h1>${esc(d.t)}</h1><p class="mut">${label(k)}${isDone(k) ? ', done' : ''}</p></header>
  ${steps.length && !A() ? `<button class="pri" data-start="${k}">Start workout</button>` : ''}
  <button class="ghost wide" data-${isDone(k) ? 'unmark' : 'mark'}="${k}">${isDone(k) ? 'Mark as not done' : 'Mark as done without logging'}</button>
  ${d.eq ? `<p><span class="mut">You need: </span>${esc(d.eq)}</p>` : ''}${d.rest ? `<details><summary>Rest rules</summary><div class="body">${esc(d.rest)}</div></details>` : ''}
  ${d.info ? `<details><summary>Coach's instructions</summary><div class="body">${esc(d.info)}</div></details>` : ''}
  <p><a href="${site(P.id, lvl(), k)}" target="_blank" rel="noopener">Watch the walkthrough on AthleanX</a></p>
  ${d.missing ? `<div class="note">${esc(d.missing)}</div>` : ''}
  <ul class="list">${steps.map((s, i) => (s.sec && s.sec !== steps[i - 1]?.sec ? `<li style="padding:18px 0 6px"><h3>${esc(s.sec)}</h3></li>` : '') + s.opts.map((e, j) => `<li><details style="background:none;padding:0"><summary><span class="n">${esc(s.n || i + 1)}</span><span class="grow">${j ? '<span class="mut">or </span>' : ''}${esc(e.name)}<br><span class="mut sm">${setTxt(e)} sets, ${esc(e.reps || '')}</span></span></summary><div class="body">${media(e).replace('class="media"', 'class="media" style="margin:0 0 10px"').replace('autoplay', 'controls')}${howTo(e, 0, d.info)}${esc([loadHelp(e).filter(Boolean).join('. '), e.breakdown?.map((b, x) => `Set ${x + 1}: ${plainSet(b)}`).join('\n'), P.ex[e.id]?.d].filter(Boolean).join('\n\n'))}</div></details></li>`).join('')).join('')}</ul>
  ${tail.map(t => `<div class="note">${esc(t)}</div>`).join('')}</div>`;
}

/* ---------- workout ---------- */
function start(k) { S.active = { id: crypto.randomUUID(), prog: P.id, cycle: cyc(), level: lvl(), key: k, start: Date.now(), at: 0, sets: [], pick: {}, timer: null }; save(); hydrate(); awake(true); go('work'); }
function prevSets(name) { for (let i = S.sessions.length - 1; i >= 0; i--) { const x = S.sessions[i].sets.filter(s => s.name === name); if (x.length) return x; } return []; }
let draft = {};
function defaults(i) {
  const e = exAt(i), l = logs(i), p = prevSets(e.name), idx = l.length, m = l.at(-1);
  const rm = S.settings.oneRM[e.name], pc = (e.breakdown?.[idx]?.match(/([\d.]+)%/) || e.load?.match(/^([\d.]+)(?:-[\d.]+)? ?%1RM/) || [])[1];
  const top = +(String(e.breakdown?.[idx]?.match(/^(\d+)(?:-(\d+))?/)?.slice(1).filter(Boolean).at(-1) ?? e.reps?.match(/^(\d+)(?:-(\d+))?/)?.slice(1).filter(Boolean).at(-1) ?? 0));
  const w = rm && pc ? round(rm * pc / 100) : m ? m.w : p[idx]?.w ?? p.at(-1)?.w ?? 0;
  return { w, r: e.er ? (idx ? Math.max(1, Math.min(m.r, 5)) : +(e.load?.match(/^\d+/)?.[0] || top)) : p[idx]?.r || top || 0 };
}
function work() {
  if (!cur) hydrate();
  const i = A().at, s = cur.steps[i], e = exAt(i), [lt, lh] = loadHelp(e), how = P.ex[e.id]?.d, next = cur.steps[i + 1];
  draft = defaults(i);
  const longReps = !e.er && (e.reps || '').length > 12, shortReps = longReps ? (e.reps.match(/^\d+(?= (PAUSED|\(|REP STATIC))/)?.[0] || '') : e.reps;
  view.innerHTML = `<div class="stack"><div class="row sp"><button class="ghost" data-a="leave">Pause</button><span class="mut num">${i + 1} of ${cur.steps.length}</span><button class="ghost" data-a="finish">Finish</button></div>
  <div class="bar"><i style="width:${cur.steps.filter((_, j) => stepDone(j)).length / cur.steps.length * 100}%"></i></div>${media(e)}
  <header>${s.sec ? `<p class="mut">${esc(s.sec)}</p>` : ''}<h1>${esc(e.name)}</h1>${s.sup ? `<p class="mut">${s.sup < 0 ? 'Circuit' : `Superset ${esc(s.n)}`}: one set, then straight to the next exercise.</p>` : ''}</header>
  ${s.opts.length > 1 ? `<div class="chips">${s.opts.map((o, j) => `<button data-pick="${j}" aria-pressed="${j === (A().pick[i] || 0)}">${esc(o.name)}</button>`).join('')}</div>` : ''}
  <div class="facts"><div><span>${e.er ? 'First set' : esc(e.setsLabel || 'Sets')}</span><b>${e.er ? 'To failure' : setTxt(e)}</b></div>${e.er ? `<div><span>Then</span><b>${e.er} more reps</b></div>` : !shortReps && longReps ? '' : `<div><span>${esc(e.repsLabel || 'Reps')}</span><b>${esc((shortReps || '–').replace(/\(EA\)/i, 'each side').replace(/^(to )?failure/i, 'To failure'))}</b></div>`}<div><span>Rest</span><b>${restLabel(e, i)}</b></div></div>
  <section id="how"></section>
  <section id="log" class="stack"></section>
  ${lh && !/RIR|RPE/.test(e.load) ? `<div class="note"><b style="color:var(--ink)">${esc(lt)}</b>\n${esc(lh)}</div>` : ''}
  ${s.notes.map(n => `<div class="note">${esc(n)}</div>`).join('')}
  ${e.notes ? `<details><summary>AthleanX’s notes</summary><div class="body">${esc(e.notes)}</div></details>` : ''}
  ${how ? `<details><summary>How to do it</summary><div class="body">${esc(how)}</div></details>` : ''}
  <p><a href="${site(A().prog, A().level, A().key)}" target="_blank" rel="noopener">${e.video ? 'Walkthrough' : 'Watch this demo'} on AthleanX</a></p>
  <details><summary>What the lifting terms mean</summary><div class="body terms">${glossary()}</div></details>
  <details><summary>All exercises</summary><div class="body"><ul class="list">${cur.steps.map((x, j) => `<li><button data-step="${j}"><span class="n">${stepDone(j) ? `<span style="color:var(--ok);width:24px;display:block">${TICK}</span>` : esc(x.n || j + 1)}</span>${esc(exAt(j).name)}</button></li>`).join('')}</ul></div></details>
  </div><div class="foot"><div class="row" id="foot"></div></div>`;
  view.querySelector('.media video')?.addEventListener('error', ev => { ev.target.parentElement.innerHTML = '<div class="err">The demo could not load. Check your connection, or open it on AthleanX below.</div>'; });
  view.querySelector('.media img')?.addEventListener('error', ev => ev.target.parentElement.remove());
  drawLog(); drawRest();
}
function drawLog() {
  const i = A().at, e = exAt(i), l = logs(i), p = prevSets(e.name), u = S.settings.unit, idx = l.length, d = draft;
  const fmt = s => `${s.w ? `${s.w} ${u} × ` : ''}${s.r}${s.w ? '' : ' reps'}`;
  let rows = l.map((s, j) => `<button class="set num" data-del="${s.id}" aria-label="Set ${j + 1}, ${fmt(s)}. Tap to remove"><span class="tick">${TICK}</span><span class="grow">${fmt(s)}</span><span class="mut sm">${e.er && !j ? 'Ignition set' : ''}${p[j] ? ` last time ${fmt(p[j])}` : ''}</span></button>`).join('');
  const erGot = e.er ? l.slice(1).reduce((a, s) => a + s.r, 0) : 0;
  let now = '';
  if (!stepDone(i)) {
    const t = e.er ? (idx ? `Effective reps: ${erGot} of ${e.er}` : 'Ignition set, to form failure') : `Set ${idx + 1} of ${nSets(e)}${idx >= minSets(e) ? ' (optional)' : ''}`;
    now = `<div class="now stack"><div><div class="row sp"><h2>${t}</h2><span class="mut sm">${/RIR|RPE/.test(e.load) ? '' : esc(loadHelp(e)[0])}</span></div>${e.breakdown?.[idx] && !e.breakdown[idx].includes('→') ? `<p>${esc(plainSet(e.breakdown[idx]))}</p>` : ''}${p[idx] ? `<p class="mut num">Last time: ${fmt(p[idx])}</p>` : ''}</div>
    ${e.work ? `<button class="wide" data-a="work">Start the ${mmss(e.work)} clock</button>` : ''}
    <div class="two"><div class="step"><button data-inc="w" data-by="-1" aria-label="Less weight">−</button><input id="w" inputmode="decimal" value="${d.w || 0}" aria-label="Weight"><button data-inc="w" data-by="1" aria-label="More weight">+</button><label for="w">${d.w ? u : `${u} (0 = bodyweight)`}</label></div>
    <div class="step"><button data-inc="r" data-by="-1" aria-label="Fewer reps">−</button><input id="r" inputmode="numeric" value="${d.r || 0}" aria-label="Reps"><button data-inc="r" data-by="1" aria-label="More reps">+</button><label for="r">reps</label></div></div>
    ${!e.rest && !e.er ? '<button class="ghost wide" data-a="manual">Rest for 60 seconds</button>' : ''}</div>`;
    if (!e.er) for (let j = idx + 1; j < nSets(e); j++) rows += `<div class="set"><span class="dot">${j + 1}</span><span class="grow mut">${esc(plainSet(e.breakdown?.[j]) || e.reps || '')}</span>${j >= minSets(e) ? '<span class="mut sm">optional</span>' : ''}</div>`;
  } else now = `<p class="mut">All sets done.</p><button class="wide" data-a="extra">Add another set</button>`;
  $('#log').innerHTML = `${now}<div>${rows}</div>`;
  $('#how').innerHTML = howTo(e, e.er ? idx : Math.min(idx, nSets(e) - 1), cur.day.info);
  const more = cur.steps.findIndex((_, j) => j > i && !stepDone(j)), arrow = (j, lab, p) => `<button class="ghost" data-step="${j}" aria-label="${lab}" ${cur.steps[j] ? '' : 'disabled style="opacity:.35"'}>${ico(p).replace('<svg', '<svg width="24" height="24" style="display:block"')}</button>`;
  $('#foot').innerHTML = arrow(i - 1, 'Previous exercise', '<path d="M15 5l-7 7 7 7"/>') + (stepDone(i) ? (more < 0 ? '<button class="pri grow" data-a="finish">Finish workout</button>' : `<button class="pri grow" data-step="${more}">Next exercise</button>`) : '<button class="pri grow" data-a="log">Log set</button>') + arrow(i + 1, 'Next exercise', '<path d="M9 5l7 7-7 7"/>');
}
const read = () => { draft.w = Math.max(0, parseFloat($('#w').value.replace(',', '.')) || 0); draft.r = Math.max(0, parseInt($('#r').value) || 0); };
function logSet() {
  read(); if (!draft.r) return toast('Enter how many reps you did.');
  const i = A().at, e = exAt(i), best = bestFor(e.name);
  const s = { id: crypto.randomUUID(), step: i, name: e.name, w: draft.w, r: draft.r, t: Date.now() };
  A().sets.push(s); save();
  const est = e1(s); if (est && best && est > best) toast(`New best: ${s.w} ${S.settings.unit} × ${s.r}`);
  // where next?
  const st = cur.steps, me = st[i];
  if (me.sup) {
    const grp = st.map((x, j) => j).filter(j => st[j].sup === me.sup), pos = grp.indexOf(i), round = logs(i).length;
    const on = grp.slice(pos + 1).find(j => logs(j).length < round && !stepDone(j));
    if (on !== undefined) { A().at = on; save(); render(); scrollTo(0, 0); return toast(`No rest. Straight into ${exAt(on).name}`); }
    const back = grp.find(j => !stepDone(j));
    if (back !== undefined) { A().at = back; save(); render(); scrollTo(0, 0); return e.rest && startTimer(e.rest, 'rest', `Next: ${exAt(back).name}, round ${logs(back).length + 1}`); }
  }
  if (!stepDone(i)) { draft = defaults(i); drawLog(); const sec = e.er ? e.rp : e.restSeq?.[logs(i).length - 1] ?? e.rest; return sec && startTimer(sec, e.er ? 'rp' : 'rest', e.er ? `${e.er - logs(i).slice(1).reduce((a, x) => a + x.r, 0)} effective reps to go` : `Next: set ${logs(i).length + 1} of ${nSets(e)}`); }
  const nx = st.findIndex((_, j) => j > i && !stepDone(j));
  if (nx < 0) { render(); return toast('Last set done. Tap Finish to save it.'); }
  A().at = nx; save(); render(); scrollTo(0, 0);
  if (e.restAfter || e.rest) startTimer(e.restAfter || e.rest, 'rest', `Next: ${exAt(nx).name}`);
}
const e1 = s => s.w > 0 && s.r > 0 && s.r <= 12 ? (s.r === 1 ? s.w : s.w * (1 + s.r / 30)) : 0;
const bestFor = n => Math.max(0, ...S.sessions.flatMap(x => x.sets).concat(A()?.sets || []).filter(s => s.name === n).map(e1));
let fin = null;
function finish() {
  const a = A(); if (!a.sets.length) { if (confirm('Nothing is logged yet. Close this workout?')) { S.active = null; cur = null; save(); awake(false); stopTimer(); go('today'); } return; }
  const left = cur.steps.filter((_, i) => !enough(i)).length;
  if (left && !confirm(`${left} exercise${left > 1 ? 's are' : ' is'} not finished. Save the workout anyway?`)) return;
  const old = {}; S.sessions.forEach(x => x.sets.forEach(s => old[s.name] = Math.max(old[s.name] || 0, e1(s))));
  fin = { id: a.id, prog: a.prog, cycle: a.cycle, level: a.level, key: a.key, title: cur.day.t, start: a.start, end: Date.now(), sets: a.sets };
  fin.prs = [...new Set(a.sets.filter(s => old[s.name] && e1(s) > old[s.name]).map(s => s.name))];
  S.sessions.push(fin); X.sortWarmups(); S.marks[`${a.prog}|${a.cycle}|${a.key}`] = Date.now(); S.active = null; cur = null; save(); awake(false); restEl.hidden = true; go('done');
}
const mins = x => { const t = [x.start, ...x.sets.map(s => s.t)]; return Math.max(1, Math.round(t.slice(1).reduce((a, v, i) => a + Math.min(v - t[i], 9e5), 0) / 6e4)); }; // a pause counts for 15 min at most
const vol = x => x.sets.reduce((a, s) => a + s.w * s.r, 0);
function summary() {
  view.innerHTML = `<div class="big"><header><h1>${esc(fin.title)} is done</h1><p class="mut">That is ${S.sessions.length} workout${S.sessions.length > 1 ? 's' : ''} logged.</p></header><div class="tiles"><div><b class="num">${mins(fin)}</b><span>minutes</span></div><div><b class="num">${fin.sets.length}</b><span>sets</span></div><div><b class="num">${vol(fin).toLocaleString()}</b><span>${S.settings.unit} lifted</span></div><div><b class="num">${fin.prs.length}</b><span>new bests</span></div></div>${fin.prs.length ? `<section class="stack"><h2>New bests</h2>${fin.prs.map(n => `<p>${esc(n)}</p>`).join('')}</section>` : ''}<button class="pri" data-tab="today">Done</button></div>`;
}

/* ---------- progress ---------- */
let pick = null;
function progress() {
  const ss = S.sessions; if (!ss.length) { view.innerHTML = `<div class="big"><h1>Progress</h1>${X.progressTop()}<p class="mut">Finish your first lifting workout and your lifts will show up here.</p>${X.activity()}</div>`; return; }
  const names = [...new Set(ss.flatMap(s => s.sets.map(x => x.name)))].sort(); if (!names.includes(pick)) pick = ss.at(-1).sets[0].name;
  const weighted = ss.some(s => s.sets.some(x => x.name === pick && e1(x)));
  const pts = ss.map(s => { const x = s.sets.filter(y => y.name === pick); if (!x.length) return null; const v = Math.max(...x.map(weighted ? e1 : y => y.r)); const b = x.reduce((a, c) => (weighted ? e1(c) > e1(a) : c.r > a.r) ? c : a); return v ? { t: s.end, v: Math.round(v), b } : null; }).filter(Boolean);
  const wk = {}; ss.forEach(s => { const d = new Date(s.end); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); wk[d.toDateString()] = 1; });
  let streak = 0; const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); if (!wk[d.toDateString()]) d.setDate(d.getDate() - 7); while (wk[d.toDateString()]) { streak++; d.setDate(d.getDate() - 7); }
  view.innerHTML = `<div class="big"><h1>Progress</h1>${X.progressTop()}<div class="tiles"><div><b class="num">${ss.length}</b><span>lifting workouts</span></div><div><b class="num">${streak}</b><span>week${streak === 1 ? '' : 's'} in a row</span></div></div>
  <section class="stack"><h2>By exercise</h2><select id="pick" aria-label="Exercise">${names.map(n => `<option ${n === pick ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><p class="mut sm" id="tip">${weighted ? `Estimated one-rep max, ${S.settings.unit}` : 'Most reps in a set'}</p>${chart(pts)}
  <table><thead><tr><th>Date</th><th>Best set</th><th>${weighted ? 'Est. max' : 'Reps'}</th></tr></thead><tbody>${pts.slice(-8).reverse().map(p => `<tr><td>${dt(p.t)}</td><td>${p.b.w ? p.b.w + ' × ' : ''}${p.b.r}</td><td>${p.v}</td></tr>`).join('')}</tbody></table></section>
  ${X.activity()}<section><h2>Lifting history</h2><ul class="list">${ss.slice().reverse().slice(0, 40).map(s => `<li><details style="background:none;padding:0"><summary><span class="grow">${esc(s.title)}<br><span class="mut sm">${dt(s.end)}, ${s.sets.length} sets, ${mins(s)} min</span></span></summary><div class="body num">${esc([...new Set(s.sets.map(x => x.name))].map(n => n + ': ' + s.sets.filter(x => x.name === n).map(x => (x.w ? x.w + '×' : '') + x.r).join(', ')).join('\n'))}</div></details></li>`).join('')}</ul></section></div>`;
  const el = $('.chart'); el?.addEventListener('pointermove', hov); el?.addEventListener('pointerdown', hov);
  function hov(ev) { const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 340; const c = [...el.querySelectorAll('circle')].reduce((a, b) => Math.abs(b.cx.baseVal.value - x) < Math.abs(a.cx.baseVal.value - x) ? b : a); const p = pts[c.dataset.i]; $('#tip').textContent = `${dt(p.t)}: ${p.v} (${p.b.w ? p.b.w + ' × ' : ''}${p.b.r})`; const l = el.querySelector('#xh'); l.setAttribute('x1', c.cx.baseVal.value); l.setAttribute('x2', c.cx.baseVal.value); l.setAttribute('opacity', 1); }
}
const dt = t => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
function chart(p) {
  if (p.length < 2) return '<p class="mut">Log this exercise twice to see a trend.</p>';
  const lo = Math.min(...p.map(x => x.v)), hi = Math.max(...p.map(x => x.v)), pad = Math.max((hi - lo) * .2, 2), a = lo - pad, b = hi + pad;
  const X = i => 14 + i / (p.length - 1) * 280, Y = v => 150 - (v - a) / (b - a) * 130;
  return `<svg class="chart" viewBox="0 0 340 176" role="img" aria-label="Trend from ${p[0].v} to ${p.at(-1).v}"><g stroke="var(--line)" stroke-width="1"><path d="M14 150H326"/></g><line id="xh" y1="14" y2="150" stroke="var(--ink3)" stroke-width="1" opacity="0"/><polyline points="${p.map((x, i) => X(i) + ',' + Y(x.v)).join(' ')}" stroke="var(--acc)"/>${p.map((x, i) => `<circle data-i="${i}" cx="${X(i)}" cy="${Y(x.v)}" r="4.5" fill="var(--acc)" stroke="var(--bg)"/>`).join('')}<g fill="var(--ink2)" stroke="none" font-size="12"><text x="14" y="168">${dt(p[0].t)}</text><text x="294" y="168" text-anchor="middle">${dt(p.at(-1).t)}</text><text x="304" y="${Y(p.at(-1).v) + 4}" fill="var(--ink)" font-weight="600">${p.at(-1).v}</text></g></svg>`;
}

/* ---------- settings ---------- */
function settings() {
  const rm = new Set(); Object.values(P.days).forEach(l => Object.values(l).forEach(d => d.blocks.forEach(b => b.k === 'ex' && /%1RM/.test(b.load || '') && !/warm-up/.test(b.name) && rm.add(b.name))));
  view.innerHTML = `<div class="big"><div class="stack"><button class="ghost" data-tab="today">Back</button><h1>Settings</h1></div><section class="stack"><h2>Lifting</h2><label>Program<select id="prog">${programs.map(p => `<option value="${p.id}" ${p.id === P.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
  ${P.levels.length > 1 ? `<label>Level<select id="level">${P.levels.map(l => `<option value="${l.id}" ${l.id === lvl() ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>` : ''}
  <label>Units<select id="unit"><option ${S.settings.unit === 'lb' ? 'selected' : ''}>lb</option><option ${S.settings.unit === 'kg' ? 'selected' : ''}>kg</option></select></label>
  <label>Timer sound<select id="sound"><option value="1" ${S.settings.sound ? 'selected' : ''}>On</option><option value="" ${S.settings.sound ? '' : 'selected'}>Off</option></select></label>
  <label>Bodyweight (${S.settings.unit})<input id="bw" inputmode="decimal" value="${S.settings.bodyweight || ''}"></label></section>
  ${rm.size ? `<section class="stack"><h2>One-rep maxes</h2><p class="mut sm">Used to work out the weight for lifts written as a percentage.</p>${[...rm].sort().map(n => `<label>${esc(n)}<input data-rm="${esc(n)}" inputmode="decimal" value="${S.settings.oneRM[n] || ''}"></label>`).join('')}</section>` : ''}
  ${X.planForm()}
  <section class="stack"><h2>Your data</h2><p class="mut sm">Your progress is only on this phone. ${S.backedUp ? `Last backup ${dt(S.backedUp)}, ${unsaved()} entries since.` : 'No backup yet.'} Save one to iCloud Drive now and then.</p><button class="wide" data-a="export">Save a backup file</button><label class="mut sm">Restore from a backup<input id="imp" type="file" accept="application/json" style="padding:10px"></label><button class="ghost wide" data-a="restart">Restart this program from week 1</button></section></div>`;
}

async function backup() {
  const name = `iron-log-${new Date().toISOString().slice(0, 10)}.json`, f = new File([JSON.stringify({ ...S, active: null, run: null, backedUp: Date.now() })], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast('The backup was not saved. Try again.'); return; } }
  else { const u = URL.createObjectURL(f); Object.assign(document.createElement('a'), { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  S.backedUp = Date.now(); save(); render(); toast('Backup saved');
}
const unsaved = () => [...S.sessions, ...S.log].filter(x => x.end > (S.backedUp || 0)).length;
const X = extras({ S, save, view, $, esc, go, toast, beep, awake, dt, mins, TICK, render, lift: { names: () => { const td = S.sessions.filter(s => new Date(s.end).toDateString() === new Date().toDateString()); if (td.length) return td.flatMap(s => s.sets.map(x => x.name)); const n = nextKey(), k = A() && A().prog === P.id ? A().key : n && keys().slice(keys().indexOf(n)).find(x => !dayOf(x).off), d = k && dayOf(k); return d ? d.blocks.filter(b => b.k === 'ex').map(b => b.name) : []; } } });

/* ---------- events ---------- */
async function setProg(id) { P = await loadProgram(id); S.settings.prog = id; if (!P.levels.some(l => l.id === S.settings.level)) S.settings.level = (P.levels.find(l => l.default) || P.levels[0]).id; save(); }
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.x || d.set) return X.click(d);
  if (d.tab) return go(d.tab);
  if (d.day) { preview = d.day; return go('preview'); }
  if (d.start) return A() ? toast('Finish the workout in progress first.') : start(d.start);
  if (d.mark) { S.marks[`${P.id}|${cyc()}|${d.mark}`] = Date.now(); save(); return go(tab === 'preview' ? 'program' : 'today'); }
  if (d.unmark) { delete S.marks[`${P.id}|${cyc()}|${d.unmark}`]; save(); return render(); }
  if (d.skip) { if (A()) return toast('Finish the workout in progress first.'); const ks = keys(); let t = Date.now(); for (let i = ks.indexOf(nextKey()); i < ks.indexOf(d.skip); i++) S.marks[`${P.id}|${cyc()}|${ks[i]}`] = t++; save(); return start(d.skip); }
  if (d.level) { S.settings.level = d.level; save(); return render(); }
  if (d.step !== undefined) { A().at = +d.step; save(); render(); return scrollTo(0, 0); }
  if (d.pick) { A().pick[A().at] = +d.pick; save(); return render(); }
  if (d.del) { if (confirm('Remove this set?')) { A().sets = A().sets.filter(s => s.id !== d.del); save(); draft = defaults(A().at); drawLog(); } return; }
  if (d.inc) { read(); const step = d.inc === 'w' ? (S.settings.unit === 'kg' ? 2.5 : 5) : 1; draft[d.inc] = Math.max(0, draft[d.inc] + step * d.by); $('#' + d.inc).value = draft[d.inc]; return; }
  const t = A()?.timer;
  switch (d.a) {
    case 'resume': if (A().prog !== P.id) await setProg(A().prog); hydrate(); awake(true); return go('work');
    case 'leave': return go('today');
    case 'finish': return finish();
    case 'log': return logSet();
    case 'extra': exAt(A().at).er ? toast('You reached the effective rep target.') : (exAt(A().at).sets = [exAt(A().at).sets[0], logs(A().at).length + 1], draft = defaults(A().at), drawLog()); return;
    case 'work': return startTimer(exAt(A().at).work, 'work', exAt(A().at).name);
    case 'manual': return startTimer(60, 'rest', exAt(A().at).name);
    case 'skip': stopTimer(); return;
    case 'more': t.end = Math.max(t.end, Date.now()) + 30000; t.total = Math.max(t.total, (t.end - Date.now()) / 1000); lastBeep = null; save(); return tick();
    case 'less': t.end = Math.max(Date.now(), t.end - 15000); save(); return tick();
    case 'restmin': mini = true; return drawRest();
    case 'restmax': mini = false; return drawRest();
    case 'restart': if (confirm(`Start ${P.name} again from week 1? Your history is kept.`)) { S.settings.cycle[P.id] = cyc() + 1; save(); go('today'); } return;
    case 'export': return backup();
  }
});
document.addEventListener('change', async ev => {
  const t = ev.target, v = t.value;
  if (await X.change(t)) return;
  if (t.id === 'prog') { await setProg(v); render(); } else if (t.id === 'level') { S.settings.level = v; save(); }
  else if (t.id === 'unit') { S.settings.unit = v; save(); render(); } else if (t.id === 'sound') { S.settings.sound = !!v; save(); }
  else if (t.id === 'bw') { S.settings.bodyweight = parseFloat(v) || 0; save(); } else if (t.dataset.rm) { S.settings.oneRM[t.dataset.rm] = parseFloat(v) || 0; save(); }
  else if (t.id === 'pick') { pick = v; progress(); }
  else if (t.id === 'imp') { try { const n = JSON.parse(await t.files[0].text()); if (!Array.isArray(n.sessions) || !n.settings || !n.marks || (n.log && !Array.isArray(n.log))) throw 0; if (confirm(`Replace what is on this phone with the backup (${n.sessions.length} workouts)?`)) { Object.assign(S, n, { settings: { ...S.settings, ...n.settings }, active: null, run: null }); cur = null; save(); await setProg(S.settings.prog); render(); toast('Backup restored'); } } catch { toast('That file is not an Iron Log backup.'); } }
});
document.addEventListener('focusin', e => { if (e.target.matches('.step input')) e.target.select(); });

async function boot() {
  try {
    programs = await loadPrograms(); await setProg(P0(S.settings.prog) ? S.settings.prog : programs[0].id);
    if (A()) { if (A().prog !== P.id) await setProg(A().prog); hydrate(); tab = 'work'; awake(true); }
    render(); setTimeout(async () => { await cacheAll(); for (const f of X.photos()) if (!await caches.match(f)) await fetch(f).catch(() => {}); }, 3000);
  } catch (e) {
    tabs.hidden = true;
    if (e instanceof Locked) return lock();
    console.error(e); view.innerHTML = '<div class="stack"><h1>Workouts did not load</h1><p class="mut">Check your connection and open the app again. Your logged sets are safe on this phone.</p></div>';
  }
}
function lock() {
  view.innerHTML = `<form class="stack" id="lock"><h1>Iron Log</h1><p class="mut">Enter your passphrase to unlock your workouts. You only need to do this once on this phone.</p><input type="text" name="username" autocomplete="username" value="iron-log" hidden><label>Passphrase<input id="pass" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" required></label><p id="lockmsg" role="alert"></p><button class="pri">Unlock</button></form>`;
  $('#lock').addEventListener('submit', async ev => {
    ev.preventDefault(); const b = view.querySelector('.pri'), m = $('#lockmsg'); b.disabled = true; b.textContent = 'Unlocking'; m.textContent = '';
    try { if (await openVault($('#pass').value)) return boot(); m.textContent = 'That passphrase is not right. Check it and try again.'; } catch (e) { console.error(e); m.textContent = 'Could not reach the workouts. Check your connection and try again.'; }
    b.disabled = false; b.textContent = 'Unlock';
  });
}
boot();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
