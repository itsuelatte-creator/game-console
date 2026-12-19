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

export function rankByScoreAndPlays(rows, totals) {
  const playsOf=row=>totals.get(row.uid)??0;
  const ordered=[...rows].sort((a,b)=>b.score-a.score||playsOf(b)-playsOf(a));
  let rank=0;
  return ordered.map((row,index)=>{
    const previous=ordered[index-1];
    if(!previous||row.score!==previous.score||playsOf(row)!==playsOf(previous))rank=index+1;
    return {...row,rank};
  });
}

export function tiedPlayerIds(rows) {
  const byScore=new Map();
  for(const row of rows){
    if(!byScore.has(row.score))byScore.set(row.score,new Set());
    byScore.get(row.score).add(row.uid);
  }
  return [...new Set([...byScore.values()].filter(ids=>ids.size>1).flatMap(ids=>[...ids]))];
}
