export const cleanupNames = ["gjslfkEp", "itsuealtte"];
export function maySubmitScore(player, administrator) {
  return !administrator && player?.nickname !== "itsuelatte" && !cleanupNames.includes(player?.nickname);
}

export function visibleRankingEntries(entries, count) {
  return entries.filter(entry => !cleanupNames.includes(entry.nickname)).slice(0,count);
}
