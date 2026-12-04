// Deterministic screenshot scenes — ?shot=1|2|3|4 sets up a real game state for captures.
function setStatus(text) {
  const el = document.getElementById('status');
  if (el) el.textContent = text;
}
export function applyShotScene(state, addLog) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return false;
  state.started = true;
  if (shot === '1') {
    state.ship.x = 430; state.ship.y = 340; state.ship.angle = -0.4;
    addLog('Auriga Station: Kepler Chart uploaded. Good hunting, Captain.', '');
    addLog('Aurora Current sighted — ride the luminous stream to save fuel.', 'gold');
    addLog('Course set for Verdantia — garden world, 1st survey target.', '');
    state.marker = { x: 760, y: 470 };
    setStatus('Leaving Auriga Station — riding the Aurora Current toward Verdantia.');
  }
  if (shot === '2') {
    state.ship.x = 760; state.ship.y = 330; state.ship.angle = 0.5;
    state.fuel = 74; state.credits = 86; state.data = 7; state.score = 340; state.surveyed = 2;
    state.world.planets[0].surveyed = true; state.world.planets[2].surveyed = true;
    addLog('SURVEYED Verdantia — algae lakes: +18 fuel harvested.', 'good');
    addLog('SURVEYED Thalassa — deep sonar found a data core: +4 data.', 'good');
    addLog('Discovery: migrating void-whales shadow the ship near Thalassa.', 'gold');
    state.marker = { x: 1290, y: 300 };
    setStatus('Scanning Pyrrhos — volcanic world with an artifact signal.');
  }
  if (shot === '3') {
    state.ship.x = 1180; state.ship.y = 1280; state.ship.angle = -0.9;
    state.fuel = 52; state.credits = 118; state.data = 14; state.artifacts = 2; state.score = 860; state.surveyed = 5;
    for (let i = 0; i < 5; i++) state.world.planets[i].surveyed = true;
    state.world.planets[1].artifactTaken = true; state.world.planets[4].artifactTaken = true;
    addLog('ARTIFACT recovered on Pyrrhos — the Ember Sigil hums in the hold.', 'gold');
    addLog('ARTIFACT recovered on Aurelia Prime — a golden astrolabe, still ticking.', 'gold');
    addLog('SURVEYED Nebulon — cloud skimming: +21 fuel.', 'good');
    addLog('Rode the Violet Drift across the Expanse — zero fuel burned.', 'good');
    state.hull = 82;
    setStatus('Five worlds surveyed — two artifacts secured, hunting the final one.');
  }
  if (shot === '4') {
    state.ship.x = 2140; state.ship.y = 1290; state.ship.angle = 0.2;
    state.fuel = 61; state.credits = 164; state.data = 23; state.artifacts = 3; state.score = 1480; state.surveyed = 8;
    for (let i = 0; i < 8; i++) state.world.planets[i].surveyed = true;
    addLog('ARTIFACT recovered on Reliquary — the Kepler Chart is complete!', 'gold');
    addLog('SURVEYED 8 worlds — expedition objective complete.', 'good');
    addLog('Final score 1,480 — the Expanse is mapped, Captain.', 'gold');
    state.won = true;
    setStatus('★ EXPEDITION COMPLETE — Kepler Chart whole · Score 1,480 ★');
  }
  return true;
}
