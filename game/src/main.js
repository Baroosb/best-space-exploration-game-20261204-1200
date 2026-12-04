// Stellar Drift: Kepler Run — game loop, scanning, harvesting, upgrades and win/lose.
import { WORLD_WIDTH, WORLD_HEIGHT, VIEW_WIDTH, VIEW_HEIGHT, THRUST, BOOST_MULTIPLIER, DRAG, FUEL_PER_THRUST, FUEL_PER_BOOST, SCAN_RANGE, SCAN_SECONDS, REFUEL_COST, REFUEL_AMOUNT, SURVEY_TARGET, ARTIFACT_TARGET, DAY_SECONDS, ASTEROID_DAMAGE, CURRENT_FORCE, CURRENT_WIDTH } from './config.js';
import { generateWorld, nearestPlanet } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld, drawMinimap } from './render.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mini = document.getElementById('minimap').getContext('2d');
const logEl = document.getElementById('log');
const overlay = document.getElementById('overlay');
const audio = createAudio();
const input = createInput(canvas);

const state = {
  world: generateWorld(20261204),
  ship: { x: 220, y: 220, vx: 0, vy: 0, angle: 0.6 },
  fuel: 100, hull: 100, credits: 40, data: 0, artifacts: 0, score: 0,
  surveyed: 0, started: false, won: false, lost: false,
  time: 0, day: 1, scan: null, marker: null, particles: [], thrusting: false, trail: [], inCurrent: null,
  worldW: WORLD_WIDTH, worldH: WORLD_HEIGHT,
};
window.__stellarState = state;

function addLog(text, cls) {
  const li = document.createElement('li');
  li.textContent = text; if (cls) li.className = cls;
  logEl.prepend(li);
  while (logEl.children.length > 6) logEl.lastChild.remove();
}
function burst(x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * 6.29; const s = 0.5 + Math.random() * 2.2;
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, size: 2 + Math.random() * 2.5, color });
  }
}
function setStatus(t) { document.getElementById('status').textContent = t; }
function selectPlanet(p) {
  document.getElementById('planet-name').textContent = p ? p.name + ' — ' + p.kind : 'No world selected';
  document.getElementById('planet-info').textContent = p ? p.trait + (p.surveyed ? ' Surveyed ✓' : ' Not yet surveyed — press E in range to scan.') : 'Fly close to a planet and press E to scan.';
}
function startGame() {
  state.started = true; overlay.classList.add('hidden'); audio.unlock();
  if (!logEl.children.length) {
    addLog('Expedition launched from Auriga Station. Fuel and chart loaded.', '');
    addLog('Survey 8 worlds and recover 3 artifacts to win the Kepler Run.', 'gold');
  }
  setStatus('Exploring the Kepler Expanse — thrust with WASD, scan with E.');
}
document.getElementById('start-btn').addEventListener('click', startGame);

