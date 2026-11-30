// Emberfall Vale — entry point: the loop, the title screen, and the ?shot=
// scenes that stage a real frame for screenshots.
import { VIEW } from './config.js';
import { createGame, stepGame } from './world.js';
import { drawGame } from './render.js';
import { createInput, attachInput, readIntent } from './input.js';
import { createAudio, unlockAudio, setMuted, tickAmbient } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const state = createGame(seed);
const input = createInput();
attachInput(input, canvas);
const audio = createAudio();

if (shotName) {
  // Screenshot mode: stage the scene from the real rules, draw one frame.
  stageShot(shotName, state);
  // Centre the camera on the player for the frame.
  state.camera.x = Math.max(0, Math.min(state.width - VIEW.width, state.player.x - VIEW.width / 2));
  state.camera.y = Math.max(0, Math.min(state.height - VIEW.height, state.player.y - VIEW.height / 2));
  drawGame(ctx, state);
  document.title = `Emberfall Vale — shot ${shotName}`;
} else {
  let last = performance.now();
  canvas.addEventListener('mousedown', () => unlockAudio(audio));
  window.addEventListener('keydown', () => unlockAudio(audio), { once: true });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const intent = readIntent(input);
    if (intent.mute) setMuted(audio, !audio.muted);
    if (state.screen === 'title' && (intent.start || intent.click)) {
      state.screen = 'play';
      unlockAudio(audio);
    } else if (state.screen === 'over' && (intent.start || intent.click)) {
      // Retry from the game-over screen with ENTER or a click, like the
      // title screen — a mouse-only player should not be stuck.
      const fresh = createGame(seed + Math.floor(Math.random() * 100000));
      Object.assign(state, fresh);
      state.screen = 'play';
    } else if (state.screen === 'play') {
      stepGame(state, dt, intent, audio);
      tickAmbient(audio, state, dt);
    }
    drawGame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
