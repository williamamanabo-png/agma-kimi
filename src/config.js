// All gameplay tunables in one place.
// Constants marked [bundle-verified] come from de-obfuscating agma's ag306.js
// client (2026-08-04, /tmp/agma-deobf/FINDINGS.md). NOTE: agma is
// server-authoritative — movement/split/merge/virus physics never reach the
// client, so those stay tuned-by-feel (flagged [guessed]).

export const CONFIG = {
  world: {
    // [bundle-verified] default border packet: (0,0)-(10000,10000)
    width: 10000,
    height: 10000,
    // 5x5 minimap sectors A1-E5 => each sector 2000x2000
    sectorSize: 2000,
    foodTarget: 700,        // [guessed] pellets kept alive on the map
    foodPerSecond: 40,      // [guessed] passive respawn rate when below target
    virusTarget: 40,        // [guessed]
    botCount: 18,           // [guessed]
  },

  mass: {
    playerStart: 120,
    botStartMin: 60,
    botStartMax: 400,
    foodValue: 3.2,
    ejectValue: 14,         // [guessed — server-side in agma]
    ejectCost: 16,          // [guessed]
    minEject: 36,           // [guessed]
    minSplit: 64,           // [guessed]
    maxCells: 16,           // [confirmed in bundle strings, still server-enforced]
    decayThreshold: 1000,   // [guessed]
    decayPerSecond: 0.0016, // [guessed]
    virusMinEatRadius: 1.25,// [guessed] cell must be this multiple of virus radius to eat it
  },

  radius: {
    // [bundle-verified] mass = size²/100  ⇔  radius(size) = 10·√mass.
    // Rendered radius IS size; the "size+40" from grss.js is only a
    // frustum-cull margin, NOT the radius formula.
    virus: 110,             // [guessed — server-side] sized so spawn cells pop, not eat
  },

  speed: {
    // [guessed — server-side in agma] base world-units/sec; falls off with radius.
    base: 550,
    minFactor: 0.32,        // biggest cells move at base*minFactor
    radiusForMin: 700,      // radius at which minFactor is reached
    slowNearMouse: 200,     // full speed only when target is farther than this (world units)
    splitImpulse: 1250,     // [guessed] initial velocity of the split-off half
    splitFriction: 4.6,     // 1/s exponential damping; pop distance = impulse/friction (~272)
    ejectImpulse: 1300,     // [guessed]
    ejectFriction: 4.0,
  },

  merge: {
    // [guessed — server-side; NO client trace in the bundle]
    cooldownSeconds: 14,
    cooldownPerMass: 0.012,
    cooldownCap: 30,
    overlapFactor: 0.7,     // centers closer than (r1+r2)*this -> merge (0.55 needed a deep stack parallel cursor-chasing never produces)
    repelStiffness: 12,     // 1/s relaxation: own cells stay solid (no overlap) while mergeTimer > 0
    attractSpeed: 170,      // world-units/s per cell: gentle pull once both cells are merge-ready
    attractRangeFactor: 1.6,// pull applies when centers closer than (r1+r2)*this
  },

  eat: {
    // [guessed] one circle eats another if clearly bigger and close enough.
    sizeFactor: 1.18,
    reachFactor: 0.35,
  },

  camera: {
    // [bundle-verified] zoom target:
    //   Σsize = sum of own cells' radii
    //   Σsize > 64 ? (64/Σsize)^(1/2.5) : 1        (exponent 1/2.5 = 0.4)
    //   × max(h/1080, w/1920)   (desktop aspect multiplier)
    //   × userZoom              (mouse wheel, ×(10/9) per notch)
    zoomThreshold: 64,
    zoomExp: 1 / 2.5,
    refW: 1920,
    refH: 1080,
    // [bundle-verified] frame-normalized exponential smoothing:
    //   J = (1000/60)/clamp(dtMs,1,1000); val = (J*k*val + target)/(J*k+1)
    //   zoom k=9 (~150ms), pan k=3 (~50ms)
    smoothZoom: 9,
    smoothPan: 3,
    // [bundle-verified] wheel: userZoom *= exp(deltaY * 0.0008780042971485523)
    // (= ×(10/9) per 120-delta notch), clamped ≤ 4/viewScale
    wheelFactor: 0.0008780042971485523,
    userZoomMin: 0.08,
  },

  bots: {
    thinkInterval: 0.35,    // seconds between AI decisions
    chaseRange: 1500,
    fleeRange: 1100,
    splitChaseOdds: 0.15,   // chance per think tick to split toward prey
    respawnSeconds: 3,
  },

  colors: {
    bg: '#ffffff',
    // soft alternating rounded-square pattern (light greys)
    tileA: '#f5f5f5',
    tileB: '#eaeaea',
    gridLine: '#e0e0e0',
    virus: '#2ee62e',
    virusStroke: '#19b319',
    ejected: '#7ecfff',
    text: '#ffffff',
    textStroke: 'rgba(0,0,0,0.45)',
    // food pellets: bright palette, hues sampled from live captures
    food: ['#de4f2a', '#ff8a00', '#ffd668', '#72ed4a', '#67bef9', '#9323e7', '#dd3462', '#2c5fe8'],
    playerSkins: ['#64c9ff', '#f44336', '#ff8a00', '#4caf50', '#bc80ff', '#ff6d8d', '#73ffd0', '#ffd668'],
  },

  ui: {
    font: '"Aller Bold", "Segoe UI", Ubuntu, sans-serif',
    canvasFont: 'Ubuntu, "Aller Bold", sans-serif',
  },

  // Render-only animation timings (seconds). No physics effect.
  anim: {
    // eat pop: fast attack then cosine settle — reads as a "pop", not a swell
    popAttack: 0.07,   // grow to peak
    popSettle: 0.13,   // relax back to 1
    popAmp: 0.14,      // peak scale bonus
    // spawn: brief scale/fade-in, front-loaded ease so it feels quick
    spawnDuration: 0.22,
    spawnMinScale: 0.55, // start scale (was 0 — avoids invisible first frames)
    wobbleAmp: 0.025,    // ±2.5% continuous jelly wobble
    wobbleSpeed: 1.9,    // rad/s (~0.30 Hz — gentle)
    virusPulseSpeed: 1.8,// rad/s (~0.29 Hz — slow breathing)
    virusPulseAmp: 0.035,// ±3.5% spike-length breathing
  },
};

// [bundle-verified] mass = size²/100 ⇔ radius = 10·√mass
export function massToRadius(mass) {
  return 10 * Math.sqrt(Math.max(0, mass));
}

export function radiusToMass(radius) {
  return (radius * radius) / 100;
}

export function cellSpeed(radius) {
  const { base, minFactor, radiusForMin } = CONFIG.speed;
  const t = Math.min(1, radius / radiusForMin);
  return base * (1 - t * (1 - minFactor));
}
