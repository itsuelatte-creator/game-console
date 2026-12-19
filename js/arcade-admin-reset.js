import { GAME_IDS } from "./ranking.js?v=puzzle-renewal";
import { cleanupNames } from "./ranking-policy.mjs";
import { adminDb as db, getAdmin } from "./admin-auth.js";
import {
  collection, doc, getDocsFromServer, limit, query, where, writeBatch, setDoc, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export async function resetGameData(gameId, kind) {
  if (!["likes", "ranking"].includes(kind)) throw new Error("Invalid reset type");
  const rankingId = ({snake:"snake-points","traffic-start":"traffic-kart-100m","freeze-santa":"freeze-santa-stage-time","christmas-santa":"christmas-santa-60s","light-reflection":"light-reflection-season-2","thread-puzzle":"thread-puzzle-season-2"})[gameId] ?? gameId;
  const target = kind === "ranking" ? rankingId : gameId;
  const lock = doc(db, "arcadeResets", kind, "games", target);
  await setDoc(lock, { active: true });
  const records = kind === "ranking"
    ? collection(db, "games", rankingId, "scores")
    : collection(db, "gameLikes", gameId, "gameIdVotes");
  for (;;) {
    const page = await getDocsFromServer(query(records, limit(400)));
    if (page.empty) break;
    const batch = writeBatch(db);
    for (const entry of page.docs) batch.delete(entry.ref);
    await batch.commit();
  }
  await runTransaction(db, async finish => {
    const current = await finish.get(lock);
    if (!current.exists()) return;
    if (kind === "likes") finish.delete(doc(db, "gameLikes", gameId));
    finish.delete(lock);
  });
}


export async function removeAdminScores() {
  const admin = await getAdmin();
  if (!admin) throw new Error("관리자 권한이 필요해요.");
  const dailyGames = await getDocsFromServer(query(collection(db, "games"), where("dailySudoku", "==", true)));
  const gameIds = new Set([...GAME_IDS, ...dailyGames.docs.map(game => game.id)]);
  const filters = [where("uid", "==", admin.uid), where("nickname", "in", cleanupNames)];
  let deleted = 0;
  for (const gameId of gameIds) {
    const records = collection(db, "games", gameId, "scores");
    for (const filter of filters) {
      const matching = query(records, filter, limit(300));
      for (;;) {
        const page = await getDocsFromServer(matching);
        if (page.empty) break;
        const batch = writeBatch(db);
        for (const entry of page.docs) batch.delete(entry.ref);
        await batch.commit();
        deleted += page.size;
      }
    }
  }
  return deleted;
}
