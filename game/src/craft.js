// Ember Isle — craft.js
// One clear job: the recipes. What each craft costs, whether the player can
// afford it, and what building or eating actually does to the player and the
// world. The HUD reads the same table to draw the recipe bar.
import { CONFIG, RECIPES } from './config.js';
import { groundAt } from './world.js';

export function canAfford(player, cost) {
  return Object.entries(cost).every(([k, v]) => (player[k] ?? 0) >= v);
}

export function payCost(player, cost) {
  for (const [k, v] of Object.entries(cost)) player[k] -= v;
}

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
}

// Place a structure a short step in front of the player, on dry ground.
export function buildSpot(player, world) {
  const x = player.x + Math.cos(player.face) * 64;
  const y = player.y + Math.sin(player.face) * 64;
  return groundAt(world, x, y) === 'water' ? { x: player.x, y: player.y + 52 } : { x, y };
}

export function craft(player, world, key) {
  const recipe = RECIPES.find((r) => r.key === key);
  if (!recipe) return { ok: false, msg: '' };
  if (recipe.needsFire) {
    const nearFire = world.campfires.some((f) => Math.hypot(f.x - player.x, f.y - player.y) < 150);
    if (!nearFire) return { ok: false, msg: 'Need a campfire nearby to cook' };
  }
  if (!canAfford(player, recipe.cost)) {
    return { ok: false, msg: `Need ${costText(recipe.cost)}` };
  }
  payCost(player, recipe.cost);
  if (recipe.name === 'Campfire') {
    const spot = buildSpot(player, world);
    world.campfires.push({ x: spot.x, y: spot.y, lit: true, flame: 0 });
    player.built++;
    return { ok: true, msg: 'Campfire built — wolves fear its light', kind: 'campfire' };
  }
  if (recipe.name === 'Shelter') {
    const spot = buildSpot(player, world);
    world.shelters.push({ x: spot.x, y: spot.y });
    player.built++;
    return { ok: true, msg: 'Shelter built — rest here at night', kind: 'shelter' };
  }
  if (recipe.name === 'Eat berries') {
    player.hunger = Math.min(CONFIG.hungerMax, player.hunger + CONFIG.berryFood);
    return { ok: true, msg: `Ate berries (+${CONFIG.berryFood} hunger)`, kind: 'eat' };
  }
  if (recipe.name === 'Cook meat') {
    player.hunger = Math.min(CONFIG.hungerMax, player.hunger + CONFIG.cookedFood);
    return { ok: true, msg: `Cooked meat over the fire (+${CONFIG.cookedFood} hunger)`, kind: 'eat' };
  }
  return { ok: false, msg: '' };
}
