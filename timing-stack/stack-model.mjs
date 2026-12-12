export const WIDTH = 360;
export const HEIGHT = 490;
export const BASE_Y = 429;
export const ROW = 23;
export const MAX_WIDTH = 176;
export const STRIDE = 10000;

const PERFECT_SCORE_OFFSET = STRIDE / 2;
const ALIGNMENT_TOLERANCE = 1;

export function encodeStackScore(layers, perfects) {
  return layers * STRIDE + PERFECT_SCORE_OFFSET + Math.min(perfects, PERFECT_SCORE_OFFSET - 1);
}

export function formatStackScore(score) {
  const detail = score % STRIDE;
  const record = detail >= PERFECT_SCORE_OFFSET
    ? "퍼펙트 " + (detail - PERFECT_SCORE_OFFSET)
    : "이전 콤보 " + detail;
  return Math.floor(score / STRIDE) + "층 · " + record;
}

function movingBlock(layers, width) {
  const direction = layers % 2 ? -1 : 1;
  return { x: direction === 1 ? 8 : WIDTH - width - 8, width, direction };
}

export function newStack() {
  return {
    blocks: [{ x: (WIDTH - MAX_WIDTH) / 2, width: MAX_WIDTH, layer: 0 }],
    moving: movingBlock(0, MAX_WIDTH), layers: 0, combo: 0, perfects: 0, over: false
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
  const perfect = Math.abs(block.x-top.x)<=ALIGNMENT_TOLERANCE;
  state.combo = perfect ? state.combo + 1 : 0;
  if (perfect) state.perfects++;
  const isLeft = block.x < top.x;
  const excess = block.width-overlap;
  const falling = excess > Number.EPSILON
    ? {x:isLeft?block.x:right,width:excess,layer,direction:isLeft?-1:1}
    : undefined;
  state.blocks.push({x:left,width:overlap,layer});
  state.layers = layer;
  state.moving = movingBlock(layer,overlap);
  return {type:perfect?"perfect":"cut",falling};
}
