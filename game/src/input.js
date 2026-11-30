// Ember Isle — input.js
// One clear job: read the keyboard and mouse and hand the game a clean
// picture each frame — which directions are held, which keys were just
// pressed, where the mouse clicked. The game logic never touches a DOM event.
export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    click: null,
    mouse: { x: 0, y: 0 },
    onKeyDown(key) {
      const k = key.length === 1 ? key.toLowerCase() : key;
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    },
    axis() {
      let x = 0;
      let y = 0;
      if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
      if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
      if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
      if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    wasPressed(k) { return this.pressed.has(k); },
    endFrame() { this.pressed.clear(); this.click = null; },
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    input.onKeyDown(e.key);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys.delete(k);
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.click = { x: input.mouse.x, y: input.mouse.y };
  });
  window.addEventListener('blur', () => input.keys.clear());
  return input;
}