function tryScan() {
  const { planet, distance } = nearestPlanet(state.world, state.ship.x, state.ship.y);
  if (!planet || distance > SCAN_RANGE) { setStatus('No world in scan range — fly closer to a planet.'); return; }
  if (planet.surveyed) { setStatus(planet.name + ' already surveyed. Harvest is done — move on, Captain.'); selectPlanet(planet); return; }
  state.scan = { planet, progress: 0, t: 0 };
  audio.scan(); setStatus('Scanning ' + planet.name + '… hold position.');
}
function finishScan(p) {
  p.surveyed = true; state.surveyed++;
  state.data += p.dataValue; state.credits += p.creditValue; state.fuel = Math.min(120, state.fuel + p.fuelValue);
  state.score += 100 + p.dataValue * 20;
  addLog('SURVEYED ' + p.name + ' — +' + p.dataValue + ' data, +' + p.creditValue + ' credits, +' + p.fuelValue + ' fuel.', 'good');
  burst(p.x, p.y, '#52ffa8', 22); audio.discovery(); selectPlanet(p);
  if (p.hasArtifact && !p.artifactTaken) {
    p.artifactTaken = true; state.artifacts++; state.score += 250;
    addLog('ARTIFACT recovered on ' + p.name + ' — ' + state.artifacts + ' of ' + ARTIFACT_TARGET + ' in the hold!', 'gold');
    burst(p.x, p.y, '#ffd166', 30); audio.artifact();
  }
  if (state.surveyed >= SURVEY_TARGET && state.artifacts >= ARTIFACT_TARGET) winGame();
  else setStatus(p.name + ' surveyed. ' + state.surveyed + '/' + SURVEY_TARGET + ' worlds · ' + state.artifacts + '/' + ARTIFACT_TARGET + ' artifacts.');
}
function winGame() {
  state.won = true; state.score += 500;
  overlay.classList.remove('hidden');
  document.getElementById('overlay-title').textContent = '★ EXPEDITION COMPLETE ★';
  document.getElementById('overlay-text').textContent = 'The Kepler Chart is whole. You surveyed ' + state.surveyed + ' worlds, recovered ' + state.artifacts + ' artifacts and scored ' + state.score + '. The Expanse is mapped — your name goes on the chart.';
  document.getElementById('start-btn').textContent = '↻ Fly Again (R)';
  addLog('EXPEDITION COMPLETE — the Kepler Chart is whole. Score ' + state.score + '.', 'gold');
}
function loseGame(reason) {
  state.lost = true;
  overlay.classList.remove('hidden');
  document.getElementById('overlay-title').textContent = 'EXPEDITION LOST';
  document.getElementById('overlay-text').textContent = reason + ' Final score ' + state.score + ' · worlds surveyed ' + state.surveyed + '. Press R to try a new run.';
  document.getElementById('start-btn').textContent = '↻ New Expedition (R)';
  addLog('EXPEDITION LOST — ' + reason, 'bad');
}
function resetGame() {
  const fresh = generateWorld(20261204);
  state.world = fresh; state.ship = { x: 220, y: 220, vx: 0, vy: 0, angle: 0.6 };
  state.fuel = 100; state.hull = 100; state.credits = 40; state.data = 0; state.artifacts = 0; state.score = 0;
  state.surveyed = 0; state.won = false; state.lost = false; state.scan = null; state.marker = null; state.particles = []; state.day = 1; state.time = 0;
  logEl.innerHTML = ''; startGame();
}
function tryRefuel() {
  const st = state.world.station;
  const d = Math.hypot(st.x - state.ship.x, st.y - state.ship.y);
  if (d > 130) { setStatus('Too far from Auriga Station to refuel — fly to the ringed station, top-left.'); return; }
  if (state.credits < REFUEL_COST) { setStatus('Refuel costs ' + REFUEL_COST + ' credits — survey worlds to earn more.'); return; }
  state.credits -= REFUEL_COST; state.fuel = Math.min(120, state.fuel + REFUEL_AMOUNT);
  addLog('Refuelled at Auriga Station: +' + REFUEL_AMOUNT + ' fuel for ' + REFUEL_COST + ' credits.', 'good'); audio.coin();
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); render();
  requestAnimationFrame(frame);
}
function update(dt) {
  state.time += dt;
  const f = Math.min(3, dt * 60); // frame units — physics is frame-rate independent
  if (state.started && !state.won && !state.lost) state.day = 1 + Math.floor(state.time / DAY_SECONDS);
  const ship = state.ship;
  let thrust = 0;
  if (state.started && !state.won && !state.lost) {
    if (input.held.has('KeyA') || input.held.has('ArrowLeft')) ship.angle -= 2.6 * dt;
    if (input.held.has('KeyD') || input.held.has('ArrowRight')) ship.angle += 2.6 * dt;
    const boosting = input.held.has('ShiftLeft') || input.held.has('ShiftRight');
    if (input.held.has('KeyW') || input.held.has('ArrowUp')) {
      thrust = THRUST * (boosting ? BOOST_MULTIPLIER : 1);
      if (state.fuel > 0) { ship.vx += Math.cos(ship.angle) * thrust * f; ship.vy += Math.sin(ship.angle) * thrust * f; state.fuel -= (boosting ? FUEL_PER_BOOST : FUEL_PER_THRUST) * f; }
    }
    if (input.held.has('KeyS') || input.held.has('ArrowDown')) { const brake = Math.pow(0.94, f); ship.vx *= brake; ship.vy *= brake; }
    if (input.wasPressed('KeyE')) tryScan();
    if (input.wasPressed('KeyF')) tryRefuel();
  }
  if (input.wasPressed('KeyR') && (state.won || state.lost || state.started)) resetGame();
  state.thrusting = thrust > 0;
  // Stellar currents: inside a luminous stream the plasma carries the ship for free.
  // While a scan runs, station-keeping thrusters anchor the ship — a scan never drifts off.
  state.inCurrent = null;
  if (state.scan) { const anchor = Math.pow(0.78, f); ship.vx *= anchor; ship.vy *= anchor; }
  for (const c of state.scan || !state.started ? [] : state.world.currents || []) {
    const dx = c.x2 - c.x1; const dy = c.y2 - c.y1; const len2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((ship.x - c.x1) * dx + (ship.y - c.y1) * dy) / len2));
    const px = c.x1 + dx * t; const py = c.y1 + dy * t;
    if (Math.hypot(ship.x - px, ship.y - py) < CURRENT_WIDTH) {
      state.inCurrent = c;
      ship.vx += Math.cos(c.angle) * CURRENT_FORCE * f; ship.vy += Math.sin(c.angle) * CURRENT_FORCE * f;
      if (Math.random() < 0.35) state.particles.push({ x: ship.x, y: ship.y, vx: Math.cos(c.angle) * 1.4, vy: Math.sin(c.angle) * 1.4, life: 0.8, size: 2, color: c.color });
    }
  }
  if (state.inCurrent && state._lastCurrent !== state.inCurrent) setStatus('Riding the ' + state.inCurrent.name + ' — free thrust, no fuel burned!');
  state._lastCurrent = state.inCurrent;
  state.trail.push({ x: ship.x, y: ship.y });
  if (state.trail.length > 26) state.trail.shift();
  const dragF = Math.pow(DRAG, f);
  ship.vx *= dragF; ship.vy *= dragF;
  ship.x = Math.max(20, Math.min(WORLD_WIDTH - 20, ship.x + ship.vx * f));
  ship.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, ship.y + ship.vy * f));
  if (state.thrusting && Math.random() < 0.7) state.particles.push({ x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16, vx: -ship.vx * 0.3, vy: -ship.vy * 0.3, life: 0.7, size: 2.4, color: '#6ee7ff' });
  for (const pt of state.particles) { pt.x += (pt.vx || 0) * f; pt.y += (pt.vy || 0) * f; pt.life -= dt * 1.4; }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const a of state.world.asteroids) {
    a.x += a.vx * f; a.y += a.vy * f; a.spin += dt * 0.4;
    if (a.x < 30 || a.x > WORLD_WIDTH - 30) a.vx *= -1;
    if (a.y < 30 || a.y > WORLD_HEIGHT - 30) a.vy *= -1;
    if (state.started && !state.won && Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + 12 && state.time - (a._hitAt || -9) > 1.2) {
      a._hitAt = state.time; state.hull -= ASTEROID_DAMAGE; burst(ship.x, ship.y, '#ff5d73', 12); audio.hurt();
      addLog('Asteroid impact! Hull -' + ASTEROID_DAMAGE + ' (' + Math.max(0, Math.round(state.hull)) + ' left).', 'bad');
      if (state.hull <= 0) loseGame('The hull gave way among the asteroids.');
    }
  }
  if (state.scan) {
    const s = state.scan; s.t += dt; s.progress = s.t / SCAN_SECONDS;
    const d = Math.hypot(s.planet.x - ship.x, s.planet.y - ship.y) - s.planet.r;
    if (d > SCAN_RANGE + 40) { addLog('Scan of ' + s.planet.name + ' broken — drifted out of range.', 'bad'); state.scan = null; }
    else if (s.progress >= 1) { state.scan = null; finishScan(s.planet); }
  }
  for (const click of input.takeClicks()) {
    const camX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, ship.x - VIEW_WIDTH / 2));
    const camY = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, ship.y - VIEW_HEIGHT / 2));
    const wx = click.x + camX; const wy = click.y + camY;
    state.marker = { x: wx, y: wy };
    const { planet, distance } = nearestPlanet(state.world, wx, wy);
    if (planet && distance < 90) { selectPlanet(planet); setStatus('Course marker: ' + planet.name + ' — ' + planet.kind + '.'); }
    else setStatus('Course marker set. Fly to the gold ring.');
  }
  if (state.started && state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 0.25 && !state.won && !state.lost) loseGame('Out of fuel, the ship drifted silent into the dark.');
  input.endFrame();
  updateHud();
}
function updateHud() {
  document.getElementById('res-fuel').textContent = '⛽ Fuel ' + Math.max(0, Math.round(state.fuel));
  document.getElementById('res-hull').textContent = '🛡 Hull ' + Math.max(0, Math.round(state.hull));
  document.getElementById('res-credits').textContent = '◉ Credits ' + state.credits;
  document.getElementById('res-data').textContent = '⬢ Data ' + state.data;
  document.getElementById('res-artifacts').textContent = '✦ Artifacts ' + state.artifacts + ' / ' + ARTIFACT_TARGET;
  document.getElementById('res-score').textContent = 'Score ' + state.score;
  document.getElementById('clock').textContent = 'Expedition Day ' + state.day + ' · Surveyed ' + state.surveyed + '/' + SURVEY_TARGET;
}
function render() {
  drawWorld(ctx, state, { w: VIEW_WIDTH, h: VIEW_HEIGHT, worldW: WORLD_WIDTH, worldH: WORLD_HEIGHT });
  drawMinimap(mini, state);
}
const isShot = applyShotScene(state, addLog);
if (isShot) {
  overlay.classList.add('hidden');
  const focus = state.world.planets.reduce((best, p) => {
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    return d < best.d ? { p, d } : best;
  }, { p: state.world.planets[0], d: Infinity });
  selectPlanet(focus.p);
  for (let i = 0; i < 22; i++) state.trail.push({ x: state.ship.x - Math.cos(state.ship.angle) * i * 7, y: state.ship.y - Math.sin(state.ship.angle) * i * 7 });
  updateHud();
}
render();
requestAnimationFrame(frame);
