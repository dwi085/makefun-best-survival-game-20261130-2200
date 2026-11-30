// Ember Isle — world.js
// One clear job: build the island and everything standing on it. The island
// is a wobbled disc: deep water outside, a sand ring, grass inside. Trees,
// rocks and berry bushes are scattered on the grass by the seeded RNG, far
// enough apart that the player can always walk between them. Campfires and
// shelters the player builds live here too, so the renderer and the rules
// both read one list.
import { CONFIG } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

export function makeWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    tufts: [],
    campfires: [],
    shelters: [],
    stumps: [],
    time: 0,
    weather: 'clear',
    weatherT: range(rng, 35, 70),
    rainDrops: [],
  };
  const cx = CONFIG.islandCX;
  const cy = CONFIG.islandCY;
  const placed = [];
  const farEnough = (x, y, min) => placed.every((p) => {
    const dx = p.x - x;
    const dy = p.y - y;
    return dx * dx + dy * dy > min * min;
  });
  const onGrass = (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    return Math.hypot(dx, dy) < CONFIG.sandR - 70;
  };
  const scatter = (x, y) => {
    let tries = 0;
    while (tries < 60) {
      tries++;
      x = cx + range(rng, -CONFIG.sandR + 90, CONFIG.sandR - 90);
      y = cy + range(rng, -CONFIG.sandR + 90, CONFIG.sandR - 90);
      if (onGrass(x, y) && farEnough(x, y, 74)) return { x, y };
    }
    return null;
  };
  for (let i = 0; i < CONFIG.treeCount; i++) {
    const p = scatter();
    if (!p) continue;
    placed.push(p);
    world.trees.push({ ...p, kind: 'pine', hp: CONFIG.gatherHitsTree, maxHp: CONFIG.gatherHitsTree, shake: 0, sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < CONFIG.rockCount; i++) {
    const p = scatter();
    if (!p) continue;
    placed.push(p);
    world.rocks.push({ ...p, hp: CONFIG.gatherHitsRock, maxHp: CONFIG.gatherHitsRock, shake: 0, r: range(rng, 16, 26) });
  }
  for (let i = 0; i < CONFIG.bushCount; i++) {
    const p = scatter();
    if (!p) continue;
    placed.push(p);
    world.bushes.push({ ...p, berries: CONFIG.berriesPerBush, shake: 0, sway: rng() * Math.PI * 2 });
  }
  for (let i = 0; i < CONFIG.flowerCount; i++) {
    const x = cx + range(rng, -CONFIG.sandR + 60, CONFIG.sandR - 60);
    const y = cy + range(rng, -CONFIG.sandR + 60, CONFIG.sandR - 60);
    if (onGrass(x, y)) world.flowers.push({ x, y, color: ['#e86a92', '#f2c14e', '#c084fc', '#f8f7ff'][rangeInt(rng, 0, 3)] });
  }
  for (let i = 0; i < CONFIG.tuftCount; i++) {
    const x = cx + range(rng, -CONFIG.sandR + 40, CONFIG.sandR - 40);
    const y = cy + range(rng, -CONFIG.sandR + 40, CONFIG.sandR - 40);
    if (onGrass(x, y)) world.tufts.push({ x, y, a: rng() * Math.PI * 2 });
  }
  return world;
}

// Distance from the island centre, with a slow wobble so the shore is not a
// perfect circle. The renderer uses the same edge for sand and water.
export function shoreEdge(angle) {
  return CONFIG.islandR + Math.sin(angle * 3.1 + 1.7) * 46 + Math.sin(angle * 7.3) * 22;
}

export function groundAt(world, x, y) {
  const dx = x - CONFIG.islandCX;
  const dy = y - CONFIG.islandCY;
  const d = Math.hypot(dx, dy);
  const edge = shoreEdge(Math.atan2(dy, dx));
  if (d > edge) return 'water';
  if (d > CONFIG.sandR) return 'sand';
  return 'grass';
}

export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind) => {
    for (const o of list) {
      const d = Math.hypot(o.x - x, o.y - y);
      if (d < bestD) { bestD = d; best = { kind, obj: o, d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes.filter((b) => b.berries > 0), 'bush');
  return best;
}

export function nearestCampfire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const f of world.campfires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best;
}

export function nearestShelter(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.shelters) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

// Dawn regrowth: a few new trees and bushes sprout each morning so the
// island never runs dry.
export function regrow(world, rng) {
  const sprout = (list, count, make) => {
    for (let i = 0; i < count; i++) {
      const x = CONFIG.islandCX + range(rng, -CONFIG.sandR + 90, CONFIG.sandR - 90);
      const y = CONFIG.islandCY + range(rng, -CONFIG.sandR + 90, CONFIG.sandR - 90);
      if (groundAt(world, x, y) === 'grass') list.push(make(x, y));
    }
  };
  sprout(world.trees, 4, (x, y) => ({ x, y, kind: 'pine', hp: 3, maxHp: 3, shake: 0, sway: rng() * Math.PI * 2 }));
  sprout(world.bushes, 3, (x, y) => ({ x, y, berries: 3, shake: 0, sway: rng() * Math.PI * 2 }));
}
