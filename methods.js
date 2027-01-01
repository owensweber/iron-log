// Turns a program's shorthand into "when do I stop?" plus steps for any special technique.
// Effort: 1 easy, 2 reps left over, 3 form slips, 4 nothing left. 0 = not about effort (speed, clock, rep count).
const STOP = {
  easy: [1, 'Stop well before you’re tired', 'This is a warm-up. No rep should be a struggle.'],
  rir: n => [2, `Stop with ${n} good rep${n === '1' ? '' : 's'} left`, `End the set when you think you could do only ${n} more with clean form.`],
  form: [3, 'Stop when your form slips', 'End the set when you can no longer do a clean rep: you have to swing, cut the range short, or let other muscles take over. You might have a sloppy rep left. Don’t do it.'],
  full: [4, 'Keep going until you can’t finish a rep', 'Push past the point where it gets ugly, until the weight won’t complete another rep. If it could pin you, use safety pins or a spotter.'],
  fail: [3, 'Go to failure', 'Keep going until you can’t do another full rep. AthleanX doesn’t say which kind of failure here, so stopping when your form slips is the safe choice.'],
  near: n => [3, `Stop at ${n} reps`, 'Pick a weight where the last rep is about all you can do with clean form.'],
  speed: [0, 'Stop when you slow down', 'Every rep should be fast. End the set as soon as your speed drops, even if you could do more.'],
  clock: [0, 'Stop when the clock runs out', 'Get as many good reps as you can. Take short breathers when you need them, then carry on.'],
  total: [0, 'Stop when you reach the total', 'Break it into as many chunks as you need. Rest briefly, then carry on.'],
  count: n => [0, n ? `Do ${n} rep${n === '1' ? '' : 's'}` : 'Do the reps listed', 'The goal is clean reps, not exhaustion.'],
};
const side = s => (s.match(/each (leg|arm|side)/i) || [])[0];
const range = s => s.replace('-', '–');

// One coded part of a set, such as "6-10 FF each leg" or "2X+ to MF (50% weight drop)"
function part(s) {
  const ea = side(s) ? `${/^(2X|Same)/i.test(s) ? ',' : ''} ${side(s)}` : '', drop = s.match(/\((\d+)% weight drop\)/)?.[1], rir = s.match(/\((\d+) RIR\)/)?.[1], n = s.match(/^(\d+(?:-\d+)?)\b(?!X)/)?.[1];
  const end = /\bMF\b/.test(s) ? 'full' : /\bFF\b/.test(s) ? 'form' : rir ? 'rir' : null;
  const until = end === 'full' ? 'until you can’t finish a rep' : end === 'form' ? 'until your form slips' : rir ? `stopping with ${rir} good rep${rir === '1' ? '' : 's'} left` : '';
  const cut = drop === '50' ? 'Cut the weight in half' : drop ? `Take ${drop}% off the weight` : '';
  const reps = /^2X\+/.test(s) ? 'aim for at least double the reps you just did' : /^2X/.test(s) ? 'aim for double the reps you just did' : /^Same/i.test(s) ? 'match the reps you just did' : n ? `${range(n)} reps` : '';
  return { end, rir, drop, text: cut ? `${cut} with no rest. Then ${reps}${ea}, ${until}.` : `${reps[0]?.toUpperCase() || ''}${reps.slice(1)}${ea}, ${until}.` };
}
// Plain version of a per-set target, for the list of sets still to come
export function plainSet(s) {
  if (!s) return '';
  if (/\b(FF|MF|RIR)\b/.test(s)) { const p = s.split('→').map(x => part(x.trim())); return p[0].text.replace(/\.$/, '') + (p[1] ? `, then drop ${p[1].drop}% and go again` : ''); }
  return s.replace(/^(\d+) RM$/, 'Your $1-rep max weight').replace(/^(\d+) MINUTE AMRAP WITH (\d+) RM$/i, '$1 minutes, most reps, with your $2-rep max weight').replace(/^(\d+) @ ([\d.]+)%$/, '$1 reps at $2% of max').replace(/\bBW\b/, 'bodyweight');
}

