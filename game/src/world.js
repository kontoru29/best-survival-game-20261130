// Emberfall Vale — the world: one seeded vale, its day/night clock, weather,
// resources and the single step that moves the whole game forward.
import { DAY_SECONDS, DAY_START, PHASE, VIEW, WORLD, WORLD_COUNTS, GATHER, FIRE } from './config.js';
import { mulberry32, range, hash2 } from './random.js';
import { createPlayer, movePlayer, tickVitals, eatFood, dist } from './player.js';
import { stepGather, stepRespawns } from './gather.js';
import { craft } from './craft.js';
import { stepWolves, spawnWolvesForNight, swingAt } from './threats.js';

export function createGame(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    width: WORLD.width,
    height: WORLD.height,
    time: DAY_START, // fraction of the day cycle, 0 = dawn
    day: 1,
    light: 1, // 1 full day, ~0.22 deep night
    elapsed: 0,
    screen: 'title', // title | play | over
    over: false,
    player: createPlayer(WORLD.width / 2, WORLD.height / 2 + 120),
    inv: { wood: 0, stone: 0, berries: 0, cooked: 0 },
    nodes: [],
    campfires: [],
    shelters: [],
    wolves: [],
    particles: [],
    floats: [],
    clouds: [],
    messages: [],
    rain: 0,
    rainTarget: 0,
    wolvesSpawnedTonight: false,
    stats: { gathered: 0, built: 0, cooked: 0, wolvesSeen: 0, wolvesDriven: 0, nights: 0 },
    camera: { x: 0, y: 0 },
  };
  state.rngSpot = (kind) => spotFor(rng, kind, state);
  scatterNodes(state, rng);
  scatterClouds(state, rng);
  updateLight(state);
  return state;
}

function spotFor(rng, kind, state) {
  for (let tries = 0; tries < 40; tries += 1) {
    const x = range(rng, 90, state.width - 90);
    const y = range(rng, 90, state.height - 90);
    if (Math.hypot(x - state.width / 2, y - (state.height / 2 + 120)) < 170) continue;
    if (inPond(x, y)) continue;
    return { x, y };
  }
  return { x: range(rng, 120, state.width - 120), y: range(rng, 120, state.height - 120) };
}

/** The still pond in the vale's north-west, where nothing grows. */
export function inPond(x, y) {
  const dx = (x - 520) / 260;
  const dy = (y - 380) / 170;
  return dx * dx + dy * dy < 1;
}

function scatterNodes(state, rng) {
  const kinds = [
    ['tree', WORLD_COUNTS.trees],
    ['rock', WORLD_COUNTS.rocks],
    ['bush', WORLD_COUNTS.bushes],
  ];
  for (const [kind, count] of kinds) {
    for (let i = 0; i < count; i += 1) {
      const spot = spotFor(rng, kind, state);
      state.nodes.push({
        kind,
        x: spot.x,
        y: spot.y,
        amount: kind === 'bush' ? GATHER.bushHits : kind === 'tree' ? GATHER.treeHits : GATHER.rockHits,
        maxAmount: kind === 'bush' ? GATHER.bushHits : kind === 'tree' ? GATHER.treeHits : GATHER.rockHits,
        shake: 0,
        respawn: 0,
        variant: rng(),
      });
    }
  }
  // A few starter nodes close to the forager, so the first minute teaches gathering.
  const near = [
    ['tree', 60, -40],
    ['tree', -90, 30],
    ['rock', 110, 70],
    ['bush', -60, -110],
    ['bush', 40, 130],
  ];
  const px = state.player.x;
  const py = state.player.y;
  for (const [kind, dx, dy] of near) {
    state.nodes.push({
      kind,
      x: px + dx,
      y: py + dy,
      amount: kind === 'bush' ? GATHER.bushHits : 3,
      maxAmount: 3,
      shake: 0,
      respawn: 0,
      variant: rng(),
    });
  }
}

function scatterClouds(state, rng) {
  for (let i = 0; i < 7; i += 1) {
    state.clouds.push({
      x: rng() * state.width,
      y: 60 + rng() * 320,
      speed: 6 + rng() * 10,
      scale: 0.7 + rng() * 0.9,
      shade: 0.5 + rng() * 0.5,
    });
  }
}

/** Daylight from the clock: bright day, amber dusk, deep night, pale dawn. */
export function updateLight(state) {
  const t = state.time;
  let light;
  if (t < PHASE.dawnEnd) light = 0.55 + (t / PHASE.dawnEnd) * 0.45; // dawn brightens
  else if (t < PHASE.dayEnd) light = 1;
  else if (t < PHASE.duskEnd) light = 1 - ((t - PHASE.dayEnd) / (PHASE.duskEnd - PHASE.dayEnd)) * 0.72; // dusk falls
  else if (t < PHASE.nightEnd) light = 0.28; // night
  else light = 0.28 + ((t - PHASE.nightEnd) / (1 - PHASE.nightEnd)) * 0.27; // last dark hour
  state.light = light;
}

export function phaseName(state) {
  const t = state.time;
  if (t < PHASE.dawnEnd) return 'Dawn';
  if (t < PHASE.dayEnd) return 'Day';
  if (t < PHASE.duskEnd) return 'Dusk';
  if (t < PHASE.nightEnd) return 'Night';
  return 'Night';
}

