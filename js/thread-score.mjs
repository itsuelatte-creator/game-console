import { rankMilliseconds, rankSeconds } from "./ranking-time.mjs";
export const threadStageLimit = 30000;
export const threadStages = 24;
const totalBudget = threadStageLimit * threadStages;
const stride = totalBudget + 1;
const version = 1000000000;
export const threadRankMinimum = 300001;

export function encodeThreadScore(stages, elapsed) {
  return version + stages * stride + totalBudget - rankMilliseconds(elapsed);
}

export function formatThreadScore(score) {
  if (score < threadRankMinimum) return null;
  const time = score >= version ? totalBudget - (score - version) % stride : 300000 - score % threadRankMinimum;
  return rankSeconds(time);
}