export function method(e, idx = 0, info = '') {
  const reps = e.reps || '', load = e.load || '', notes = e.notes || '', bd = e.breakdown?.[idx] || '', all = `${e.name} ${reps}`, steps = [];
  let name = '', stop, m;
  const nums = s => (s.match(/\d+/g) || []).map(Number);

  // ---- how the reps are done ----
  if (m = bd.includes('→') && bd.split('→').map(x => part(x.trim()))) {
    name = 'Drop set'; m.forEach(p => steps.push(p.text)); steps.push('That all counts as one set.');
    const two = 'The two parts of this set end differently. Follow the steps below.';
    stop = m[0].rir && m[1].end === 'form' ? [3, `Leave ${m[0].rir} rep, then go until your form slips`, two] : m[0].end === 'form' && m[1].end === 'full' ? [4, 'Until your form slips, then until nothing is left', two] : m[1].end === 'full' ? STOP.full : m[1].rir ? STOP.rir(m[1].rir) : STOP.form;
  } else if (/\b(FF|MF|RIR)\b/.test(bd)) { const p = part(bd); stop = p.end === 'full' ? STOP.full : p.rir ? STOP.rir(p.rir) : STOP.form; }
  else if (/working weight|^bar only/i.test(bd)) { name = 'Warm-up'; stop = STOP.easy; }
  else if (e.er) {
    name = 'Effective reps'; const w = load.match(/^\d+/)?.[0];
    steps.push(`First set: ${w ? `use a weight you can lift about ${w} times and ` : ''}go until your form slips. It doesn’t count toward the total.`, `Rest ${e.rp} seconds. Keep the same weight.`, 'Do as many clean reps as you can, usually only a few.', `Repeat the short rests until those reps add up to ${e.er}.`);
    stop = STOP.form;
  } else if (/triple x/i.test(all)) {
    name = 'Triple X set'; steps.push('This is several small bursts of reps in one set.', 'The set is over when you can’t get at least 2 reps in a burst.', 'AthleanX shows the exact timing only in its video. Watch it with the link below before your first one.');
    stop = [3, 'Stop when you can’t get 2 reps', 'If a burst gives you only 1 rep, the set is over.'];
  } else if (/hell set/i.test(all)) {
    name = 'HELL set'; steps.push(`Start the ${Math.round((e.work || 360) / 60)}-minute clock.`, 'Do reps, but stop each burst with 1 rep still in you.', 'Rest 30 seconds, then go again until the clock ends.');
    stop = STOP.rir('1');
  } else if (/^FF \(/.test(reps)) {
    name = 'Failure, then a timed drop'; steps.push(`Use your ${load.match(/\d+/)[0]}-rep max and go until your form slips.`, 'Take a third off the weight with no rest.', 'Get as many reps as you can in 2 minutes. Short breathers are fine.');
    stop = STOP.form;
  } else if (/max iso hold/i.test(reps)) {
    const [n, sec] = nums(reps); name = 'All-out holds'; steps.push('Push or pull as hard as you can against something that won’t move.', `Hold that for ${sec} seconds. That is 1 rep.`, `Relax for a moment, then repeat until you’ve done ${n}.`);
    stop = [4, `${n} holds, each at full effort`, `Nothing should move. Give it everything for all ${sec} seconds.`];
  } else if (/paused reps/i.test(reps)) {
    const [n, sec] = nums(reps), st = /stretch/i.test(reps); name = st ? 'Pause in the stretch' : 'Pause at the squeeze';
    steps.push(st ? 'Move to where the working muscle is stretched the most.' : 'Move to where the working muscle is squeezed the hardest.', `Hold still for ${sec} seconds, staying tight.`, `Finish the rep. Do ${n} like that.`);
    stop = [2, `Stop at ${n} paused reps`, 'The hold is the point, not failure. You might hit failure anyway, and that’s fine.'];
  } else if (/static ladder/i.test(reps)) {
    const [n, sec] = nums(reps), w = reps.match(/HOLD (?:AT|IN) (?:THE )?(.*?)(?: OF EACH REP)?\)/i)?.[1] || '', both = /both/i.test(w);
    const at = both ? 'once in the stretch and once at the squeeze' : /contract/i.test(w) ? 'at the squeeze' : /bottom/i.test(w) ? 'at the bottom' : /top/i.test(w) ? 'at the top' : /bridge/i.test(w) ? 'in the bridge position' : 'at the hardest point';
    name = 'Rep with a hold'; steps.push(`On every rep, hold still for ${sec} seconds ${at}.`, `Do ${n} of those${n * sec * (both ? 2 : 1) === 100 ? ', which adds up to 100 seconds of holding' : ''}.`, 'Rest briefly whenever you need to, then carry on.'); stop = STOP.total;
  } else if (/iso hold ladder/i.test(reps)) {
    name = 'Timed set with holds'; steps.push(`Start the ${nums(reps)[0]}-minute clock and get as many reps as you can.`, 'On every 5th rep, hold still for 5 seconds at the hardest point.', 'Take a short breather when you need one.'); stop = STOP.clock;
  } else if (/1\.5/.test(e.name)) {
    name = '1.5 reps'; const own = halfRep(e.name, info);
    steps.push('Do a half rep, then a full rep. Together they count as 1.'); steps.push(own ? `AthleanX on this one: “${own}”` : 'AthleanX’s notes don’t say which half to repeat here. Check the AthleanX walkthrough linked below.');
    steps.push('Go slowly and feel the muscle work. That matters more than the weight.'); stop = /failure/i.test(reps) ? STOP.form : null;
  } else if (/shackled/i.test(notes)) {
    name = 'Don’t put the weights down'; steps.push(`Do ${nums(reps)[0]} reps, then go straight to the next exercise.`, 'If you get stuck, pause for a moment while still holding the weights, then carry on.'); stop = STOP.total;
  } else if (/race to/i.test(e.name)) {
    name = 'Race to 100'; steps.push('Go to failure.', 'Lighten the stack by one pin and keep going with no real rest.', 'If you get 5 reps or fewer, drop two pins instead.', 'Repeat until you reach 100.'); stop = STOP.total;
  } else if (/15\/10\/5/.test(all)) {
    name = '15/10/5 ladder'; steps.push('15 reps, rest 60 seconds.', '10 reps, rest 30 seconds.', '5 reps. That finishes the ladder.', 'Keep the same weight, and count each side separately if you work one side at a time.');
    const n = nums(bd)[0]; if (n) stop = [3, `Stop at ${n} reps`, 'The weight stays the same while the rests get shorter, so it gets harder as you go.'];
  } else if (/^\d(\/\d+){2,}/.test(reps) && reps[0] === '2') {
    name = 'Climbing ladder'; const r = reps.match(/^[\d/]+/)[0].split('/'); steps.push(`Do ${r[0]} reps of every exercise in the group, one after another.`, `Then ${r.slice(1).join(' of each, then ')} of each.`, 'That finishes one round.'); stop = STOP.count(range((bd.match(/x (\d+) reps/)?.[1]) || reps.match(/^\d+(-\d+)?(?= *$| *\(EA\))/)?.[0] || ''));
  } else if (/slowdown/i.test(reps)) { name = 'Speed reps'; if (/twice as long/i.test(notes)) steps.push('Move the weight as fast as you can, with control.', 'Rest about twice as long as the set took you.'); }
  else if (/^\d+ minute amrap/i.test(reps)) { name = 'Timed set'; steps.push('Get as many good reps as you can before the clock ends.'); }

  // ---- when to stop ----
  const top = nums(reps.split('(')[0]).at(-1) || 0, lm = load.match(/^(\d+)(?:-(\d+))? (RM|FF|MF|RIR|RPE)$/), low = lm && +lm[1], noReps = !/^\d/.test(reps);
  if (!stop) {
    if (/well short of failure/i.test(notes)) { name ||= 'Warm-up'; stop = STOP.easy; }
    else if (/slowdown/i.test(reps)) stop = STOP.speed;
    else if (/AMRAP/i.test(bd || reps)) stop = STOP.clock;
    else if (/mechanical failure|mechanic failure/i.test(reps + notes) && !/rather than mechanical/i.test(notes) || lm?.[3] === 'MF') stop = STOP.full;
    else if (/form failure/i.test(notes) || lm?.[3] === 'FF' && top >= low || load === '6-10 RM' && reps.startsWith('6-10') && /form failure/i.test(info)) stop = STOP.form;
    else if (/failure/i.test(reps)) stop = STOP.fail;
    else if (lm?.[3] === 'RIR') stop = STOP.rir(range(load.match(/^[\d-]+/)[0]));
    else if (lm?.[3] === 'RPE' && !lm[2] && low < 10) stop = STOP.rir(String(10 - low));
    else if (/^\d+ RM$/.test(bd)) stop = STOP.near(nums(bd)[0]);
    else if (/rest\/pause as needed/i.test(reps) || lm?.[3] === 'RM' && !noReps && top > (+lm[2] || low)) stop = STOP.total;
    else if (/\b(minutes?|seconds?)\b|\d+s\b/i.test(reps)) stop = [0, 'Stop when the time is up', 'Keep your form clean the whole way.'];
    else if (lm && /RM|FF/.test(lm[3]) && !noReps && top) stop = top < low ? [2, `Stop at ${range(reps.match(/^\d+(-\d+)?/)[0])} reps`, `You could do about ${low}${lm[2] ? '–' + lm[2] : ''} with this weight, so you’ll finish with some left. That’s intended.`] : STOP.near(range(reps.match(/^\d+(-\d+)?/)[0]));
    else if (/%1RM/.test(load) && top) stop = [2, `Stop at ${top} reps`, 'The weight is set from your max. Every rep should be clean. If one isn’t, go lighter next set.'];
    else if (bd && /^\d+ @/.test(bd)) stop = [3, `Stop at ${nums(bd)[0]} reps`, 'This is heavy. Every rep should be clean. If you miss one, go lighter on the next set.'];
    else stop = STOP.count(range((bd.match(/x (\d+) reps/)?.[1]) || reps.match(/^\d+(-\d+)?(?= *$| *\(EA\))/)?.[0] || ''));
  }
  // Say where failure should land, so the weight can be judged
  const aim = !name && /^(\d+)-(\d+)/.exec(bd || reps), at = aim && (stop === STOP.form || stop === STOP.full) ? ` It should happen between ${aim[1]} and ${aim[2]} reps. If you get past ${aim[2]}, add weight next time.` : '';
  return { name, steps, level: stop[0], title: stop[1], text: stop[2] + at };
}
// The day's introduction says which half to repeat; find the line about this exercise.
function halfRep(ex, info) {
  const skip = /^(db|bb|barbell|reps|the|with|cable|banded|standing|seated|lying)$/, words = ex.replace(/\(.*?\)/g, '').toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !skip.test(w)).map(w => w.replace(/s$/, ''));
  let best = '', hit = 0;
  for (const s of info.split(/(?<=[.!?])\s+|\n/)) if (/half/i.test(s) && /1\.5|half rep/i.test(s)) { const n = words.filter(w => s.toLowerCase().includes(w)).length; if (n > hit) { hit = n; best = s.trim(); } }
  return hit >= Math.min(2, words.length) || hit && /pushaway|bomb|lunge|pullover/.test(words.at(-1)) && best.toLowerCase().includes(words.at(-1)) ? best : '';
}

