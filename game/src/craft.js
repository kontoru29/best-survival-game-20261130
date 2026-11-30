// Emberfall Vale — crafting: gathered wood and stone become the things that
// answer the night. Every recipe is a trade-off: wood spent on a torch is
// wood not spent on a campfire or a shelter.
import { COSTS, FIRE } from './config.js';
import { addMessage, dist } from './player.js';

export const RECIPES = [
  { key: 'campfire', name: 'Campfire', cost: COSTS.campfire, blurb: '5 wood + 3 stone — light that holds wolves back' },
  { key: 'torch', name: 'Torch', cost: COSTS.torch, blurb: '2 wood — a small light that travels with you' },
  { key: 'cook', name: 'Roast berries', cost: COSTS.cook, blurb: '1 berry at a campfire — +35 hunger, +6 health' },
  { key: 'shelter', name: 'Shelter', cost: COSTS.shelter, blurb: '8 wood + 4 stone — rest inside to heal' },
];

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([item, n]) => (inv[item] ?? 0) >= n);
}

function pay(inv, cost) {
  for (const [item, n] of Object.entries(cost)) inv[item] -= n;
}

/** A floating "+1 ..." label over the forager, same shape as world's addFloat. */
function floatBuilt(state, text) {
  state.floats.push({ x: state.player.x, y: state.player.y - 56, text, ttl: 1.4 });
}

function campfireNear(state, maxDist) {
  for (const fire of state.campfires) {
    if (dist(state.player, fire) < maxDist) return fire;
  }
  return null;
}

/** Craft `kind`; returns true when something was actually made. */
export function craft(state, kind) {
  const player = state.player;
  if (kind === 'campfire') {
    if (state.campfires.length >= 3) {
      addMessage(state, 'Three campfires is enough for one vale');
      return false;
    }
    if (!canAfford(state.inv, COSTS.campfire)) {
      addMessage(state, 'Campfire needs 5 wood and 3 stone');
      return false;
    }
    pay(state.inv, COSTS.campfire);
    const angle = player.facing >= 0 ? 0 : Math.PI;
    state.campfires.push({
      x: clamp(player.x + Math.cos(angle) * 64, 60, state.width - 60),
      y: clamp(player.y + 30, 60, state.height - 60),
      flame: 0,
    });
    state.stats.built += 1;
    addMessage(state, 'Built a campfire — its light keeps wolves at bay');
    floatBuilt(state, 'Campfire built!');
    return true;
  }
  if (kind === 'torch') {
    if (player.torch) {
      addMessage(state, 'Your torch is already lit');
      return false;
    }
    if (!canAfford(state.inv, COSTS.torch)) {
      addMessage(state, 'A torch needs 2 wood');
      return false;
    }
    pay(state.inv, COSTS.torch);
    player.torch = true;
    state.stats.built += 1;
    addMessage(state, 'Lit a torch — wolves keep their distance');
    floatBuilt(state, 'Torch lit!');
    return true;
  }
  if (kind === 'cook') {
    if (!campfireNear(state, 260)) {
      addMessage(state, 'Roasting needs a campfire nearby');
      return false;
    }
    if (!canAfford(state.inv, COSTS.cook)) {
      addMessage(state, 'Roasting needs 1 emberberry');
      return false;
    }
    pay(state.inv, COSTS.cook);
    state.inv.cooked += 1;
    state.stats.cooked += 1;
    addMessage(state, 'Roasted an emberberry — it smells like safety');
    floatBuilt(state, '+1 Roasted berry');
    return true;
  }
  if (kind === 'shelter') {
    if (!canAfford(state.inv, COSTS.shelter)) {
      addMessage(state, 'A shelter needs 8 wood and 4 stone');
      return false;
    }
    pay(state.inv, COSTS.shelter);
    state.shelters.push({
      x: clamp(player.x + (player.facing >= 0 ? 90 : -90), 90, state.width - 90),
      y: clamp(player.y - 10, 90, state.height - 90),
    });
    state.stats.built += 1;
    addMessage(state, 'Built a shelter — rest near it to heal');
    floatBuilt(state, 'Shelter built!');
    return true;
  }
  return false;
}

/** The strongest light keeping wolves away from the player right now. */
export function fireRepelRadius(state) {
  let radius = 0;
  for (const fire of state.campfires) {
    if (dist(state.player, fire) < FIRE.campfireLightRadius) {
      radius = Math.max(radius, FIRE.campfireRepelRadius);
    }
  }
  if (state.player.torch) radius = Math.max(radius, FIRE.torchRepelRadius);
  return radius;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
