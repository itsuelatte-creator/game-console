export const rankMilliseconds = ms => Math.floor(Math.max(0,ms)/10)*10;
export const rankSeconds = ms => (rankMilliseconds(ms)/1000).toFixed(2)+"초";

const timedVersion = 1000000000000;
const stride = 100000000;
export function packStageTime(stage, milliseconds) {
  if (!Number.isSafeInteger(stage) || stage < 1) return 0;
  const ticks = Math.min(stride-1,rankMilliseconds(milliseconds)/10);
  return timedVersion + stage*stride + stride-1-ticks;
}

export function stageTimeText(score, legacyStride = 1) {
  if (score < timedVersion) return Math.floor(score/legacyStride)+"단계";
  const value = score-timedVersion;
  return Math.floor(value/stride)+"단계 · "+rankSeconds((stride-1-value%stride)*10);
}
