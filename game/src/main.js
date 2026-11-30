// Ember Isle — main.js
// One clear job: run the game. The loop, the state machine (title, play,
// pause, sleep, game over), the clock that turns day into night, hunger and
// health, gathering, wolf spawns, weather, the camera, and the bridge to the
// renderer and the sounds. Everything it needs lives in the other files;
// this file only wires them together and ticks them.
import { CONFIG, RECIPES } from './config.js';
import { mulberry32, range } from './random.js';
import { makeWorld, nearestGatherable, nearestCampfire, nearestShelter, regrow, groundAt } from './world.js';
import { makePlayer, makeWolf, movePlayer, updateWolves, axeSwing } from './entities.js';
import { craft, costText } from './craft.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7');

const game = {
  world: makeWorld(seed),
  player: null,
  wolves: [],
  cam: { x: CONFIG.islandCX, y: CONFIG.islandCY },
  screen: 'title',
  day: 1,
  isNight: false,
  darkness: 0,
  timeLabel: 'Morning',
  toast: '',
  toastT: 0,
  prompt: '',
  floaters: [],
  frozen: false,
  sleepFade: 0,
  sleeping: false,
  wolvesSpawnedTonight: 0,
  rng: mulberry32(seed * 31 + 5),
  muted: false,
  updateDerived() {
    const t = this.world.time % CONFIG.dayLength;
    this.isNight = t > CONFIG.daySeconds;
    const duskIn = CONFIG.daySeconds - 12;
    const dawnIn = CONFIG.dayLength - 10;
    let dark = 0;
    if (t > CONFIG.daySeconds && t < dawnIn) dark = 1;
    else if (t >= duskIn && t <= CONFIG.daySeconds) dark = (t - duskIn) / 12;
    else if (t >= dawnIn) dark = 1 - (t - dawnIn) / 10;
    this.darkness = Math.max(0, Math.min(1, dark));
    this.day = Math.floor(this.world.time / CONFIG.dayLength) + 1;
    this.timeLabel = t < 30 ? 'Morning' : t < CONFIG.daySeconds - 12 ? 'Day' : t < CONFIG.daySeconds ? 'Dusk' : t < CONFIG.dayLength - 10 ? 'Night' : 'Dawn';
  },
};
game.player = makePlayer(CONFIG.islandCX, CONFIG.islandCY + 120);

const audio = makeAudio();
const input = makeInput(canvas);

function resize() {
  const scale = Math.min(window.innerWidth / CONFIG.viewW, window.innerHeight / CONFIG.viewH);
  canvas.style.width = `${Math.floor(CONFIG.viewW * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.viewH * scale)}px`;
  canvas.width = CONFIG.viewW;
  canvas.height = CONFIG.viewH;
}
window.addEventListener('resize', resize);
resize();

function say(msg, secs) {
  game.toast = msg;
  game.toastT = secs || 3.2;
}

function floater(x, y, text, color) {
  game.floaters.push({ x, y, text, color: color || '#ffe082', life: 1 });
}

function gather() {
  const p = game.player;
  const target = nearestGatherable(game.world, p.x, p.y, CONFIG.gatherRange);
  if (!target) return;
  const { kind, obj } = target;
  obj.shake = 0.25;
  audio.chop();
  if (kind === 'tree') {
    obj.hp -= 1;
    p.wood += CONFIG.woodPerHit;
    p.gathered++;
    floater(obj.x, obj.y - 60, `+${CONFIG.woodPerHit} wood`, '#a1887f');
    if (obj.hp <= 0) {
      game.world.trees = game.world.trees.filter((t) => t !== obj);
      game.world.stumps.push({ x: obj.x, y: obj.y });
      say('Tree felled — the isle provides');
    }
  } else if (kind === 'rock') {
    obj.hp -= 1;
    p.stone += CONFIG.stonePerHit;
    p.gathered++;
    floater(obj.x, obj.y - 40, `+${CONFIG.stonePerHit} stone`, '#b0bec5');
    if (obj.hp <= 0) {
      game.world.rocks = game.world.rocks.filter((r) => r !== obj);
      say('Rock broken apart');
    }
  } else if (kind === 'bush') {
    const n = obj.berries;
    obj.berries = 0;
    p.berries += n;
    p.gathered++;
    audio.pickup();
    floater(obj.x, obj.y - 30, `+${n} berries`, '#ef5350');
    say('Berries picked — food for the road');
  }
}