export const GLOSSARY = [
  ['When to stop', [
    ['Form failure (FF)', 'You can’t do another clean rep. You may have a sloppy one left, but the set is over.'],
    ['Mechanical failure (MF)', 'You can’t finish another rep at all, even with effort and less-than-perfect form.'],
    ['Reps in reserve (RIR)', 'Good reps you leave undone. 1 RIR means you stop when you have 1 left.'],
    ['Effort out of 10 (RPE)', '10 is everything you have. 9 leaves about 1 rep, 8 leaves about 2.'],
    ['Slowdown', 'For fast lifts. Stop when your reps lose speed, not when you’re tired.'],
  ]],
  ['Choosing the weight', [
    ['Rep max (RM)', 'The most reps you can do with a weight. Your 10 RM is a weight you can lift 10 times but not 11.'],
    ['% of max (%1RM)', 'A share of the most you can lift once. Add your maxes in Settings and the app works it out.'],
    ['% of bodyweight (%BW)', 'A share of what you weigh.'],
  ]],
  ['Ways to do a set', [
    ['Effective reps (ER)', 'One set until your form slips, then mini-sets with short rests until the extra reps add up to the target.'],
    ['Rest-pause', 'A short breather in the middle of a set, then carry on with the same weight.'],
    ['Drop set', 'Finish your reps, lower the weight, and go again with no rest. HID-50 cuts it in half and you double the reps. HID-25 takes off a quarter and you match them.'],
    ['Paused reps', 'Hold still for a few seconds on every rep. “Contracted” means at the squeeze. “Stretch” means where the muscle is longest.'],
    ['1.5 reps', 'A half rep plus a full rep counts as 1.'],
    ['ISO hold', 'Holding still with the muscle working hard.'],
    ['AMRAP', 'As many reps as possible before the clock ends.'],
    ['EMOM', 'Every minute on the minute. Do your reps, then rest for whatever is left of that minute.'],
    ['Superset', 'Two exercises back to back, resting only after the second.'],
    ['Chain Reaction set', 'A superset that tires one muscle with the first exercise, then works it again with a bigger lift.'],
    ['Connection set', 'A lighter, slower set where the aim is to feel the muscle work.'],
    ['Shackled', 'You don’t put the weights down until the whole circuit is done.'],
    ['Transitional rest', 'Only the time it takes to get to the next exercise.'],
  ]],
];
