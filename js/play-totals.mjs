const santaStartingCounts = new Map([
  ["christmas-santa", 137],
  ["santa-gift-delivery", 192],
  ["santa-tower", 158],
  ["santa-snowball-storm", 112],
  ["freeze-santa", 184]
]);

export function startingPlayCount(gameId) {
  if (santaStartingCounts.has(gameId)) return santaStartingCounts.get(gameId);
  let hash = 2166136261;
  for (const char of gameId) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return 100 + (hash >>> 0) % 101;
}

export function displayedGamePlayTotal(gameId, plays = 0, displayOffset) {
  if (santaStartingCounts.has(gameId)) return plays + santaStartingCounts.get(gameId);
  return publicPlayTotal(plays, displayOffset ?? (plays ? initialPlayOffset(plays) : startingPlayCount(gameId)));
}

export function initialPlayOffset(plays) {
  return plays * 4 + 150;
}

export function publicPlayTotal(plays = 0, displayOffset = initialPlayOffset(plays)) {
  return plays + displayOffset;
}

export function formatPlayTotal(total) {
  if (total < 1000) return total + "회";
  const unit = total < 10000 ? 1000 : 10000;
  const amount = Math.floor(total / (unit / 10)) / 10;
  return amount.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + (unit === 1000 ? "천회" : "만회");
}
