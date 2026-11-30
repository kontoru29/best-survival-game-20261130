// Emberfall Vale — gathering: chop emberpines for wood, crack granite for
// stone, pick emberberry bushes for food. One node, one job, one progress bar.
import { GATHER, PLAYER } from './config.js';
import { dist } from './player.js';

export function nearestNode(state, maxDist) {
  const player = state.player;
  let best = null;
  let bestDist = maxDist;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const d = dist(player, node);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/**
 * Hold gather near a node: the progress bar fills, then the node yields and
 * shakes. Returns 'wood' | 'stone' | 'berries' when a hit lands, else null.
 */
export function stepGather(state, dt, gathering) {
  const player = state.player;
  const node = nearestNode(state, PLAYER.gatherRange + 30);
  player.gatherTarget = node;
  if (!gathering || !node) {
    player.gatherProgress = 0;
    return null;
  }
  player.gatherProgress += dt / GATHER.secondsPerHit;
  player.swing = Math.max(player.swing, 0.18);
  node.shake = 0.25;
  if (player.gatherProgress < 1) return null;
  player.gatherProgress = 0;
  node.amount -= 1;
  node.shake = 0.4;
  if (node.amount <= 0) {
    // Spent: the node is gone for a while, then grows back elsewhere — it
    // used to reappear at once, so a vale could never be picked clean.
    node.respawn = GATHER.respawnSeconds;
  }
  state.stats.gathered += 1;
  if (node.kind === 'tree') {
    state.inv.wood += GATHER.woodPerHit;
    return 'wood';
  }
  if (node.kind === 'rock') {
    state.inv.stone += GATHER.stonePerHit;
    return 'stone';
  }
  state.inv.berries += GATHER.berriesPerHit;
  return 'berries';
}

/** Spent nodes grow back elsewhere after a while, so the vale never empties. */
export function stepRespawns(state, dt) {
  for (const node of state.nodes) {
    if (node.amount > 0) continue;
    node.respawn -= dt;
    if (node.respawn > 0) continue;
    const spot = state.rngSpot(node.kind);
    node.x = spot.x;
    node.y = spot.y;
    node.amount = node.kind === 'bush' ? GATHER.bushHits : node.kind === 'tree' ? GATHER.treeHits : GATHER.rockHits;
    node.respawn = 0;
    node.shake = 0;
  }
}
