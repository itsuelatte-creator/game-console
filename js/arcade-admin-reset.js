import { adminDb as db } from "./admin-auth.js";
import {
  collection, doc, getDocsFromServer, limit, query, writeBatch, setDoc, runTransaction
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

