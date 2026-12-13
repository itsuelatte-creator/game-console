const retiredAdminNickname = "itsuelatte";

export const cleanupNames = ["gjslfkEp", "itsuealtte"];
export function maySubmitScore(player, administrator) {
  return !administrator && player?.nickname !== retiredAdminNickname && !cleanupNames.includes(player?.nickname);
}

export function visibleRankingEntries(entries, count) {
  return entries.filter(entry => !cleanupNames.includes(entry.nickname)).slice(0,count);
}

export function legacyGameIdFor(player) {
  if (!player || player.likeKey?.startsWith("uid-")) return "";
  return player.legacyGameId ?? player.nickname ?? "";
}

export function ownsRankingRecord(player, record) {
  if (!player?.uid || !record) return false;
  const gameId = legacyGameIdFor(player);
  if (record.nickname === retiredAdminNickname && player.nickname !== retiredAdminNickname && gameId !== retiredAdminNickname) return false;
  return record.uid === player.uid || Boolean(gameId && record.nickname === gameId);
}
