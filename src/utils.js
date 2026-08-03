// Seedable RNG + math helpers. The game uses a global seeded RNG so the eval
// harness can pin determinism via window.__setSeed(n).

let seed = (Date.now() ^ 0x9e3779b9) >>> 0;

export function setSeed(n) {
  seed = (n >>> 0) || 1;
}

// mulberry32
export function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(min, max) {
  return min + rand() * (max - min);
}

export function randInt(min, max) {
  return Math.floor(randRange(min, max + 1));
}

export function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function dist2(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function len(x, y) {
  return Math.sqrt(x * x + y * y);
}

export function formatMass(m) {
  return String(Math.max(0, Math.floor(m)));
}

const BOT_NAMES = [
  'agma fan', 'blob', 'sweatlord', 'no scope', 'fedor', 'teaming?', 'solo yolo',
  'masstaken', 'split decision', 'virus bae', 'W spam', 'pro_player', 'xX slug Xx',
  'tiny tim', 'big bertha', 'gobbler', 'micro', 'macro', 'circle', 'orb', 'cell mate',
  'eat me', 'not food', 'lag switch', 'zoomer', 'boomer blob', 'sir eatsalot',
];

export function botName(i) {
  return BOT_NAMES[i % BOT_NAMES.length];
}