function sleepInShelter() {
  const p = game.player;
  game.sleeping = true;
  game.sleepFade = 0;
  say('Sleeping through the night…');
}

function spawnWolves() {
  const p = game.player;
  const count = Math.min(2 + game.day, CONFIG.maxWolvesNight);
  for (let i = 0; i < count; i++) {
    const a = game.rng() * Math.PI * 2;
    const r = 420 + game.rng() * 120;
    const x = Math.max(60, Math.min(CONFIG.worldW - 60, p.x + Math.cos(a) * r));
    const y = Math.max(60, Math.min(CONFIG.worldH - 60, p.y + Math.sin(a) * r));
    game.wolves.push(makeWolf(x, y));
  }
  game.wolvesSpawnedTonight = game.wolves.length;
  audio.growl();
  say('Wolves in the dark — stay near the fire!');
}

function step(dt) {
  const p = game.player;
  const w = game.world;
  const wasNight = game.isNight;
  w.time += dt;
  game.updateDerived();
  // dawn: wolves flee, the isle regrows, a new day begins
  if (wasNight && !game.isNight && w.time % CONFIG.dayLength < 2) {
    game.wolves = [];
    regrow(w, game.rng);
    game.wolvesSpawnedTonight = 0;
    audio.dawn();
    say(`Day ${game.day} dawns — gather while the sun is up`);
  }
  if (!wasNight && game.isNight) {
    audio.dusk();
    spawnWolves();
    game.wolvesSpawnedTonight = game.wolves.length;
  }
  if (game.isNight && game.wolvesSpawnedTonight < Math.min(2 + game.day, CONFIG.maxWolvesNight) && w.time % 1 < dt) {
    // reinforcements trickle in while the night is young
    if (game.rng() < 0.02) spawnWolves();
  }
  // weather
  w.weatherT -= dt;
  if (w.weatherT <= 0) {
    w.weather = w.weather === 'rain' ? 'clear' : 'rain';
    w.weatherT = w.weather === 'rain' ? range(game.rng, 8, 14) : range(game.rng, 45, 80);
    if (w.weather === 'rain') say('Rain rolls in over the isle');
  }
  if (w.weather === 'rain') {
    while (w.rainDrops.length < 90) w.rainDrops.push({ x: game.rng() * CONFIG.viewW, y: game.rng() * CONFIG.viewH });
    for (const d of w.rainDrops) {
      d.y += 620 * dt;
      d.x -= 60 * dt;
      if (d.y > CONFIG.viewH) { d.y = -20; d.x = game.rng() * (CONFIG.viewW + 40); }
    }
  }
  // player timers
  if (p.swingT > 0) p.swingT -= dt;
  if (p.swingCd > 0) p.swingCd -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
  for (const list of [w.trees, w.rocks, w.bushes]) for (const o of list) if (o.shake > 0) o.shake -= dt;
  // movement: keyboard, or click-to-walk
  const axis = input.axis();
  if (axis.x !== 0 || axis.y !== 0) {
    p.moveTarget = null;
    movePlayer(p, axis.x, axis.y, dt, w);
  } else if (p.moveTarget) {
    const dx = p.moveTarget.x - p.x;
    const dy = p.moveTarget.y - p.y;
    if (Math.hypot(dx, dy) < 12) {
      p.moveTarget = null;
    } else {
      movePlayer(p, dx, dy, dt, w);
    }
  }
  // hunger, starvation, fire warmth
  const nearFire = nearestCampfire(w, p.x, p.y, CONFIG.fireWarmRadius);
  const drain = game.isNight && nearFire ? CONFIG.hungerDrainPerSec * 0.55 : CONFIG.hungerDrainPerSec;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) {
    p.hp -= CONFIG.starveDrainPerSec * dt;
    if (Math.random() < dt * 0.5) say('Starving! Eat something — berries, cooked meat');
  }
  if (nearFire && p.hp < CONFIG.healthMax) p.hp = Math.min(CONFIG.healthMax, p.hp + CONFIG.fireHealPerSec * dt);
  // wolves
  const bite = updateWolves(game.wolves, p, w, dt);
  if (bite) {
    p.hp -= bite.bite;
    p.hurtT = 0.5;
    audio.hurt();
    floater(p.x, p.y - 40, `-${bite.bite} HP`, '#ef5350');
    say('A wolf bit you!');
  }
  // axe swing
  if (input.wasPressed(' ') && p.swingCd <= 0) {
    p.swingT = 0.28;
    p.swingCd = 0.4;
    audio.chop();
    const hits = axeSwing(p, game.wolves);
    for (const wolf of hits) {
      floater(wolf.x, wolf.y - 24, `-${CONFIG.axeDamage}`, '#ffca28');
    }
    const dead = game.wolves.filter((wolf) => wolf.hp <= 0);
    for (const wolf of dead) {
      p.meat += 1;
      p.wolvesSlain++;
      audio.wolfDown();
      floater(wolf.x, wolf.y - 30, '+1 raw meat', '#ef9a9a');
      say('Wolf driven off — raw meat. Cook it at a campfire.');
    }
    game.wolves = game.wolves.filter((wolf) => wolf.hp > 0);
  }
  // gather / use
  if (input.wasPressed('e')) {
    const shelter = nearestShelter(w, p.x, p.y, 90);
    if (shelter && game.isNight) sleepInShelter();
    else gather();
  }
  // crafting keys
  for (const recipe of RECIPES) {
    if (!input.wasPressed(recipe.key)) continue;
    const res = craft(p, w, recipe.key);
    if (res.ok) {
      audio[res.kind === 'eat' ? 'eat' : 'craft']();
      say(res.msg);
      if (res.kind === 'campfire' || res.kind === 'shelter') floater(p.x, p.y - 44, res.kind === 'campfire' ? 'Campfire built!' : 'Shelter built!', '#ffe082');
    } else if (res.msg) {
      say(res.msg);
    }
  }
  // click: walk to a point, or walk to a resource and gather it
  if (input.click) {
    const wx = input.click.x - CONFIG.viewW / 2 + game.cam.x;
    const wy = input.click.y - CONFIG.viewH / 2 + game.cam.y;
    const target = nearestGatherable(w, wx, wy, 60);
    if (target) {
      p.moveTarget = { x: target.obj.x, y: target.obj.y, gather: target };
    } else {
      p.moveTarget = { x: wx, y: wy };
    }
  }
  if (p.moveTarget && p.moveTarget.gather) {
    const t = p.moveTarget.gather;
    if (Math.hypot(t.obj.x - p.x, t.obj.y - p.y) < CONFIG.gatherRange) {
      p.moveTarget = null;
      gather();
    }
  }
  // prompt: what E does right now
  const near = nearestGatherable(w, p.x, p.y, CONFIG.gatherRange);
  const shelterNear = nearestShelter(w, p.x, p.y, 90);
  if (shelterNear && game.isNight) game.prompt = 'E — Sleep in shelter';
  else if (near) game.prompt = near.kind === 'tree' ? 'E — Chop pine' : near.kind === 'rock' ? 'E — Break rock' : 'E — Pick berries';
  else game.prompt = '';
  // camera
  game.cam.x += (Math.max(CONFIG.viewW / 2, Math.min(CONFIG.worldW - CONFIG.viewW / 2, p.x)) - game.cam.x) * Math.min(1, dt * 5);
  game.cam.y += (Math.max(CONFIG.viewH / 2, Math.min(CONFIG.worldH - CONFIG.viewH / 2, p.y)) - game.cam.y) * Math.min(1, dt * 5);
  // toast + floaters
  if (game.toastT > 0) game.toastT -= dt;
  for (const f of game.floaters) { f.y -= 34 * dt; f.life -= dt * 0.9; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  // fire crackle volume by distance
  const fire = nearestCampfire(w, p.x, p.y, 400);
  audio.setFireLevel(fire ? 1 - Math.hypot(fire.x - p.x, fire.y - p.y) / 400 : 0);
  // death
  if (p.hp <= 0) {
    p.hp = 0;
    game.screen = 'over';
    audio.setFireLevel(0);
  }
}

