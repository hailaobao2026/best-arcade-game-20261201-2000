// Keyboard + pointer input. The ship answers in the same frame:
// arrows / A D move it, the mouse steers it, Enter/Space starts,
// R restarts instantly, P pauses. Edge-triggered presses are
// consumed once per frame by the game loop.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    pointerX: null, // canvas-space x the pointer wants, or null
    pointerDown: false,
    pressed: new Set(), // keys pressed since the last consume()
  };

  const keyMap = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * canvas.width;
  }

  window.addEventListener('keydown', (event) => {
    if (keyMap[event.code] !== undefined) {
      input[keyMap[event.code]] = true;
      event.preventDefault();
    }
    if (['Space', 'Enter', 'KeyR', 'KeyP', 'Escape'].includes(event.code)) {
      if (!event.repeat) input.pressed.add(event.code);
      if (event.code === 'Space') event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code] !== undefined) input[keyMap[event.code]] = false;
  });
  window.addEventListener('blur', () => {
    input.left = false;
    input.right = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    input.pointerX = canvasX(event.clientX);
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.pointerX = canvasX(event.clientX);
    input.pointerDown = true;
    input.pressed.add('Pointer');
  });
  window.addEventListener('pointerup', () => {
    input.pointerDown = false;
  });

  input.consume = function consume(code) {
    if (input.pressed.has(code)) {
      input.pressed.delete(code);
      return true;
    }
    return false;
  };
  input.clearPresses = function clearPresses() {
    input.pressed.clear();
  };
  return input;
}
