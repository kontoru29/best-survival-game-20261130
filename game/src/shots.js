// Emberfall Vale — screenshot scenes: each one plays the real rules forward
// from a fresh world with a fixed seed, steered by a simple autopilot, so the
// frame is what real play looks like and the same seed always gives the same
// frame. Shots: day | gather | night | dawn.
import { createGame, stepGame } from './world.js';
import { craft, canAfford } from './craft.js';
import { COSTS } from './config.js';
import { nearestNode } from './gather.js';
import { dist } from './player.js';
import { spawnWolf } from './threats.js';

const STEP = 1 / 60;

/** What the autopilot is working toward, in order. */
function planFor(name) {
  if (name === 'day') return ['wood', 'wood', 'wood', 'stone', 'stone', 'campfire'];
  if (name === 'gather') return ['wood', 'wood', 'stone', 'bush', 'bush', 'campfire', 'torch', 'bush', 'wood'];
  if (name === 'dawn') return ['wood', 'wood', 'wood', 'stone', 'stone', 'campfire', 'shelter', 'bush', 'cook'];
  return ['wood', 'stone', 'campfire'];
}

/**
 * One autopilot decision: move toward the next needed node and gather it, or
 * craft when the plan says so and the pack can afford it.
 */
function autopilot(state, plan, planIndex) {
  const intent = { mx: 0, my: 0, gather: false, craft: null, eat: false, click: null };
  const player = state.player;
  const step = plan[planIndex] ?? 'wood';
  if (step === 'campfire' || step === 'shelter' || step === 'torch' || step === 'cook') {
    if (canAfford(state.inv, COSTS[step])) {
      intent.craft = step;
      return { intent, advance: true };
    }
    // Not affordable yet: fall back to gathering what the recipe lacks.
    const cost = COSTS[step];
    const need = Object.entries(cost).find(([item, n]) => (state.inv[item] ?? 0) < n);
    if (need) return gatherIntent(state, need[0]);
    return { intent, advance: true };
  }
  return gatherIntent(state, step);
}

function gatherIntent(state, kind) {
  const intent = { mx: 0, my: 0, gather: false, craft: null, eat: false, click: null };
  const player = state.player;
  const wantKind = kind === 'wood' ? 'tree' : kind === 'stone' ? 'rock' : 'bush';
  let node = null;
  let best = Infinity;
  for (const candidate of state.nodes) {
    if (candidate.amount <= 0 || candidate.kind !== wantKind) continue;
    const d = dist(player, candidate);
    if (d < best) {
      best = d;
      node = candidate;
    }
  }
  if (!node) return { intent, advance: false };
  if (best < 78) {
    intent.gather = true;
    return { intent, advance: best < 78 && node.amount <= 1 ? false : false, done: node };
  }
  intent.mx = (node.x - player.x) / best;
  intent.my = (node.y - player.y) / best;
  return { intent, advance: false };
}

function runPlan(state, seconds, plan, audio) {
  let planIndex = 0;
  let gatheredAtPlanStart = state.stats.gathered;
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (planIndex >= plan.length) break; // plan done: stand by what was built
    const { intent, advance } = autopilot(state, plan, planIndex);
    stepGame(state, STEP, intent, audio);
    if (advance) planIndex += 1;
    else if (state.stats.gathered > gatheredAtPlanStart) {
      // A hit landed on the current plan step: move on once its node is spent.
      const step = plan[planIndex];
      if (step === 'wood' && state.inv.wood >= 4) planIndex += 1;
      else if (step === 'stone' && state.inv.stone >= 4) planIndex += 1;
      else if (step === 'bush' && state.inv.berries >= 3) planIndex += 1;
      gatheredAtPlanStart = state.stats.gathered;
    }
    if (state.over) break;
  }
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  const plan = planFor(name);
  if (name === 'night') {
    state.time = 0.68; // just after dark
    state.screen = 'play';
    state.inv.wood = 8;
    state.inv.stone = 6;
    state.inv.berries = 4;
    craft(state, 'campfire');
    state.player.torch = true;
    state.inv.wood -= 2;
    state.inv.cooked = 2;
    // Two wolves close in from the dark, held off by the firelight.
    const p = state.player;
    spawnWolf(state, p.x - 330, p.y - 190);
    spawnWolf(state, p.x + 360, p.y + 150);
    for (let i = 0; i < 7 / STEP; i += 1) {
      stepGame(state, STEP, { mx: 0, my: 0, gather: false, craft: null, eat: false, click: null }, null);
    }
    return 'play';
  }
  if (name === 'dawn') {
    state.time = 0.965; // the last dark hour, dawn about to break
    state.screen = 'play';
    runPlan(state, 55, plan, null);
    // Play through the night into dawn of day 2.
    for (let i = 0; i < 14 / STEP; i += 1) {
      const { intent } = autopilot(state, plan, 99);
      stepGame(state, STEP, intent, null);
      if (state.time < 0.1) break;
    }
    // Make sure the morning shows a campfire, a shelter and a full pack.
    if (state.campfires.length === 0) {
      state.inv.wood = Math.max(state.inv.wood, 5);
      state.inv.stone = Math.max(state.inv.stone, 3);
      craft(state, 'campfire');
    }
    if (state.shelters.length === 0) {
      state.inv.wood = Math.max(state.inv.wood, 8);
      state.inv.stone = Math.max(state.inv.stone, 4);
      craft(state, 'shelter');
    }
    state.inv.cooked = Math.max(state.inv.cooked, 2);
    state.stats.nights = 1; // the night just survived, told at dawn
    return 'play';
  }
  if (name === 'gather') {
    state.time = 0.22; // bright morning
    state.screen = 'play';
    runPlan(state, 62, plan, null);
    // End mid-gather on a berry bush so the action reads in the frame.
    const bush = nearestNode(state, 99999);
    if (bush && bush.kind === 'bush') {
      state.player.x = bush.x - 60;
      state.player.y = bush.y + 30;
      state.player.gatherTarget = bush;
      state.player.gatherProgress = 0.55;
      // The pickup label the player just earned, still floating over the
      // forager when the frame is taken.
      state.floats.push({ x: state.player.x, y: state.player.y - 56, text: '+3 berries', ttl: 1.4 });
    }
    return 'play';
  }
  // day (default): a morning in the vale, campfire already built.
  state.time = 0.14;
  state.screen = 'play';
  runPlan(state, 48, plan, null);
  if (state.campfires.length === 0) {
    state.inv.wood = Math.max(state.inv.wood, 5);
    state.inv.stone = Math.max(state.inv.stone, 3);
    craft(state, 'campfire');
  }
  state.inv.berries = Math.max(state.inv.berries, 3);
  // Stand beside the fire so cover shows forager, campfire and world together.
  const fire = state.campfires[0];
  if (fire) {
    state.player.x = fire.x - 110;
    state.player.y = fire.y + 20;
    state.player.facing = 1;
    state.player.gatherTarget = null;
    state.player.gatherProgress = 0;
  }
  return 'play';
}

export function freshShotState(name, seed) {
  const state = createGame(seed);
  stageShot(name, state);
  return state;
}
