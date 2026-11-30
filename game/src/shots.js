// Ember Isle — shots.js
// One clear job: the four screenshot scenes. Each one sets the game up in a
// fixed, hand-chosen state — same seed, same positions, same time of day —
// then freezes time so the frame a screenshot takes is the frame every run
// takes. The scenes are the ones the bounty asks to see: a character on a
// world with day and night, health and hunger readouts, a small inventory,
// something gathered, something built, and a threat on screen.
import { CONFIG } from './config.js';
import { makePlayer, makeWolf } from './entities.js';

function placeNearTree(game, treeIndex) {
  const t = game.world.trees[treeIndex % game.world.trees.length];
  game.player.x = t.x + 52;
  game.player.y = t.y + 30;
  game.player.face = Math.atan2(t.y - game.player.y, t.x - game.player.x);
  return t;
}

export function applyShot(game, name, seed) {
  const world = game.world;
  const p = game.player;
  game.frozen = true;
  if (name === 'day') {
    // Cover: bright morning, the survivor chopping a pine, berries in hand.
    world.time = 18;
    p.wood = 6; p.stone = 4; p.berries = 5; p.meat = 0;
    p.hp = 96; p.hunger = 88;
    const t = placeNearTree(game, 3);
    t.hp = 2;
    t.shake = 0;
    game.prompt = 'E — Chop pine';
    game.toast = 'Wood gathered — build a campfire before dark';
    game.toastT = 99;
  } else if (name === 'dusk') {
    // Golden dusk: campfire lit, shelter standing, stores stocked.
    world.time = 84;
    p.wood = 11; p.stone = 7; p.berries = 4; p.meat = 1;
    p.hp = 100; p.hunger = 76;
    world.campfires.push({ x: p.x + 70, y: p.y + 44, lit: true, flame: 0 });
    world.shelters.push({ x: p.x - 150, y: p.y - 60 });
    p.face = Math.atan2(44, 70);
    game.toast = 'Campfire lit — wolves fear its light';
    game.toastT = 99;
  } else if (name === 'night') {
    // Night: wolves close in under the moon, the fire the only safe light.
    world.time = 122;
    p.wood = 9; p.stone = 5; p.berries = 2; p.meat = 1;
    p.hp = 61; p.hunger = 42;
    world.campfires.push({ x: p.x + 60, y: p.y + 30, lit: true, flame: 0 });
    world.shelters.push({ x: p.x - 170, y: p.y - 80 });
    game.wolves.push(makeWolf(p.x + 190, p.y - 90));
    game.wolves.push(makeWolf(p.x + 230, p.y + 70));
    game.wolves.push(makeWolf(p.x - 150, p.y + 170));
    game.wolves[0].hp = 24;
    p.face = Math.atan2(-90, 190);
    p.swingT = 0.16;
    game.toast = 'Wolves! Stay near the fire — swing your axe!';
    game.toastT = 99;
  } else if (name === 'shelter') {
    // Morning of day 2: shelter, fire, full stores — a camp that works.
    world.time = CONFIG.dayLength + 26;
    p.wood = 14; p.stone = 9; p.berries = 6; p.meat = 2;
    p.hp = 100; p.hunger = 92;
    world.campfires.push({ x: p.x + 80, y: p.y + 50, lit: true, flame: 0 });
    world.shelters.push({ x: p.x - 140, y: p.y - 70 });
    game.day = 2;
    p.gathered = 23;
    p.built = 2;
    game.toast = 'Day 2 — the camp holds. Gather, build, survive.';
    game.toastT = 99;
  }
  game.wolvesSpawnedTonight = 99;
  game.updateDerived();
}
