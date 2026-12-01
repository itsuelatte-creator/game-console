import { db } from "./firebase-config.js";
import {
  collection, doc, getDocFromServer, getDocsFromServer, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const totals = collection(db, "gameLikes");
const totalRef = gameId => doc(totals, gameId);
const voteRef = (gameId, uid) => doc(db, "gameLikes", gameId, "voters", uid);

export async function getLikeCounts() {
  const snapshot = await getDocsFromServer(totals);
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().count]));
}

export async function getLikeState(gameId, uid) {
  const [total, vote] = await Promise.all([
    getDocFromServer(totalRef(gameId)),
    getDocFromServer(voteRef(gameId, uid))
  ]);
  return { count: total.data()?.count ?? 0, liked: vote.exists() };
}

export function setLike(gameId, uid, liked) {
  const total = totalRef(gameId), vote = voteRef(gameId, uid);
  return runTransaction(db, async transaction => {
    const [totalSnapshot, voteSnapshot] = await Promise.all([
      transaction.get(total), transaction.get(vote)
    ]);
    const count = totalSnapshot.data()?.count ?? 0;
    if (voteSnapshot.exists() === liked) return { count, liked };
    const next = count + (liked ? 1 : -1);
    if (liked) transaction.set(vote, { liked: true });
    else transaction.delete(vote);
    transaction.set(total, { count: next, changedBy: uid });
    return { count: next, liked };
  });
}
