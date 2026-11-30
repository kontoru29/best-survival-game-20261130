// Emberfall Vale — input: keyboard state plus mouse position and clicks,
// translated into the small intent object the game step consumes.
export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  gather: ['KeyE', 'Space'],
  eat: ['KeyQ'],
  craftCampfire: ['Digit1'],
  craftTorch: ['Digit2'],
  cook: ['Digit3'],
  craftShelter: ['Digit4'],
  mute: ['KeyM'],
  start: ['Enter'],
};

export function createInput() {
  return {
    down: new Set(),
    mouse: { x: 0, y: 0, held: false, clicked: false, clickX: 0, clickY: 0 },
    pressed: new Set(), // codes pressed since last consume
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.down.add(event.code);
    input.pressed.add(event.code);
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => input.down.delete(event.code));
  window.addEventListener('blur', () => {
    input.down.clear();
    input.mouse.held = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.held = true;
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
    event.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    input.mouse.held = false;
  });
}

function held(input, names) {
  return names.some((code) => input.down.has(code));
}

function tapped(input, names) {
  return names.some((code) => input.pressed.has(code));
}

/** Read the frame's intent and clear one-shot presses. */
export function readIntent(input) {
  const intent = {
    mx: (held(input, KEYS.right) ? 1 : 0) - (held(input, KEYS.left) ? 1 : 0),
    my: (held(input, KEYS.down) ? 1 : 0) - (held(input, KEYS.up) ? 1 : 0),
    gather: held(input, KEYS.gather) || input.mouse.held,
    eat: tapped(input, KEYS.eat),
    craft: tapped(input, KEYS.craftCampfire)
      ? 'campfire'
      : tapped(input, KEYS.craftTorch)
        ? 'torch'
        : tapped(input, KEYS.cook)
          ? 'cook'
          : tapped(input, KEYS.craftShelter)
            ? 'shelter'
            : null,
    mute: tapped(input, KEYS.mute),
    start: tapped(input, KEYS.start),
    click: input.mouse.clicked
      ? { x: input.mouse.clickX, y: input.mouse.clickY }
      : null,
    mouse: { x: input.mouse.x, y: input.mouse.y },
  };
  input.pressed.clear();
  input.mouse.clicked = false;
  return intent;
}