/** One fixed step of the whole game. `intent` comes from input or autopilot. */
export function stepGame(state, dt, intent, audio) {
  if (state.screen !== 'play' || state.over) return;
  state.elapsed += dt;

  // The clock: a new day begins at dawn; wolves arrive with the first night.
  const before = state.time;
  state.time += dt / DAY_SECONDS;
  if (state.time >= 1) {
    state.time -= 1;
    state.day += 1;
    state.wolvesSpawnedTonight = false;
    if (audio) audio.dawn();
    addFloat(state, state.player.x, state.player.y - 50, `Day ${state.day} — you survived the night`);
  }
  if (before < PHASE.duskEnd && state.time >= PHASE.duskEnd) {
    state.stats.nights += 1;
    if (!state.wolvesSpawnedTonight) {
      state.wolvesSpawnedTonight = true;
      spawnWolvesForNight(state);
      if (audio) audio.howl();
      addMessage(state, 'Night falls — wolves are moving in the dark');
      if (state.campfires.length === 0 && !state.player.torch) {
        addMessage(state, 'No firelight — wolves will reach you. Run or swing!');
      }
    }
  }
  updateLight(state);

  // Weather drifts: rain comes and goes, heavier toward dusk.
  if (state.rng() < dt * 0.02) {
    state.rainTarget = state.rng() < 0.4 ? 0.5 + state.rng() * 0.5 : 0;
  }
  state.rain += (state.rainTarget - state.rain) * dt * 0.4;
  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > state.width + 200) cloud.x = -200;
  }

  movePlayer(state.player, intent.mx, intent.my, dt, state);
  if (intent.craft) {
    const made = craft(state, intent.craft);
    if (audio) audio[made ? 'craft' : 'denied']?.();
    if (made && intent.craft === 'cook' && audio) audio.cook();
  }
  if (intent.eat) {
    const ate = eatFood(state);
    if (audio && ate) audio.eat();
    else if (audio && !ate) audio.denied();
  }
  if (intent.click) {
    const wx = intent.click.x + state.camera.x;
    const wy = intent.click.y + state.camera.y;
    const wolfNear = state.wolves.some((w) => Math.hypot(w.x - wx, w.y - wy) < 90);
    const player = state.player;
    if (wolfNear || dist(player, { x: wx, y: wy }) < 140) {
      const result = swingAt(state, wx, wy);
      if (audio) {
        if (result === 'hit' || result === 'kill') audio.wolfHit();
        else audio.swing();
      }
    }
  }
  const yieldKind = stepGather(state, dt, intent.gather);
  if (yieldKind) {
    if (audio) {
      if (yieldKind === 'wood') audio.chop();
      else audio.pickup();
    }
    burst(state, state.player.x, state.player.y - 24, yieldKind);
  }
  stepRespawns(state, dt);
  stepWolves(state, dt, audio ? { hurt: () => audio.hurt() } : null);
  tickVitals(state, dt);
  stepParticles(state, dt);

  // Campfire flames flicker; messages fade.
  for (const fire of state.campfires) fire.flame += dt * 6;
  for (const node of state.nodes) if (node.shake > 0) node.shake -= dt;
  for (const message of state.messages) message.ttl -= dt;
  state.messages = state.messages.filter((m) => m.ttl > 0);

  // Camera follows the forager, showing the danger before it arrives.
  const targetX = clamp(state.player.x - VIEW.width / 2, 0, state.width - VIEW.width);
  const targetY = clamp(state.player.y - VIEW.height / 2, 0, state.height - VIEW.height);
  state.camera.x += (targetX - state.camera.x) * Math.min(1, dt * 5);
  state.camera.y += (targetY - state.camera.y) * Math.min(1, dt * 5);

  if (state.over) state.screen = 'over';
}

function stepParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.ttl -= dt;
  }
  state.particles = state.particles.filter((p) => p.ttl > 0);
  for (const f of state.floats) {
    f.y -= 22 * dt;
    f.ttl -= dt;
  }
  state.floats = state.floats.filter((f) => f.ttl > 0);
}

function burst(state, x, y, kind) {
  const colors = { wood: ['#8a5a2b', '#a9743a'], stone: ['#9aa0a8', '#6f757d'], berries: ['#e2483d', '#ff7a5c'] };
  const palette = colors[kind] ?? ['#ffffff'];
  for (let i = 0; i < 10; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 30 + state.rng() * 60;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      ttl: 0.5 + state.rng() * 0.3,
      color: palette[i % palette.length],
      size: 2 + state.rng() * 3,
    });
  }
  const labels = { wood: '+2 wood', stone: '+2 stone', berries: '+3 berries' };
  addFloat(state, x, y - 18, labels[kind] ?? '');
}

export function addFloat(state, x, y, text) {
  state.floats.push({ x, y, text, ttl: 1.4 });
}

function addMessage(state, text) {
  state.messages.unshift({ text, ttl: 5 });
  if (state.messages.length > 4) state.messages.pop();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Grass tuft / flower scatter, stable per tile from the seed. */
export function tileDecor(x, y, seed) {
  const h = hash2(x, y, seed);
  return h;
}
