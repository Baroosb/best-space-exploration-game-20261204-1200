// Keyboard and mouse input — held keys, one-shot actions and course clicks.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({ x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) });
  });
  return {
    held,
    wasPressed(code) { return pressed.has(code); },
    takeClicks() { const out = clicks.splice(0, clicks.length); return out; },
    endFrame() { pressed.clear(); },
  };
}
