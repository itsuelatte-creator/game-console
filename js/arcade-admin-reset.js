import { GAME_IDS } from "./ranking.js?v=admin-no-rank";
import { cleanupNames } from "./ranking-policy.mjs";
import { adminDb as db } from "./admin-auth.js";
import {
  collection, doc, getDocsFromServer, limit, query, where, writeBatch, setDoc, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export async function resetGameData(gameId, kind) {
  if (!["likes", "ranking"].includes(kind)) throw new Error("Invalid reset type");
  const rankingId = gameId === "snake" ? "snake-points" : gameId;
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


export async function removeOldAdminScores() {
  let deleted = 0;
  for (const gameId of GAME_IDS) {
    const records = collection(db,"games",gameId,"scores");
    const matching = query(records,where("nickname","in",cleanupNames),limit(300));
    for (;;) {
      const page = await getDocsFromServer(matching);
      if (page.empty) break;
      const batch = writeBatch(db);
      for (const entry of page.docs) batch.delete(entry.ref);
      await batch.commit();
      deleted += page.size;
    }
  }
  return deleted;
}
