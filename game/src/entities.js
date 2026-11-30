// Ember Isle — entities.js
// One clear job: the living things. The player (health, hunger, inventory,
// facing, axe swing) and the wolves (chase, bite, fear of campfire light,
// death drops raw meat). No drawing here, no input here — just movement and
// the rules that change a body.
import { CONFIG } from './config.js';
import { groundAt } from './world.js';

export function makePlayer(x, y) {
  return {
    x, y,
    hp: CONFIG.healthMax,
    hunger: CONFIG.hungerMax,
    wood: 0, stone: 0, berries: 2, meat: 0,
    face: -Math.PI / 2,
    moving: false,
    swingT: 0,
    swingCd: 0,
    hurtT: 0,
    walkPhase: 0,
    moveTarget: null,
    gathered: 0,
    built: 0,
    wolvesSlain: 0,
  };
}

export function makeWolf(x, y) {
  return {
    x, y,
    hp: CONFIG.wolfHp,
    biteCd: 0,
    hurtT: 0,
    phase: Math.random() * Math.PI * 2,
    state: 'hunt',
  };
}

export function movePlayer(player, dx, dy, dt, world) {
  if (dx === 0 && dy === 0) { player.moving = false; return; }
  const len = Math.hypot(dx, dy);
  const nx = player.x + (dx / len) * CONFIG.playerSpeed * dt;
  const ny = player.y + (dy / len) * CONFIG.playerSpeed * dt;
  player.face = Math.atan2(dy, dx);
  player.moving = true;
  player.walkPhase += dt * 11;
  if (groundAt(world, nx, player.y) !== 'water') player.x = nx;
  if (groundAt(world, player.x, ny) !== 'water') player.y = ny;
  player.x = Math.max(40, Math.min(CONFIG.worldW - 40, player.x));
  player.y = Math.max(40, Math.min(CONFIG.worldH - 40, player.y));
}

export function updateWolves(wolves, player, world, dt) {
  for (const w of wolves) {
    w.phase += dt * 8;
    if (w.biteCd > 0) w.biteCd -= dt;
    if (w.hurtT > 0) w.hurtT -= dt;
    const fire = world.campfires.find((f) => Math.hypot(f.x - w.x, f.y - w.y) < CONFIG.wolfFearRadius);
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    if (fire) {
      // A wolf will not step into campfire light: it circles just outside it.
      const fx = w.x - fire.x;
      const fy = w.y - fire.y;
      const fd = Math.hypot(fx, fy) || 1;
      if (fd < CONFIG.wolfFearRadius + 12) {
        w.x += (fx / fd) * CONFIG.wolfSpeed * 0.7 * dt;
        w.y += (fy / fd) * CONFIG.wolfSpeed * 0.7 * dt;
      } else {
        w.x += (dx / d) * CONFIG.wolfSpeed * 0.55 * dt;
        w.y += (dy / d) * CONFIG.wolfSpeed * 0.55 * dt;
      }
      continue;
    }
    w.x += (dx / d) * CONFIG.wolfSpeed * dt;
    w.y += (dy / d) * CONFIG.wolfSpeed * dt;
    if (d < 34 && w.biteCd <= 0) {
      w.biteCd = CONFIG.wolfBiteCooldown;
      return { bite: CONFIG.wolfBite, wolf: w };
    }
  }
  return null;
}

// Axe swing: wolves inside the arc in front of the player take damage and
// are knocked back. Returns how many wolves were hit.
export function axeSwing(player, wolves) {
  const hits = [];
  for (const w of wolves) {
    const dx = w.x - player.x;
    const dy = w.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > CONFIG.axeRange) continue;
    let ang = Math.atan2(dy, dx) - player.face;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    if (Math.abs(ang) > CONFIG.axeArc / 2) continue;
    w.hp -= CONFIG.axeDamage;
    w.hurtT = 0.25;
    const kb = 26;
    w.x += (dx / (d || 1)) * kb;
    w.y += (dy / (d || 1)) * kb;
    hits.push(w);
  }
  return hits;
}
