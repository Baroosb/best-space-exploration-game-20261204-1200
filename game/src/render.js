// Canvas rendering — nebulae, parallax stars, planets, station, asteroids, ship and particles.
export function drawWorld(ctx, state, view) {
  const { world, ship, particles, marker, scan } = state;
  const camX = Math.max(0, Math.min(view.worldW - view.w, ship.x - view.w / 2));
  const camY = Math.max(0, Math.min(view.worldH - view.h, ship.y - view.h / 2));
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, '#071233'); grad.addColorStop(0.55, '#050a1c'); grad.addColorStop(1, '#0a1030');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, view.w, view.h);
  for (const n of world.nebulas) {
    const g = ctx.createRadialGradient(n.x - camX, n.y - camY, 10, n.x - camX, n.y - camY, n.r);
    g.addColorStop(0, n.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x - camX, n.y - camY, n.r, 0, 6.29); ctx.fill();
  }
  drawStars(ctx, world.starsBack, camX, camY, 0.35, '#9db8e8');
  drawStars(ctx, world.starsFront, camX, camY, 0.7, '#ffffff');
  drawCurrents(ctx, world.currents || [], camX, camY, state.time);
  if (state.trail) {
    for (let i = 0; i < state.trail.length; i++) {
      const t = state.trail[i];
      ctx.globalAlpha = (i / state.trail.length) * 0.5;
      ctx.fillStyle = '#6ee7ff';
      ctx.beginPath(); ctx.arc(t.x - camX, t.y - camY, 1.5 + (i / state.trail.length) * 3.5, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const st = world.station;
  ctx.save(); ctx.translate(st.x - camX, st.y - camY);
  ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, st.r, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#12325e'; ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('AURIGA', 0, 4);
  ctx.fillStyle = '#cfe6ff'; ctx.font = '11px sans-serif'; ctx.fillText('Station · F refuel', 0, st.r + 16);
  ctx.restore();
  for (const p of world.planets) drawPlanet(ctx, p, camX, camY, scan);
  for (const a of world.asteroids) {
    ctx.save(); ctx.translate(a.x - camX, a.y - camY); ctx.rotate(a.spin);
    ctx.fillStyle = '#4d5468'; ctx.strokeStyle = '#8a94ad'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 7; i++) { const ang = (i / 7) * 6.29; const rr = a.r * (0.75 + ((i * 37) % 10) / 28); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rr, Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (marker) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(marker.x - camX, marker.y - camY, 14 + Math.sin(state.time * 5) * 3, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('COURSE', marker.x - camX, marker.y - camY - 20);
  }
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x - camX, pt.y - camY, pt.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, ship, camX, camY, state.thrusting);
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
  return { camX, camY };
}
function drawCurrents(ctx, currents, camX, camY, time) {
  for (const c of currents) {
    const x1 = c.x1 - camX; const y1 = c.y1 - camY; const x2 = c.x2 - camX; const y2 = c.y2 - camY;
    ctx.save();
    ctx.strokeStyle = c.color; ctx.globalAlpha = 0.16; ctx.lineWidth = 52; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2.5; ctx.setLineDash([26, 34]); ctx.lineDashOffset = -time * 90;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 0.95; ctx.fillStyle = c.color;
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('≈ ' + c.name.toUpperCase() + ' · ride it free ≈', (x1 + x2) / 2, (y1 + y2) / 2 - 34);
    ctx.restore();
  }
}
function drawStars(ctx, stars, camX, camY, par, color) {
  ctx.fillStyle = color;
  for (const s of stars) {
    const x = s.x - camX * par; const y = s.y - camY * par;
    if (x < -4 || y < -4 || x > 980 || y > 620) continue;
    ctx.globalAlpha = 0.45 + s.s / 4; ctx.fillRect(x, y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
}
function drawPlanet(ctx, p, camX, camY, scan) {
  const x = p.x - camX; const y = p.y - camY;
  if (x < -90 || y < -90 || x > 1050 || y > 690) return;
  const glow = ctx.createRadialGradient(x, y, p.r * 0.4, x, y, p.r * 2.1);
  glow.addColorStop(0, p.color + '55'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, p.r * 2.1, 0, 6.29); ctx.fill();
  const body = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.35, p.r * 0.2, x, y, p.r);
  body.addColorStop(0, '#ffffff'); body.addColorStop(0.25, p.color); body.addColorStop(1, '#101828');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.arc(x - p.r * 0.3, y + p.r * 0.15, p.r * 0.22, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + p.r * 0.35, y - p.r * 0.3, p.r * 0.16, 0, 6.29); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x - p.r, y - p.r * 0.45, p.r * 2, p.r * 0.18);
  ctx.fillRect(x - p.r, y + p.r * 0.28, p.r * 2, p.r * 0.13);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath(); ctx.ellipse(x + p.r * 0.1, y + p.r * 0.5, p.r * 0.55, p.r * 0.16, 0.3, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29); ctx.stroke();
  const moonA = p.id * 1.7 + performance.now() / 9000;
  const mx = x + Math.cos(moonA) * p.r * 1.5; const my = y + Math.sin(moonA) * p.r * 0.62;
  ctx.fillStyle = '#d9e4f2'; ctx.beginPath(); ctx.arc(mx, my, 5, 0, 6.29); ctx.fill();
  if (p.ring) { ctx.strokeStyle = 'rgba(255,230,160,0.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, p.r * 1.55, p.r * 0.42, -0.35, 0, 6.29); ctx.stroke(); }
  if (scan && scan.planet === p) {
    ctx.strokeStyle = '#52ffa8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, p.r + 12 + Math.sin(scan.t * 9) * 4, 0, 6.29 * scan.progress); ctx.stroke();
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(p.name + (p.surveyed ? ' ✓' : ''), x, y - p.r - 12);
  ctx.fillStyle = '#bcd4f5'; ctx.font = '11px sans-serif';
  ctx.fillText(p.kind + (p.hasArtifact && !p.artifactTaken ? ' · ✦ signal' : ''), x, y + p.r + 18);
}
function drawShip(ctx, ship, camX, camY, thrusting) {
  const x = ship.x - camX; const y = ship.y - camY;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ship.angle);
  if (thrusting) {
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-14, 5); ctx.lineTo(-26 - Math.random() * 10, 0); ctx.lineTo(-14, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6ee7ff'; ctx.beginPath(); ctx.moveTo(-14, 3); ctx.lineTo(-21 - Math.random() * 6, 0); ctx.lineTo(-14, -3); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff'; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, 11); ctx.lineTo(-5, 0); ctx.lineTo(-10, -11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(6, 0, 4.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, 11); ctx.lineTo(-10, -11); ctx.closePath(); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(110,231,255,0.35)'; ctx.beginPath(); ctx.arc(x, y, 24 + Math.sin(performance.now() / 300) * 2, 0, 6.29); ctx.stroke();
}
export function drawMinimap(ctx, state) {
  const w = ctx.canvas.width; const h = ctx.canvas.height;
  ctx.fillStyle = '#040814'; ctx.fillRect(0, 0, w, h);
  const sx = w / state.worldW; const sy = h / state.worldH;
  for (const p of state.world.planets) { ctx.fillStyle = p.surveyed ? '#52ffa8' : p.color; ctx.beginPath(); ctx.arc(p.x * sx, p.y * sy, p.surveyed ? 4 : 3, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = '#6ee7ff'; ctx.fillRect(state.world.station.x * sx - 3, state.world.station.y * sy - 3, 6, 6);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(state.ship.x * sx, state.ship.y * sy, 3.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.strokeRect(state.ship.x * sx - 2, state.ship.y * sy - 2, 4, 4);
}
