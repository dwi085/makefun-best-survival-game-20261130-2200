// Ember Isle — render.js
// One clear job: everything the eye sees. Terrain (water, sand, grass with a
// wobbling shore), trees, rocks, bushes, campfires and shelters, the player
// and the wolves, firelight and the dark of night, rain, floating pickup
// text, and the HUD — health and hunger bars, the day dial, the inventory,
// the recipe bar — in the same hand-drawn art as the world. No game rules
// live here; it only draws the state main.js hands it.
import { CONFIG } from './config.js';
import { groundAt, shoreEdge } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,16,10,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.2 + t.sway) * 2;
  const shx = t.shake > 0 ? (Math.random() - 0.5) * 4 : 0;
  const x = t.x + shx;
  const y = t.y;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 5, y - 6, 10, 22);
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.moveTo(x + sway - 26, y - 2);
  ctx.lineTo(x + sway, y - 52);
  ctx.lineTo(x + sway + 26, y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#388e3c';
  ctx.beginPath();
  ctx.moveTo(x + sway - 20, y - 22);
  ctx.lineTo(x + sway, y - 64);
  ctx.lineTo(x + sway + 20, y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(x + sway - 12, y - 30);
  ctx.lineTo(x + sway, y - 58);
  ctx.lineTo(x + sway + 4, y - 30);
  ctx.closePath();
  ctx.fill();
  if (t.hp < t.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x - 14, y - 74, 28, 5);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(x - 14, y - 74, 28 * (t.hp / t.maxHp), 5);
  }
}

