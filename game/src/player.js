// Emberfall Vale — the player: a lone forager. Movement, hunger, health,
// eating and the swing of the hand axe live here.
import { PLAYER, FOOD } from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    hp: PLAYER.maxHp,
    hunger: PLAYER.maxHunger,
    facing: 1, // 1 right, -1 left
    moving: false,
    walkPhase: 0,
    swing: 0, // >0 while the axe swing animation plays
    swingCooldown: 0,
    hurt: 0, // >0 while the red hurt flash plays
    lowHunger: false, // true while hunger is under 25: the HUD warns
    lowHungerWarned: false, // one toast per dip below 25, reset on eating
    torch: false,
    gatherTarget: null,
    gatherProgress: 0,
  };
}

export function movePlayer(player, mx, my, dt, world) {
  const length = Math.hypot(mx, my);
  if (length < 0.01) {
    player.moving = false;
    return;
  }
  const nx = mx / length;
  const ny = my / length;
  const speed = PLAYER.speed * dt;
  const nextX = clamp(player.x + nx * speed, 40, world.width - 40);
  const nextY = clamp(player.y + ny * speed, 40, world.height - 40);
  // Resource nodes are solid: slide around them instead of walking through.
  if (!hitsNode(nextX, player.y, world)) player.x = nextX;
  if (!hitsNode(player.x, nextY, world)) player.y = nextY;
  player.facing = nx < -0.1 ? -1 : nx > 0.1 ? 1 : player.facing;
  player.moving = true;
  player.walkPhase += dt * 10;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function hitsNode(x, y, world) {
  for (const node of world.nodes) {
    if (node.amount <= 0) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    const r = node.kind === 'tree' ? 26 : node.kind === 'rock' ? 30 : 22;
    if (dx * dx + dy * dy < (r + PLAYER.radius - 6) * (r + PLAYER.radius - 6)) return true;
  }
  return false;
}

/** Hunger drains, starvation bites, shelter and campfire slowly mend. */
export function tickVitals(state, dt) {
  const player = state.player;
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrainPerSecond * dt);
  // Low-hunger warning: flag the HUD and warn once per dip below 25, so a
  // starving forager is never caught by surprise.
  player.lowHunger = player.hunger < 25;
  if (player.lowHunger && !player.lowHungerWarned) {
    player.lowHungerWarned = true;
    addMessage(state, 'You are starving — eat berries (Q) before your health drains');
  }
  if (player.hunger <= 0) {
    player.hp -= PLAYER.starveDamagePerSecond * dt;
  }
  let heal = 0;
  for (const shelter of state.shelters) {
    if (dist(player, shelter) < 190) heal += 2;
  }
  for (const fire of state.campfires) {
    if (dist(player, fire) < 150) heal += 0.6;
  }
  if (heal > 0) player.hp = Math.min(PLAYER.maxHp, player.hp + heal * dt);
  if (player.hp <= 0) {
    player.hp = 0;
    state.over = true;
  }
  if (player.swing > 0) player.swing -= dt;
  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.hurt > 0) player.hurt -= dt;
}

/** Eat the best food on hand: cooked emberberries first, raw ones after. */
export function eatFood(state) {
  const player = state.player;
  if (state.inv.cooked > 0) {
    state.inv.cooked -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.cookedHunger);
    player.hp = Math.min(PLAYER.maxHp, player.hp + FOOD.cookedHeal);
    if (player.hunger >= 25) player.lowHungerWarned = false;
    addMessage(state, 'Ate a roasted emberberry (+35 hunger, +6 health)');
    return 'cooked';
  }
  if (state.inv.berries > 0) {
    state.inv.berries -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.rawHunger);
    if (player.hunger >= 25) player.lowHungerWarned = false;
    addMessage(state, 'Ate a raw emberberry (+10 hunger)');
    return 'raw';
  }
  addMessage(state, 'Nothing to eat — gather emberberries first');
  return null;
}

export function hurtPlayer(state, damage, fromX, fromY) {
  const player = state.player;
  if (state.over) return;
  player.hp -= damage;
  player.hurt = 0.35;
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const length = Math.hypot(dx, dy) || 1;
  player.x = clamp(player.x + (dx / length) * 26, 40, state.width - 40);
  player.y = clamp(player.y + (dy / length) * 26, 40, state.height - 40);
  if (player.hp <= 0) {
    player.hp = 0;
    state.over = true;
  }
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function addMessage(state, text) {
  state.messages.unshift({ text, ttl: 5 });
  if (state.messages.length > 4) state.messages.pop();
}
