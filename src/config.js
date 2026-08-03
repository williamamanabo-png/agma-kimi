// All gameplay tunables in one place. Values tuned to match agma.io feel per
// docs/agma_reference_spec.md (size+40-style radius scaling, mass-scaled zoom).

export const CONFIG = {
  world: {
    width: 6000,
    height: 6000,
    // 5x5 minimap sectors A1-E5 => each sector 1200x1200
    sectorSize: 1200,
    foodTarget: 700,        // pellets kept alive on the map
    foodPerSecond: 40,      // passive respawn rate when below target
    virusTarget: 40,
    botCount: 18,
  },

  mass: {
    playerStart: 120,
    botStartMin: 60,
    botStartMax: 400,
    foodValue: 3.2,
    ejectValue: 14,
    ejectCost: 16,          // mass lost per eject
    minEject: 36,           // need at least this much mass to eject
    minSplit: 64,           // need at least this much mass to split
    maxCells: 16,
    decayThreshold: 1000,   // mass above this decays slowly
    decayPerSecond: 0.0016, // fraction of mass per second above threshold
    virusEatBonus: 80,      // mass gained when a big-enough cell eats a virus
    virusMinEatRadius: 1.25,// cell must be this multiple of virus radius to eat it
  },

  radius: {
    // agma: rendered radius ~ sqrt(mass) * k (+offset). sqrt keeps 2D-area ∝ mass.
    k: 4.2,
    offset: 10,
    virus: 68,
    ejected: 12,
    foodMin: 6,
    foodMax: 10,
  },

  speed: {
    // base world-units/sec for a fresh cell; falls off with radius.
    base: 330,
    minFactor: 0.32,        // biggest cells move at base*minFactor
    radiusForMin: 420,      // radius at which minFactor is reached
    slowNearMouse: 90,      // full speed only when mouse is farther than this (screen px)
    splitImpulse: 620,      // initial velocity of the split-off half
    splitFriction: 5.2,     // 1/s exponential damping on impulse
    ejectImpulse: 780,
    ejectFriction: 4.0,
  },

  merge: {
    cooldownSeconds: 14,    // after split, before recombine allowed
    cooldownPerMass: 0.012, // +seconds per unit of cell mass (bigger cells wait longer)
    cooldownCap: 30,
    overlapFactor: 0.55,    // centers closer than (r1+r2)*this -> merge
  },

  eat: {
    // one circle eats another if eater's center reaches within eatFactor * eaten radius
    // while being at least sizeFactor bigger.
    sizeFactor: 1.18,
    reachFactor: 0.35,
  },

  camera: {
    // zoom = clamp(zoomBase / pow(totalRadius, zoomPow), min, max), lerped.
    zoomBase: 5.4,
    zoomPow: 0.42,
    zoomMin: 0.18,
    zoomMax: 1.15,
    lerp: 4.5,              // 1/s smoothing
  },

  bots: {
    thinkInterval: 0.35,    // seconds between AI decisions
    chaseRange: 900,
    fleeRange: 650,
    splitChaseOdds: 0.15,   // chance per think tick to split toward prey
    respawnSeconds: 3,
  },

  colors: {
    bg: '#ffffff',
    grid: '#e8e8e8',
    gridLine: '#d4d4d4',
    equator: '#f44336',
    virus: '#2ee62e',
    virusStroke: '#19b319',
    ejected: '#7ecfff',
    text: '#ffffff',
    textStroke: 'rgba(0,0,0,0.45)',
    // food pellets: bright material-ish palette like agma
    food: ['#f44336', '#ff8a00', '#ffd668', '#4caf50', '#64c9ff', '#bc80ff', '#ff6d8d', '#73ffd0'],
    playerSkins: ['#64c9ff', '#f44336', '#ff8a00', '#4caf50', '#bc80ff', '#ff6d8d', '#73ffd0', '#ffd668'],
  },

  ui: {
    font: '"Aller Bold", "Segoe UI", Ubuntu, sans-serif',
    canvasFont: 'Ubuntu, "Aller Bold", sans-serif',
  },
};

export function massToRadius(mass) {
  return Math.sqrt(mass) * CONFIG.radius.k + CONFIG.radius.offset;
}

export function radiusToMass(radius) {
  const r = Math.max(0, radius - CONFIG.radius.offset) / CONFIG.radius.k;
  return r * r;
}

export function cellSpeed(radius) {
  const { base, minFactor, radiusForMin } = CONFIG.speed;
  const t = Math.min(1, radius / radiusForMin);
  return base * (1 - t * (1 - minFactor));
}