function drawRock(ctx, r) {
  const shx = r.shake > 0 ? (Math.random() - 0.5) * 4 : 0;
  ctx.fillStyle = '#8d9aa5';
  ctx.beginPath();
  ctx.ellipse(r.x + shx, r.y, r.r, r.r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#aeb9c2';
  ctx.beginPath();
  ctx.ellipse(r.x + shx - r.r * 0.25, r.y - r.r * 0.28, r.r * 0.55, r.r * 0.4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e7b85';
  ctx.beginPath();
  ctx.ellipse(r.x + shx + r.r * 0.3, r.y + r.r * 0.3, r.r * 0.35, r.r * 0.22, 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(r.x - 14, r.y - r.r - 12, 28, 5);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(r.x - 14, r.y - r.r - 12, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawBush(ctx, b, time) {
  const sway = Math.sin(time * 1.6 + b.sway) * 1.5;
  const shx = b.shake > 0 ? (Math.random() - 0.5) * 4 : 0;
  ctx.fillStyle = '#1b5e20';
  ctx.beginPath();
  ctx.arc(b.x + shx - 12, b.y, 14, 0, Math.PI * 2);
  ctx.arc(b.x + shx + 12, b.y, 14, 0, Math.PI * 2);
  ctx.arc(b.x + shx, b.y - 10, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e53935';
  for (let i = 0; i < b.berries; i++) {
    const a = -0.6 + i * 0.6 + sway * 0.02;
    ctx.beginPath();
    ctx.arc(b.x + shx + Math.cos(a) * 13, b.y - 8 + Math.sin(a) * 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, f, time, night) {
  const flick = Math.sin(time * 9 + f.x) * 0.5 + Math.sin(time * 13.7) * 0.5;
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 8, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4e342e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(f.x - 18, f.y + 12);
  ctx.lineTo(f.x + 18, f.y + 2);
  ctx.moveTo(f.x + 18, f.y + 12);
  ctx.lineTo(f.x - 18, f.y + 2);
  ctx.stroke();
  const h = 26 + flick * 3;
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(f.x - 12, f.y + 6);
  ctx.quadraticCurveTo(f.x - 14, f.y - h * 0.6, f.x, f.y - h);
  ctx.quadraticCurveTo(f.x + 14, f.y - h * 0.6, f.x + 12, f.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.moveTo(f.x - 7, f.y + 6);
  ctx.quadraticCurveTo(f.x - 8, f.y - h * 0.45, f.x, f.y - h * 0.62);
  ctx.quadraticCurveTo(f.x + 8, f.y - h * 0.45, f.x + 7, f.y + 6);
  ctx.closePath();
  ctx.fill();
  if (night) {
    const g = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, 190);
    g.addColorStop(0, 'rgba(255,170,60,0.34)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 190, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShelter(ctx, s) {
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(s.x - 34, s.y + 16);
  ctx.lineTo(s.x - 20, s.y - 26);
  ctx.lineTo(s.x + 20, s.y - 26);
  ctx.lineTo(s.x + 34, s.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a1887f';
  ctx.beginPath();
  ctx.moveTo(s.x - 24, s.y + 16);
  ctx.lineTo(s.x - 14, s.y - 16);
  ctx.lineTo(s.x + 14, s.y - 16);
  ctx.lineTo(s.x + 24, s.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.moveTo(s.x - 8, s.y + 16);
  ctx.lineTo(s.x, s.y - 6);
  ctx.lineTo(s.x + 8, s.y + 16);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 2.5 : Math.sin(time * 2) * 1;
  const x = p.x;
  const y = p.y + bob * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, p.y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs
  ctx.fillStyle = '#4e342e';
  const lp = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.fillRect(x - 9, y + 6 + Math.max(0, -lp) * 0.4, 7, 12);
  ctx.fillRect(x + 2, y + 6 + Math.max(0, lp) * 0.4, 7, 12);
  // body — leaf-green tunic
  ctx.fillStyle = '#43a047';
  roundRect(ctx, x - 13, y - 8, 26, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(x - 13, y + 6, 26, 5);
  // head
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.arc(x, y - 19, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#212121';
  ctx.beginPath();
  ctx.arc(x + Math.cos(p.face) * 4 - 3, y - 16 + Math.sin(p.face) * 3, 1.8, 0, Math.PI * 2);
  ctx.arc(x + Math.cos(p.face) * 4 + 3, y - 16 + Math.sin(p.face) * 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // axe in hand, swings on Space
  const swing = p.swingT > 0 ? Math.sin((1 - p.swingT / 0.28) * Math.PI) * -1.6 : 0;
  const ax = x + Math.cos(p.face) * 18;
  const ay = y + Math.sin(p.face) * 14;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(p.face + swing);
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath();
  ctx.moveTo(16, -8);
  ctx.lineTo(26, 0);
  ctx.lineTo(16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (p.hurtT > 0) {
    ctx.fillStyle = 'rgba(229,57,53,0.35)';
    ctx.beginPath();
    ctx.arc(x, y - 6, 24, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWolf(ctx, w) {
  const bob = Math.sin(w.phase) * 2;
  const x = w.x;
  const y = w.y + bob * 0.3;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, w.y + 12, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const hurt = w.hurtT > 0;
  ctx.fillStyle = hurt ? '#8e8e8e' : '#546e7a';
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 20, y - 6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? '#8e8e8e' : '#546e7a';
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 14);
  ctx.lineTo(x + 18, y - 24);
  ctx.lineTo(x + 23, y - 13);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 14);
  ctx.lineTo(x + 28, y - 24);
  ctx.lineTo(x + 31, y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 4);
  ctx.lineTo(x - 32, y - 10);
  ctx.lineTo(x - 30, y + 2);
  ctx.closePath();
  ctx.fill();
  // glowing eyes — the threat you spot first at night
  ctx.fillStyle = '#ffea00';
  ctx.beginPath();
  ctx.arc(x + 22, y - 9, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 26, y - 6, 2.4, 0, Math.PI * 2);
  ctx.fill();
  if (w.hp < 36) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 16, y - 26, 32, 5);
    ctx.fillStyle = '#e53935';
    ctx.fillRect(x - 16, y - 26, 32 * (w.hp / 36), 5);
  }
}

function drawHUD(ctx, g) {
  const p = g.player;
  const W = CONFIG.viewW;
  ctx.save();
  // top-left: health + hunger
  ctx.fillStyle = 'rgba(16,20,16,0.55)';
  roundRect(ctx, 14, 12, 268, 74, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // small heart drawn, not an emoji glyph (headless fonts may lack emoji)
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(31, 30, 5, 0, Math.PI * 2);
  ctx.arc(41, 30, 5, 0, Math.PI * 2);
  ctx.moveTo(26, 31);
  ctx.lineTo(36, 41);
  ctx.lineTo(46, 31);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('HEALTH', 50, 32);
  bar(ctx, 122, 22, 146, 16, p.hp / CONFIG.healthMax, p.hp > 30 ? '#66bb6a' : '#e53935', 'rgba(0,0,0,0.5)');
  ctx.fillStyle = '#ffa726';
  ctx.beginPath();
  ctx.arc(36, 62, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('HUNGER', 50, 62);
  bar(ctx, 122, 52, 146, 16, p.hunger / CONFIG.hungerMax, p.hunger > 25 ? '#ffa726' : '#e53935', 'rgba(0,0,0,0.5)');
  // top-centre: day dial
  ctx.fillStyle = 'rgba(16,20,16,0.55)';
  roundRect(ctx, W / 2 - 130, 12, 260, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${g.day} — ${g.timeLabel}`, W / 2, 30);
  const frac = (g.world.time % CONFIG.dayLength) / CONFIG.dayLength;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, 56, 15, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI + frac * Math.PI;
  const sx = W / 2 + Math.cos(a) * 15;
  const sy = 56 + Math.sin(a) * 15;
  ctx.fillStyle = g.isNight ? '#eceff1' : '#ffd54f';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
  // top-right: inventory
  ctx.fillStyle = 'rgba(16,20,16,0.55)';
  roundRect(ctx, W - 268, 12, 254, 74, 10);
  ctx.fill();
  const inv = [
    ['wood', p.wood, '#8d6e63'],
    ['stone', p.stone, '#90a4ae'],
    ['berry', p.berries, '#ab47bc'],
    ['meat', p.meat, '#ef9a9a'],
  ];
  ctx.font = 'bold 15px system-ui, sans-serif';
  inv.forEach(([kind, n, color], i) => {
    const x = W - 256 + i * 62;
    ctx.fillStyle = color;
    roundRect(ctx, x, 22, 52, 52, 8);
    ctx.fill();
    // drawn glyphs, not emoji: log, stone, berries, meat
    ctx.fillStyle = '#fff';
    if (kind === 'wood') {
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(x + 13, 40, 26, 9);
      ctx.fillStyle = '#d7ccc8';
      ctx.beginPath();
      ctx.arc(x + 39, 44, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'stone') {
      ctx.fillStyle = '#eceff1';
      ctx.beginPath();
      ctx.ellipse(x + 26, 45, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'berry') {
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(x + 20, 42, 6, 0, Math.PI * 2);
      ctx.arc(x + 32, 48, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(x + 26, 45, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef9a9a';
      ctx.fillRect(x + 36, 48, 8, 4);
    }
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(String(n), x + 26, 64);
  });
  // bottom: recipes + controls
  ctx.fillStyle = 'rgba(16,20,16,0.55)';
  roundRect(ctx, 14, CONFIG.viewH - 64, W - 28, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const recipes = [
    '[1] Campfire 5 wood + 3 stone',
    '[2] Shelter 8 wood + 2 stone',
    '[3] Eat berries',
    '[4] Cook meat @fire',
  ];
  ctx.fillText(recipes.join('    '), 28, CONFIG.viewH - 40);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('WASD move · E gather · Space axe · P pause · M mute', W - 28, CONFIG.viewH - 40);
  ctx.textAlign = 'left';
  // toast
  if (g.toast && g.toastT > 0) {
    ctx.font = 'bold 17px system-ui, sans-serif';
    const tw = ctx.measureText(g.toast).width;
    ctx.fillStyle = 'rgba(16,20,16,0.7)';
    roundRect(ctx, W / 2 - tw / 2 - 16, CONFIG.viewH - 118, tw + 32, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe082';
    ctx.textAlign = 'center';
    ctx.fillText(g.toast, W / 2, CONFIG.viewH - 100);
    ctx.textAlign = 'left';
  }
  // prompt above the player: what E does right now
  if (g.prompt) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    const tw = ctx.measureText(g.prompt).width;
    const px = g.player.x - g.cam.x + CONFIG.viewW / 2;
    const py = g.player.y - g.cam.y + CONFIG.viewH / 2;
    ctx.fillStyle = 'rgba(16,20,16,0.7)';
    roundRect(ctx, px - tw / 2 - 10, py - 78, tw + 20, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(g.prompt, px, py - 64);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb74d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBER ISLE', CONFIG.viewW / 2, 170);
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Stranded on a wild isle. Gather by day. Survive the wolves by night.', CONFIG.viewW / 2, 212);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffe082';
  const lines = [
    'WASD / arrows — move      E — gather wood, stone, berries      Click — walk & gather',
    'Space — swing your axe      1 — campfire (wolves fear its light)      2 — shelter (sleep the night away)',
    '3 — eat berries      4 — cook meat at a campfire      Hunger drains — starve and your health follows.',
    'How many days can you last?',
  ];
  lines.forEach((l, i) => ctx.fillText(l, CONFIG.viewW / 2, 300 + i * 30));
  ctx.fillStyle = '#a5d6a7';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to begin', CONFIG.viewW / 2, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('A survival game in a single static page — no network, no account, just you and the isle.', CONFIG.viewW / 2, 520);
  ctx.textAlign = 'left';
}

function drawOver(ctx, g) {
  ctx.fillStyle = 'rgba(10,6,6,0.78)';
  ctx.fillRect(0, 0, CONFIG.viewW, CONFIG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ef5350';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE ISLE CLAIMS YOU', CONFIG.viewW / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${g.day - 1} day${g.day - 1 === 1 ? '' : 's'} — ${g.player.gathered} things gathered, ${g.player.built} built, ${g.player.wolvesSlain} wolves slain.`, CONFIG.viewW / 2, 300);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again', CONFIG.viewW / 2, 360);
  ctx.textAlign = 'left';
}

export function render(ctx, g) {
  const { world, player } = g;
  const W = CONFIG.viewW;
  const H = CONFIG.viewH;
  ctx.clearRect(0, 0, W, H);
  // water
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, g.isNight ? '#0d2b45' : '#1e6f9f');
  wg.addColorStop(1, g.isNight ? '#0a2036' : '#2a8ab8');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, W, H);
  // waves
  ctx.strokeStyle = g.isNight ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const wy = ((i * 173 + world.time * 14) % (H + 80)) - 40;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, wy + Math.sin(x * 0.02 + i * 2 + world.time * 0.8) * 5);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(W / 2 - g.cam.x, H / 2 - g.cam.y);
  // island: sand disc, then grass disc
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
    const r = shoreEdge(a);
    const x = CONFIG.islandCX + Math.cos(a) * r;
    const y = CONFIG.islandCY + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = g.isNight ? '#8a7d55' : '#e6d29a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CONFIG.islandCX, CONFIG.islandCY, CONFIG.sandR, 0, Math.PI * 2);
  ctx.fillStyle = g.isNight ? '#3d5a2e' : '#69a84f';
  ctx.fill();
  // grass shading patches
  ctx.fillStyle = g.isNight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 24; i++) {
    const a = i * 2.399;
    const r = (i * 137) % (CONFIG.sandR - 120);
    ctx.beginPath();
    ctx.ellipse(CONFIG.islandCX + Math.cos(a) * r, CONFIG.islandCY + Math.sin(a) * r * 0.8, 90, 46, a, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of world.tufts) {
    ctx.strokeStyle = g.isNight ? '#4a6b35' : '#558b2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + Math.cos(t.a) * 5, t.y - 9);
    ctx.moveTo(t.x + 4, t.y);
    ctx.lineTo(t.x + 4 + Math.cos(t.a) * 5, t.y - 8);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // drawables sorted by y: stumps, shelters, trees, rocks, bushes, fires, wolves, player
  const draws = [];
  for (const s of world.stumps) draws.push({ y: s.y, fn: () => {
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } });
  for (const s of world.shelters) draws.push({ y: s.y, fn: () => drawShelter(ctx, s) });
  for (const t of world.trees) draws.push({ y: t.y, fn: () => drawTree(ctx, t, world.time) });
  for (const r of world.rocks) draws.push({ y: r.y, fn: () => drawRock(ctx, r) });
  for (const b of world.bushes) draws.push({ y: b.y, fn: () => drawBush(ctx, b, world.time) });
  for (const f of world.campfires) draws.push({ y: f.y, fn: () => drawCampfire(ctx, f, world.time, g.isNight) });
  for (const w of g.wolves) draws.push({ y: w.y, fn: () => drawWolf(ctx, w) });
  draws.push({ y: player.y, fn: () => drawPlayer(ctx, player, world.time) });
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.fn();
  // floating pickup text
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.restore();
  // night darkness (fires already glowed under it)
  if (g.darkness > 0.02) {
    ctx.fillStyle = `rgba(8,12,34,${(g.darkness * 0.62).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    // moonlight pools around campfires cut back through the dark
    for (const f of world.campfires) {
      const fx = f.x - g.cam.x + W / 2;
      const fy = f.y - g.cam.y + H / 2;
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 210);
      grad.addColorStop(0, 'rgba(255,180,80,0.20)');
      grad.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, 210, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // rain
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174,194,224,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of world.rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + 14);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,50,80,0.18)';
    ctx.fillRect(0, 0, W, H);
  }
  drawHUD(ctx, g);
  if (g.screen === 'title') drawTitle(ctx, g);
  if (g.screen === 'over') drawOver(ctx, g);
  if (g.screen === 'pause') {
    ctx.fillStyle = 'rgba(8,14,10,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', W / 2, H / 2 - 10);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to keep surviving', W / 2, H / 2 + 30);
    ctx.textAlign = 'left';
  }
  if (g.sleepFade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${g.sleepFade.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
