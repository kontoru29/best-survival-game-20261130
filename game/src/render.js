// Emberfall Vale — rendering: the whole vale drawn on one canvas, HUD included,
// in the same hand-drawn palette as the world. Every screenshot is a frame of this.
import { VIEW, WORLD, PHASE, FIRE } from './config.js';
import { hash2 } from './random.js';
import { inPond, phaseName } from './world.js';
import { dist } from './player.js';

const GRASS = ['#6fae4e', '#67a348', '#79b957', '#5f9c44'];
const GRASS_DARK = ['#4d7a35', '#487231', '#55803c'];

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const cam = state.camera;
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawGround(ctx, state);
  drawPond(ctx, state);
  drawNodes(ctx, state);
  drawStructures(ctx, state);
  drawWolves(ctx, state);
  drawPlayer(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  drawLighting(ctx, state);
  drawWeather(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
}

function drawGround(ctx, state) {
  const tile = WORLD.tile;
  const x0 = Math.max(0, Math.floor(state.camera.x / tile));
  const y0 = Math.max(0, Math.floor(state.camera.y / tile));
  const x1 = Math.min(WORLD.width / tile, Math.ceil((state.camera.x + VIEW.width) / tile));
  const y1 = Math.min(WORLD.height / tile, Math.ceil((state.camera.y + VIEW.height) / tile));
  for (let ty = y0; ty < y1; ty += 1) {
    for (let tx = x0; tx < x1; tx += 1) {
      const h = hash2(tx, ty, state.seed);
      ctx.fillStyle = GRASS[Math.floor(h * GRASS.length)];
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
      // Grass tufts and tiny flowers, stable per tile.
      const tufts = 2 + Math.floor(hash2(tx, ty, state.seed + 7) * 3);
      for (let i = 0; i < tufts; i += 1) {
        const gx = tx * tile + hash2(tx * 3 + i, ty, state.seed + 11) * tile;
        const gy = ty * tile + hash2(tx, ty * 5 + i, state.seed + 13) * tile;
        if (inPond(gx, gy)) continue;
        const flower = hash2(tx + i, ty + i, state.seed + 17) > 0.86;
        ctx.strokeStyle = flower ? '#f2d54b' : 'rgba(30,70,20,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + 2, gy - 7);
        ctx.moveTo(gx + 4, gy);
        ctx.lineTo(gx + 6, gy - 6);
        ctx.stroke();
        if (flower) {
          ctx.fillStyle = '#f2d54b';
          ctx.beginPath();
          ctx.arc(gx + 3, gy - 9, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  // A worn dirt path through the middle of the vale.
  ctx.strokeStyle = 'rgba(176, 138, 84, 0.5)';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(120, 900);
  ctx.bezierCurveTo(700, 820, 1400, 1020, 2440, 880);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1280, 200);
  ctx.bezierCurveTo(1300, 600, 1240, 1200, 1320, 1680);
  ctx.stroke();
}

function drawPond(ctx, state) {
  ctx.fillStyle = '#4d8fb5';
  ctx.beginPath();
  ctx.ellipse(520, 380, 260, 170, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fb0d4';
  ctx.beginPath();
  ctx.ellipse(520, 380, 220, 135, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const wob = Math.sin(state.elapsed * 1.2 + i * 2.1) * 8;
    ctx.beginPath();
    ctx.ellipse(470 + i * 50, 360 + i * 22, 46 + wob, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.ellipse(520, 380, 268, 178, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4d8fb5';
  ctx.beginPath();
  ctx.ellipse(520, 380, 260, 170, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fb0d4';
  ctx.beginPath();
  ctx.ellipse(520, 380, 220, 135, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNodes(ctx, state) {
  const sorted = [...state.nodes].filter((n) => n.amount > 0).sort((a, b) => a.y - b.y);
  for (const node of sorted) {
    const shakeX = node.shake > 0 ? Math.sin(state.elapsed * 40) * node.shake * 8 : 0;
    ctx.save();
    ctx.translate(node.x + shakeX, node.y);
    if (node.kind === 'tree') drawTree(ctx, node);
    else if (node.kind === 'rock') drawRock(ctx, node);
    else drawBush(ctx, node);
    ctx.restore();
    if (state.player.gatherTarget === node && state.player.gatherProgress > 0) {
      drawGatherBar(ctx, node, state.player.gatherProgress);
    }
  }
}

function drawTree(ctx, node) {
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(-7, -6, 14, 34);
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(-30, -28);
  ctx.lineTo(30, -28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a7d33';
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.lineTo(-24, -52);
  ctx.lineTo(24, -52);
  ctx.closePath();
  ctx.fill();
  if (node.variant > 0.7) {
    ctx.fillStyle = '#e2483d';
    for (const [dx, dy] of [[-12, -52], [10, -62], [2, -40]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawNodePips(ctx, node, -24, 34);
}

function drawRock(ctx, node) {
  ctx.fillStyle = '#8b9096';
  ctx.beginPath();
  ctx.moveTo(-28, 22);
  ctx.lineTo(-20, -18);
  ctx.lineTo(4, -30);
  ctx.lineTo(28, -8);
  ctx.lineTo(26, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9adb2';
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(4, -30);
  ctx.lineTo(14, -12);
  ctx.lineTo(-8, -2);
  ctx.closePath();
  ctx.fill();
  drawNodePips(ctx, node, -24, 34);
}

function drawBush(ctx, node) {
  ctx.fillStyle = '#2e5d27';
  ctx.beginPath();
  ctx.arc(-14, 2, 16, 0, Math.PI * 2);
  ctx.arc(12, 0, 18, 0, Math.PI * 2);
  ctx.arc(0, -12, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2483d';
  const berries = [[-16, -4], [8, -14], [16, 6], [-2, 4], [0, -22]];
  for (let i = 0; i < node.amount + 2; i += 1) {
    const [dx, dy] = berries[i % berries.length];
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawNodePips(ctx, node, -24, 34);
}

function drawNodePips(ctx, node, x, y) {
  for (let i = 0; i < node.maxAmount; i += 1) {
    ctx.fillStyle = i < node.amount ? '#ffd94d' : 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(x + i * 12, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGatherBar(ctx, node, progress) {
  const w = 56;
  const x = node.x - w / 2;
  const y = node.y - 108;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x, y, w * progress, 8);
}

function drawStructures(ctx, state) {
  for (const shelter of state.shelters) drawShelter(ctx, shelter);
  for (const fire of state.campfires) drawCampfire(ctx, state, fire);
}

function drawShelter(ctx, shelter) {
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 70, shelter.y + 30);
  ctx.lineTo(shelter.x - 46, shelter.y - 52);
  ctx.lineTo(shelter.x + 46, shelter.y - 52);
  ctx.lineTo(shelter.x + 70, shelter.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 70, shelter.y + 30);
  ctx.lineTo(shelter.x, shelter.y - 66);
  ctx.lineTo(shelter.x + 70, shelter.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2410';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 22, shelter.y + 30);
  ctx.lineTo(shelter.x - 14, shelter.y - 18);
  ctx.lineTo(shelter.x + 14, shelter.y - 18);
  ctx.lineTo(shelter.x + 22, shelter.y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4d3016';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shelter.x - 70, shelter.y + 30);
  ctx.lineTo(shelter.x, shelter.y - 66);
  ctx.lineTo(shelter.x + 70, shelter.y + 30);
  ctx.stroke();
}

function drawCampfire(ctx, state, fire) {
  const flick = Math.sin(fire.flame * 1.7) * 3 + Math.sin(fire.flame * 3.1) * 2;
  // Stone ring.
  ctx.fillStyle = '#6f6a63';
  for (const [dx, dy] of [[-30, 12], [30, 12], [0, -20], [-18, -10], [20, -8], [-26, -2], [26, -2]]) {
    ctx.beginPath();
    ctx.arc(fire.x + dx, fire.y + dy, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crossed logs.
  ctx.fillStyle = '#7a4a22';
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.rotate(0.5);
  ctx.fillRect(-34, -5, 68, 10);
  ctx.rotate(-1);
  ctx.fillRect(-34, -5, 68, 10);
  ctx.restore();
  // Flame, big enough to read at a glance.
  ctx.fillStyle = '#ff7a2a';
  ctx.beginPath();
  ctx.moveTo(fire.x - 20, fire.y - 6);
  ctx.quadraticCurveTo(fire.x - 26, fire.y - 42 - flick, fire.x, fire.y - 62 - flick);
  ctx.quadraticCurveTo(fire.x + 26, fire.y - 42 - flick, fire.x + 20, fire.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(fire.x - 11, fire.y - 6);
  ctx.quadraticCurveTo(fire.x - 14, fire.y - 32 - flick, fire.x, fire.y - 44 - flick);
  ctx.quadraticCurveTo(fire.x + 14, fire.y - 32 - flick, fire.x + 11, fire.y - 6);
  ctx.closePath();
  ctx.fill();
  // A thin smoke wisp so a built fire reads even in daylight.
  ctx.strokeStyle = 'rgba(220,220,220,0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fire.x, fire.y - 58);
  ctx.quadraticCurveTo(fire.x + 10, fire.y - 80, fire.x - 2, fire.y - 100);
  ctx.stroke();
}

function drawWolves(ctx, state) {
  for (const wolf of state.wolves) drawWolf(ctx, state, wolf);
}

function drawWolf(ctx, state, wolf) {
  const bob = Math.sin(state.elapsed * 9 + wolf.phase) * 2;
  const dir = wolf.x < state.player.x ? 1 : -1;
  // A winding-up wolf crouches low and growls: the lunge is announced
  // before it lands, so the player can run or swing.
  const crouch = wolf.windup > 0 ? 5 : 0;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob + crouch);
  ctx.scale(dir, 1);
  if (wolf.windup > 0) {
    ctx.fillStyle = 'rgba(255, 59, 48, 0.16)';
    ctx.beginPath();
    ctx.arc(0, -6, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a5f66';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(26, -8, 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20, -18);
  ctx.lineTo(16, -32);
  ctx.lineTo(26, -20);
  ctx.closePath();
  ctx.moveTo(30, -18);
  ctx.lineTo(30, -32);
  ctx.lineTo(38, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#43474d';
  ctx.beginPath();
  ctx.ellipse(-26, -2, 12, 8, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#43474d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  ctx.lineTo(-20, 24);
  ctx.moveTo(-6, 12);
  ctx.lineTo(-6, 26);
  ctx.moveTo(8, 12);
  ctx.lineTo(8, 26);
  ctx.moveTo(18, 10);
  ctx.lineTo(20, 24);
  ctx.stroke();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(30, -10, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (wolf.circling) {
    ctx.strokeStyle = 'rgba(255,59,48,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(38, -4);
    ctx.lineTo(46, -2);
    ctx.stroke();
  }
  ctx.restore();
  // A winding-up wolf shows a red "!" overhead — the bite is coming.
  if (wolf.windup > 0) {
    const flash = 0.7 + Math.sin(state.elapsed * 30) * 0.3;
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText('!', wolf.x, wolf.y - 52);
    ctx.fillText('!', wolf.x, wolf.y - 52);
    ctx.globalAlpha = 1;
  }
  // Health pips above a hurt wolf.
  if (wolf.hp < 68) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(wolf.x - 22, wolf.y - 46, 44, 7);
    ctx.fillStyle = '#ff5a4d';
    ctx.fillRect(wolf.x - 21, wolf.y - 45, 42 * (wolf.hp / 68), 5);
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(state.elapsed * 2) * 1.5;
  const hurt = p.hurt > 0;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  if (hurt) ctx.globalAlpha = 0.6 + Math.sin(state.elapsed * 40) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 22, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  const step = p.moving ? Math.sin(p.walkPhase) * 7 : 0;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, 8);
  ctx.lineTo(-5 + step, 22);
  ctx.moveTo(5, 8);
  ctx.lineTo(5 - step, 22);
  ctx.stroke();
  // Cloak body.
  ctx.fillStyle = '#3f7d4a';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(18, -18, 16, 12);
  ctx.lineTo(-16, 12);
  ctx.quadraticCurveTo(-18, -18, 0, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f5f38';
  ctx.fillRect(-16, 8, 32, 5);
  // Head + hood.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -32, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d4a';
  ctx.beginPath();
  ctx.arc(0, -34, 13, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(0, -26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2418';
  ctx.beginPath();
  ctx.arc(p.facing * 4, -32, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // The hand axe, swinging when gathering or fighting.
  const swingAngle = p.swing > 0 ? -1.2 + (0.3 - p.swing) * 6 : -0.5;
  ctx.save();
  ctx.translate(p.facing * 14, -8);
  ctx.rotate(p.facing * swingAngle);
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -22);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(12, -16);
  ctx.lineTo(0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Torch flame when lit.
  if (p.torch) {
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath();
    ctx.arc(-p.facing * 18, -34, 7 + Math.sin(state.elapsed * 9) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(-p.facing * 18, -34, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Gather progress ring above the forager.
  if (p.gatherTarget && p.gatherProgress > 0) {
    const gx = p.x - 18;
    const gy = p.y - 62;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(gx - 2, gy - 2, 40, 10);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(gx, gy, 36 * p.gatherProgress, 6);
  }
  // Floating pickup text. (World coords here: the camera transform is
  // already applied, so no extra camera subtraction.)
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.min(1, f.ttl);
    ctx.fillStyle = '#fff3c4';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.ttl * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Night darkness, then warm light punched back through it. */
function drawLighting(ctx, state) {
  // Sun / moon in the sky corner, so day and night read at a glance.
  drawSkyBody(ctx, state);
  const light = state.light;
  const darkness = Math.max(0, (0.92 - light) * 0.85);
  if (darkness <= 0.01 && state.campfires.length === 0 && !state.player.torch) return;
  if (darkness > 0.01) {
    const duskTint = state.time > PHASE.dayEnd && state.time < PHASE.duskEnd;
    ctx.fillStyle = duskTint ? `rgba(24, 16, 52, ${darkness})` : `rgba(8, 12, 40, ${darkness})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  // Warm glows cut through the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, radius, alpha) => {
    const gx = x - state.camera.x;
    const gy = y - state.camera.y;
    if (gx < -radius || gx > VIEW.width + radius || gy < -radius || gy > VIEW.height + radius) return;
    const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, radius);
    grad.addColorStop(0, `rgba(255, 170, 60, ${alpha})`);
    grad.addColorStop(0.55, `rgba(255, 120, 40, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const fire of state.campfires) {
    const flick = 1 + Math.sin(fire.flame * 2.3) * 0.08;
    glow(fire.x, fire.y - 10, FIRE.campfireLightRadius * flick, 0.5);
  }
  if (state.player.torch) glow(state.player.x, state.player.y - 20, FIRE.torchLightRadius, 0.4);
  if (darkness > 0.05) {
    glow(state.player.x, state.player.y, 120, 0.12);
  }
  ctx.restore();
}

function drawSkyBody(ctx, state) {
  const t = state.time;
  const night = t >= PHASE.duskEnd && t < PHASE.nightEnd;
  const cx = VIEW.width / 2 - 300;
  const cy = 150;
  if (night) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,12,40,0.35)';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const warm = t >= PHASE.dayEnd || t < PHASE.dawnEnd;
    ctx.fillStyle = warm ? '#ff9a3d' : '#ffd94d';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = warm ? 'rgba(255,154,61,0.7)' : 'rgba(255,217,77,0.7)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      ctx.stroke();
    }
  }
}

function drawWeather(ctx, state) {
  // Drifting clouds, darker when rain is coming.
  for (const cloud of state.clouds) {
    const x = cloud.x - state.camera.x * 0.4;
    const y = cloud.y - state.camera.y * 0.2;
    if (x < -260 || x > VIEW.width + 260) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.5 * cloud.shade * (state.light * 0.7 + 0.3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 90 * cloud.scale, 26 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 50 * cloud.scale, y + 8, 60 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 55 * cloud.scale, y + 10, 55 * cloud.scale, 18 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.rain > 0.05) {
    ctx.strokeStyle = `rgba(174, 194, 224, ${0.45 * state.rain})`;
    ctx.lineWidth = 2;
    const drops = Math.floor(70 * state.rain);
    for (let i = 0; i < drops; i += 1) {
      const rx = (hash2(i, 3, 99) * VIEW.width + state.elapsed * 160) % VIEW.width;
      const ry = (hash2(i, 5, 99) * VIEW.height + state.elapsed * 520) % VIEW.height;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }
  }
}

function drawHeart(ctx, x, y) {
  ctx.fillStyle = '#e2483d';
  ctx.beginPath();
  ctx.moveTo(x, y + 5);
  ctx.bezierCurveTo(x - 8, y - 3, x - 3, y - 8, x, y - 3);
  ctx.bezierCurveTo(x + 3, y - 8, x + 8, y - 3, x, y + 5);
  ctx.fill();
}

function drawDrumstick(ctx, x, y) {
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.ellipse(x + 2, y, 7, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8ecdf';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 3);
  ctx.lineTo(x - 9, y + 8);
  ctx.stroke();
}

/** Sun by day, crescent moon by night, drawn in the day panel. */
function drawPhaseGlyph(ctx, x, y, night) {
  if (night) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,26,18,0.85)';
    ctx.beginPath();
    ctx.arc(x - 4, y - 3, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
      ctx.stroke();
    }
  }
}

function drawSlotIcon(ctx, kind, x, y) {
  if (kind === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 5, 20, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(x + 10, y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 7);
    ctx.lineTo(x - 7, y - 7);
    ctx.lineTo(x + 3, y - 9);
    ctx.lineTo(x + 10, y + 2);
    ctx.lineTo(x + 8, y + 8);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'berries') {
    ctx.fillStyle = '#e2483d';
    for (const [dx, dy] of [[-6, 2], [5, -3], [1, 6]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 26, 18, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * frac), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h / 2 + 5);
}

function drawHud(ctx, state) {
  if (state.screen === 'title') return;
  const p = state.player;
  // Top-left: health and hunger. Labels and numbers are sized to survive
  // a screenshot shrunk to a thumbnail.
  panel(ctx, 16, 14, 340, 78);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  drawHeart(ctx, 30, 32);
  ctx.fillText('Health', 48, 38);
  bar(ctx, 116, 22, 214, 20, p.hp / 100, p.hp < 30 ? '#ff5a4d' : '#e2483d', `${Math.ceil(p.hp)}`);
  drawDrumstick(ctx, 30, 64);
  ctx.fillText('Hunger', 48, 70);
  const hungerFlash = p.lowHunger && Math.sin(state.elapsed * 8) > 0;
  bar(ctx, 116, 54, 214, 20, p.hunger / 100, hungerFlash ? '#ff3b30' : p.hunger < 30 ? '#ff9a3d' : '#f2a541', `${Math.ceil(p.hunger)}`);
  // Top-centre: day and phase, with a sun or moon glyph so day and night
  // read at a glance even when the world behind is dark.
  const nightPhase = state.time >= PHASE.duskEnd && state.time < PHASE.nightEnd;
  panel(ctx, VIEW.width / 2 - 140, 14, 280, 44);
  drawPhaseGlyph(ctx, VIEW.width / 2 - 122, 36, nightPhase);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day} — ${phaseName(state)}`, VIEW.width / 2 + 12, 43);
  // Top-right: score line.
  panel(ctx, VIEW.width - 246, 14, 230, 74);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Gathered ${state.stats.gathered}  •  Built ${state.stats.built}`, VIEW.width - 232, 36);
  ctx.fillText(`Wolves driven off ${state.stats.wolvesDriven}`, VIEW.width - 232, 60);
  ctx.fillText(`Nights survived ${state.stats.nights}`, VIEW.width - 232, 80 - 6);
  // Bottom-left: inventory slots.
  const slots = [
    ['wood', 'Wood', state.inv.wood],
    ['stone', 'Stone', state.inv.stone],
    ['berries', 'Berries', state.inv.berries],
    ['cooked', 'Roasted', state.inv.cooked],
  ];
  panel(ctx, 16, VIEW.height - 100, 330, 84);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Inventory  (Q to eat)', 30, VIEW.height - 76);
  slots.forEach(([kind, name, count], i) => {
    const x = 28 + i * 78;
    const y = VIEW.height - 66;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(x, y, 64, 48, 8);
    ctx.fill();
    drawSlotIcon(ctx, kind, x + 26, y + 22);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = count > 0 ? '#ffd94d' : '#cfd4c9';
    ctx.textAlign = 'right';
    ctx.fillText(`${count}`, x + 58, y + 17);
    ctx.fillStyle = '#dfe5d8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, x + 32, y + 44);
  });
  // Bottom-right: crafting.
  panel(ctx, VIEW.width - 396, VIEW.height - 100, 380, 84);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Craft', VIEW.width - 382, VIEW.height - 76);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecdf';
  const lines = [
    '1 Campfire  5 wood  3 stone',
    '2 Torch  2 wood',
    '3 Roast berry  1 berry (at fire)',
    '4 Shelter  8 wood  4 stone',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width - 382 + (i % 2) * 190, VIEW.height - 52 + Math.floor(i / 2) * 20);
  });
  // Toasts.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    ctx.globalAlpha = Math.min(1, m.ttl);
    ctx.fillStyle = 'rgba(20,26,18,0.75)';
    const w = ctx.measureText(m.text).width + 28;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, 108 + i * 32, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.fillText(m.text, VIEW.width / 2, 108 + i * 32 + 18);
  });
  ctx.globalAlpha = 1;
  // Low-hunger warning: a pulsing red edge so a starving forager cannot
  // miss it, even while looking at the world.
  if (p.lowHunger) {
    const pulse = 0.25 + Math.sin(state.elapsed * 6) * 0.15;
    ctx.strokeStyle = `rgba(255, 59, 48, ${pulse})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, VIEW.width - 10, VIEW.height - 10);
    ctx.fillStyle = `rgba(255, 59, 48, ${pulse + 0.15})`;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STARVING — press Q to eat', 20, 118);
  }
  // Controls hint, first minute only.
  if (state.elapsed < 25 && state.screen === 'play') {
    ctx.fillStyle = 'rgba(20,26,18,0.72)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 260, VIEW.height - 130, 520, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#e8ecdf';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD move  •  hold E or click to gather  •  click a wolf to swing  •  1-4 craft', VIEW.width / 2, VIEW.height - 112);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Emberfall Vale', VIEW.width / 2, 250);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A lone forager. One vale. Three nights to outlast.', VIEW.width / 2, 300);
  ctx.fillStyle = '#e8ecdf';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Gather wood, stone and emberberries by day. Build a campfire before dark.', VIEW.width / 2, 360);
  ctx.fillText('Wolves hunt at night — firelight holds them back, a shelter mends your wounds.', VIEW.width / 2, 388);
  ctx.fillText('Roast berries at the fire. Eat with Q. Survive to dawn.', VIEW.width / 2, 416);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('How to play', VIEW.width / 2, 452);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to begin', VIEW.width / 2, 486);
  ctx.fillStyle = '#c9d2bd';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move  •  E or mouse to gather  •  click a wolf to swing  •  1-4 craft  •  M mute', VIEW.width / 2, 520);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 8, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The vale claims another forager', VIEW.width / 2, 300);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} — gathered ${state.stats.gathered}, built ${state.stats.built}, drove off ${state.stats.wolvesDriven} wolves.`, VIEW.width / 2, 350);
  ctx.fillStyle = '#e8ecdf';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to try again', VIEW.width / 2, 400);
}
