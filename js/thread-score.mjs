import { rankMilliseconds, rankSeconds } from "./ranking-time.mjs";
export const threadStageLimit = 30000;
export const threadStages = 18;
export const threadTimeForStage = stage => Math.max(18000,30000-Math.floor((stage-1)/3)*2500);
const totalBudget = threadStageLimit * 24;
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

export function formatThreadStageScore(score) {
  if(score<version+stride)return null;
  return Math.floor((score-version)/stride)+"단계 · "+formatThreadScore(score);
}
