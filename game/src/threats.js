// Emberfall Vale — threats: grey wolves that slip out of the dark at night,
// circle the firelight, and rush anyone caught without it. Dawn sends them home.
import { WOLF, FIRE } from './config.js';
import { dist, hurtPlayer } from './player.js';
import { fireRepelRadius } from './craft.js';

export function spawnWolf(state, x, y) {
  state.wolves.push({
    x,
    y,
    hp: WOLF.hp,
    cooldown: 0,
    windup: 0, // >0 while the wolf crouches and growls before a lunge
    phase: state.rng() * Math.PI * 2,
    circling: false,
  });
  state.stats.wolvesSeen += 1;
}

export function spawnWolvesForNight(state) {
  let count = 2 + Math.min(3, state.day - 1);
  // First-night grace: a new forager with no firelight yet faces one wolf,
  // not a pack — night 1 should teach fear, not end the run.
  const hasLight = state.campfires.length > 0 || state.player.torch;
  if (state.day === 1 && !hasLight) count = Math.max(1, count - 1);
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const radius = 520 + state.rng() * 260;
    spawnWolf(
      state,
      clamp(state.player.x + Math.cos(angle) * radius, 60, state.width - 60),
      clamp(state.player.y + Math.sin(angle) * radius, 60, state.height - 60),
    );
  }
}

/** Wolves chase, circle the firelight, or bite. Returns 'howl' on a new pack. */
export function stepWolves(state, dt, audio) {
  const player = state.player;
  const repel = fireRepelRadius(state);
  for (const wolf of state.wolves) {
    if (wolf.cooldown > 0) wolf.cooldown -= dt;
    wolf.phase += dt * 1.4;
    const d = dist(wolf, player);
    const toPlayerX = (player.x - wolf.x) / (d || 1);
    const toPlayerY = (player.y - wolf.y) / (d || 1);
    if (repel > 0 && d < repel + 60) {
      // Held off by the light: circle just outside it, snarling.
      wolf.circling = true;
      const hold = repel + 26 + Math.sin(wolf.phase) * 14;
      const tx = player.x - toPlayerX * hold;
      const ty = player.y - toPlayerY * hold;
      const dx = tx - wolf.x;
      const dy = ty - wolf.y;
      const len = Math.hypot(dx, dy) || 1;
      const step = Math.min(WOLF.speed * 0.7 * dt, len);
      wolf.x += (dx / len) * step;
      wolf.y += (dy / len) * step;
      continue;
    }
    wolf.circling = false;
    if (d > WOLF.attackRange) {
      // Broke off the chase: a half-finished lunge is cancelled.
      wolf.windup = 0;
      const step = Math.min(WOLF.speed * dt, d - WOLF.attackRange);
      wolf.x += toPlayerX * step;
      wolf.y += toPlayerY * step;
    } else if (wolf.cooldown <= 0 && wolf.windup <= 0) {
      // Telegraph first: crouch and growl for a beat so the bite is never
      // a surprise — the player gets one chance to run or swing.
      wolf.windup = WOLF.windupSeconds;
    } else if (wolf.windup > 0) {
      wolf.windup -= dt;
      if (wolf.windup <= 0) {
        wolf.windup = 0;
        wolf.cooldown = WOLF.attackCooldown;
        hurtPlayer(state, WOLF.attackDamage, wolf.x, wolf.y);
        if (audio) audio.hurt();
      }
    }
  }
  // At dawn the pack melts back into the trees.
  if (state.light > 0.75) {
    state.wolves.length = 0;
  }
}

/** The player's axe swing: hits the nearest wolf in reach. */
export function swingAt(state, worldX, worldY) {
  const player = state.player;
  if (player.swingCooldown > 0 || state.over) return null;
  player.swingCooldown = 0.45;
  player.swing = 0.3;
  let best = null;
  let bestDist = PLAYER_ATTACK_RANGE;
  for (const wolf of state.wolves) {
    const d = Math.hypot(wolf.x - worldX, wolf.y - worldY);
    const pd = dist(player, wolf);
    if (pd < bestDist) {
      bestDist = pd;
      best = wolf;
    }
    void d;
  }
  if (!best) return 'miss';
  best.hp -= 34;
  const dx = best.x - player.x;
  const dy = best.y - player.y;
  const len = Math.hypot(dx, dy) || 1;
  best.x += (dx / len) * 46;
  best.y += (dy / len) * 46;
  if (best.hp <= 0) {
    state.wolves.splice(state.wolves.indexOf(best), 1);
    state.stats.wolvesDriven += 1;
    return 'kill';
  }
  return 'hit';
}

const PLAYER_ATTACK_RANGE = 130;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
