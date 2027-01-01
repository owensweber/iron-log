// Exercise animations, rendered in Blender from tools/figures. Each sheet holds 24 frames per movement, six across.
const LEGS = { deadbug: 2, birddog: 2 }, W = 660, H = 440, N = 24, COLS = 6;
export const FIGS = ['deadbug', 'curlup', 'bridge', 'kegel', 'breathe', 'birddog', 'plank', 'sideplank', 'chintuck', 'doorway', 'pendulum', 'row', 'wallangel', 'setting', 'extrot', 'introt', 'pullapart', 'crossarm', 'sleeper', 'thoracic', 'hipflexor', 'mountain', 'warrior2', 'highplank', 'chaturanga', 'updog', 'walldog', 'squat', 'legswall', 'figure4'];
export const hasFigure = k => FIGS.includes(k);
export const figFiles = () => FIGS.flatMap(k => [`figs/${k}-still.webp`, `figs/${k}.webp`]);
export const figure = (k, label, small) => small ? `<img class="fig" src="figs/${k}-still.webp" alt="" loading="lazy">` : `<canvas class="fig" width="${W}" height="${H}" data-fig="${k}" role="img" aria-label="${label} demonstration"></canvas>`;
const still = matchMedia('(prefers-reduced-motion: reduce)'), imgs = new Map();
const img = src => { let i = imgs.get(src); if (!i) { i = new Image(); i.onerror = () => imgs.delete(src); i.src = src; imgs.set(src, i); if (imgs.size > 8) { const o = imgs.keys().next().value; imgs.delete(o); } } return i; };
const ready = i => i.complete && i.naturalWidth;
// One loop drives every figure on screen: move, hold, return, hold. Two-sided moves then repeat on the other side.
const S = 4.4, frame = c => c < 1.3 ? c / 1.3 : c < 2.3 ? 1 : c < 3.6 ? 1 - (c - 2.3) / 1.3 : 0;
let last = 0;
(function loop(now) {
  if (now - last > 30 && !document.hidden) {
    last = now;
    for (const f of document.querySelectorAll('canvas[data-fig]')) {
      if (!f.getClientRects().length) continue;
      const k = f.dataset.fig, sheet = still.matches ? null : img(`figs/${k}.webp`), run = now / 1000 % (S * (LEGS[k] || 1));
      let key, src, n = 0;
      if (sheet && ready(sheet)) { n = Math.floor(run / S) * N + Math.round(frame(run % S) * (N - 1)); key = n; src = sheet; } else { src = img(`figs/${k}-still.webp`); key = 'still'; if (!ready(src)) continue; }
      if (f.dataset.at === String(key)) continue;
      f.dataset.at = key; f.getContext('2d').drawImage(src, n % COLS * W, Math.floor(n / COLS) * H, W, H, 0, 0, W, H);
    }
  }
  requestAnimationFrame(loop);
})(0);