function sleepStep(dt) {
  // fade to black, jump to dawn, wake with healed body and an empty belly
  game.sleepFade = Math.min(1, game.sleepFade + dt * 1.4);
  if (game.sleepFade >= 1 && game.sleeping) {
    game.sleeping = false;
    const w = game.world;
    w.time = Math.ceil(w.time / CONFIG.dayLength) * CONFIG.dayLength + 4;
    game.wolves = [];
    game.wolvesSpawnedTonight = 0;
    regrow(w, game.rng);
    game.player.hp = Math.min(CONFIG.healthMax, game.player.hp + CONFIG.shelterHeal);
    game.player.hunger = Math.max(0, game.player.hunger - CONFIG.sleepHungerCost);
    game.updateDerived();
    audio.dawn();
    say(`Day ${game.day} — slept well. The isle waits.`);
    game.screen = 'play';
  }
  if (!game.sleeping) game.sleepFade = Math.max(0, game.sleepFade - dt * 1.4);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.wasPressed('m')) {
    game.muted = !game.muted;
    audio.muted = game.muted;
    say(game.muted ? 'Sound off' : 'Sound on');
  }
  if (game.screen === 'title') {
    if (input.wasPressed('Enter') || input.click) {
      audio.ensure();
      game.screen = 'play';
      say('Gather wood and stone before dark — the wolves come at night');
    }
  } else if (game.screen === 'play') {
    if (input.wasPressed('p')) {
      game.screen = 'pause';
    } else if (!game.frozen && !game.sleeping) {
      step(dt);
    }
    if (game.sleeping) {
      sleepStep(dt);
      if (!game.sleeping) game.screen = 'play';
    }
  } else if (game.screen === 'pause') {
    if (input.wasPressed('p')) game.screen = 'play';
  } else if (game.screen === 'over') {
    if (input.wasPressed('r')) {
      game.world = makeWorld(seed);
      game.player = makePlayer(CONFIG.islandCX, CONFIG.islandCY + 120);
      game.wolves = [];
      game.cam = { x: CONFIG.islandCX, y: CONFIG.islandCY + 120 };
      game.floaters = [];
      game.screen = 'play';
      say('A new dawn, a new try');
    }
  }
  game.updateDerived();
  render(ctx, game);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot scenes (?shot=day|dusk|night|shelter&seed=N): fixed setup, frozen time.
const shot = params.get('shot');
if (shot) {
  game.screen = 'play';
  applyShot(game, shot, seed);
  game.cam.x = Math.max(CONFIG.viewW / 2, Math.min(CONFIG.worldW - CONFIG.viewW / 2, game.player.x));
  game.cam.y = Math.max(CONFIG.viewH / 2, Math.min(CONFIG.worldH - CONFIG.viewH / 2, game.player.y));
  game.updateDerived();
}

// Test hook: the play-test reads the live state through this, never the DOM.
window.__ember = game;
window.__emberAudio = audio;
requestAnimationFrame(frame);
