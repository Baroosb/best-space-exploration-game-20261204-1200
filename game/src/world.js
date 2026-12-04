// World generation — planets, station, asteroids and starfields of the Kepler Expanse.
import { createRandom, randRange, randPick, randInt } from './random.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

const PLANET_DEFS = [
  { name: 'Verdantia', kind: 'Garden world', color: '#52ffa8', ring: false, trait: 'Breathable valleys; harvest +18 fuel from algae lakes.' },
  { name: 'Pyrrhos', kind: 'Volcanic world', color: '#ff7a45', ring: false, trait: 'Lava rivers hide a lost artifact beneath the ash.' },
  { name: 'Thalassa', kind: 'Ocean world', color: '#4db8ff', ring: false, trait: 'Endless seas; sonar finds data cores in the deep.' },
  { name: 'Cryonis', kind: 'Ice world', color: '#bfe9ff', ring: false, trait: 'Frozen methane; careful harvest yields rich fuel.' },
  { name: 'Aurelia Prime', kind: 'Golden desert', color: '#ffd166', ring: true, trait: 'Ancient ruins; an artifact sleeps in the dunes.' },
  { name: 'Umbra Minor', kind: 'Shadow world', color: '#9d7bff', ring: false, trait: 'Perpetual dusk; strange signals boost data yield.' },
  { name: 'Ferrum', kind: 'Iron world', color: '#c0c8d4', ring: false, trait: 'Metallic crust; salvage earns extra credits.' },
  { name: 'Sylvaris', kind: 'Jungle world', color: '#2fd67a', ring: false, trait: 'Towering canopy; bio-samples are worth credits.' },
  { name: 'Nebulon', kind: 'Gas giant', color: '#ff9de2', ring: true, trait: 'Storm bands; skim the clouds for bonus fuel.' },
  { name: 'Reliquary', kind: 'Relic world', color: '#ffe9a3', ring: false, trait: 'A silent shrine world; the final artifact waits here.' },
];

export function generateWorld(seed) {
  const rng = createRandom(seed);
  const planets = PLANET_DEFS.map((def, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    return {
      ...def,
      id: i,
      x: 320 + col * 480 + randRange(rng, -90, 90),
      y: 300 + row * 950 + randRange(rng, -120, 120),
      r: randInt(rng, 34, 52),
      surveyed: false,
      harvested: false,
      hasArtifact: def.name === 'Pyrrhos' || def.name === 'Aurelia Prime' || def.name === 'Reliquary',
      artifactTaken: false,
      dataValue: randInt(rng, 2, 5),
      creditValue: randInt(rng, 12, 30),
      fuelValue: randInt(rng, 10, 24),
    };
  });
  const asteroids = [];
  for (let i = 0; i < 42; i++) {
    asteroids.push({ x: randRange(rng, 60, WORLD_WIDTH - 60), y: randRange(rng, 60, WORLD_HEIGHT - 60), r: randRange(rng, 8, 22), vx: randRange(rng, -0.25, 0.25), vy: randRange(rng, -0.25, 0.25), spin: randRange(rng, 0, 6.28) });
  }
  const starsBack = [];
  for (let i = 0; i < 520; i++) starsBack.push({ x: rng() * WORLD_WIDTH, y: rng() * WORLD_HEIGHT, s: randRange(rng, 0.6, 1.8), layer: 0 });
  const starsFront = [];
  for (let i = 0; i < 300; i++) starsFront.push({ x: rng() * WORLD_WIDTH, y: rng() * WORLD_HEIGHT, s: randRange(rng, 1.2, 2.8), layer: 1 });
  // Stellar currents — the game's signature: luminous rivers of charged plasma that
  // carry a ship for free. Riding one is the fastest, cheapest way across the Expanse.
  const currents = [
    { name: 'Aurora Current', x1: 240, y1: 260, x2: 1250, y2: 420, angle: Math.atan2(160, 1010), color: '#6ee7ff' },
    { name: 'Violet Drift', x1: 900, y1: 1450, x2: 2050, y2: 1180, angle: Math.atan2(-270, 1150), color: '#9d7bff' },
    { name: 'Ember Stream', x1: 420, y1: 1080, x2: 1500, y2: 1520, angle: Math.atan2(440, 1080), color: '#ffb347' },
  ];
  return {
    planets,
    currents,
    asteroids,
    starsBack,
    starsFront,
    station: { name: 'Auriga Station', x: 180, y: 160, r: 30 },
    nebulas: [
      { x: 700, y: 500, r: 420, color: 'rgba(96,70,220,0.34)' },
      { x: 1800, y: 1100, r: 520, color: 'rgba(0,150,200,0.30)' },
      { x: 1250, y: 300, r: 320, color: 'rgba(220,80,150,0.24)' },
      { x: 500, y: 1500, r: 380, color: 'rgba(255,150,60,0.16)' },
    ],
  };
}
export function nearestPlanet(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.r;
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return { planet: best, distance: bestDist };
}
