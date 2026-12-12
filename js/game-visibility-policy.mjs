const originallyPublic = new Set([
  "christmas-santa", "arcade-basketball",
  "galaga", "whackamole", "snake", "pinball", "colorbottles", "minesweeper",
  "zodiac-run", "brick-breaker", "card-memory", "number-baseball", "thread-puzzle",
  "color-path", "sudoku", "one-stroke", "blank-path", "lotto", "saju"
]);

export const previewGameId = "itsuelatte";
export function isGameVisible(id, published, preview = false) {
  if (preview) return true;
  if (!published) return false;
  return published.get(id) ?? originallyPublic.has(id);
}
