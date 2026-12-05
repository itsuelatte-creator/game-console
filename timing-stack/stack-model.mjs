export const WIDTH = 360;
export const HEIGHT = 490;
export const BASE_Y = 429;
export const ROW = 23;
export const MAX_WIDTH = 176;
export const STRIDE = 10000;

export function encodeStackScore(layers, combo) {
  return layers * STRIDE + Math.min(combo, STRIDE - 1);
}

export function formatStackScore(score) {
  return Math.floor(score / STRIDE) + "층 · 콤보 " + score % STRIDE;
}

function movingBlock(layers, width) {
  const direction = layers % 2 ? -1 : 1;
  return { x: direction === 1 ? 8 : WIDTH - width - 8, width, direction };
}

export function newStack() {
  return {
    blocks: [{ x: (WIDTH - MAX_WIDTH) / 2, width: MAX_WIDTH, layer: 0 }],
    moving: movingBlock(0, MAX_WIDTH), layers: 0, combo: 0, bestCombo: 0, over: false
  };
}

export const speedAt = layers => Math.min(490, 122 + layers * 7 + Math.sqrt(layers)*9);

export function advanceStack(state, seconds) {
  if (state.over || seconds <= 0) return;
  const block = state.moving, left = 8, right = WIDTH - block.width - 8;
  const span = right - left, period = span * 2;
  const offset = block.x - left;
  const phase = ((block.direction > 0 ? offset : period - offset) + speedAt(state.layers)*seconds) % period;
  block.direction = phase < span ? 1 : -1;
  block.x = left + (phase < span ? phase : period - phase);
}

export function placeBlock(state) {
  if (state.over) return null;
  const top = state.blocks.at(-1), block = state.moving, layer = state.layers + 1;
  const left = Math.max(top.x, block.x), right = Math.min(top.x+top.width, block.x+block.width);
  const overlap = right - left;
  if (overlap <= 0) {
    state.over = true;
    return { type: "miss", falling: { x: block.x, width: block.width, layer, direction: block.direction } };
  }
  const perfect = Math.abs(block.x - top.x) <= Math.min(7.5, top.width * 0.22);
  state.combo = perfect ? state.combo + 1 : 0;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  let x = perfect ? top.x : left, width = perfect ? top.width : overlap;
  let falling, recovered = false;
  if (perfect && state.combo % 5 === 0 && width < MAX_WIDTH) {
    const restored = Math.min(MAX_WIDTH, width + 26);
    x = Math.max(8, Math.min(WIDTH - restored - 8, x - (restored-width)/2));
    width = restored;
    recovered = true;
  } else if (!perfect) {
    const isLeft = block.x < top.x;
    falling = { x: isLeft ? block.x : right, width: block.width - overlap, layer, direction: isLeft ? -1 : 1 };
  }
  state.blocks.push({ x, width, layer });
  state.layers = layer;
  state.moving = movingBlock(layer, width);
  return { type: perfect ? "perfect" : "cut", falling, recovered };
}
