import { db } from "./firebase-config.js";
import {
  collection, doc, getDocFromServer, getDocsFromServer, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const totals = collection(db, "gameLikes");
const totalRef = gameId => doc(totals, gameId);
const voteRef = (gameId, player) => doc(db, "gameLikes", gameId, "gameIdVotes", player.likeKey ?? "id-" + player.nickname);
export async function readAdminSettings() {
  const { getAdmin } = await import("./admin-auth.js");
  return await getAdmin() ? { repeatLikes: true } : null;
}

export async function getLikeCounts() {
  const snapshot = await getDocsFromServer(totals);
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().count]));
}

export async function getLikeState(gameId, player) {
  const [total, vote] = await Promise.all([
    getDocFromServer(totalRef(gameId)),
    getDocFromServer(voteRef(gameId, player))
  ]);
  return { count: total.data()?.count ?? 0, liked: vote.exists() };
}

export async function setLike(gameId, player, liked, repeat = false) {
  if (repeat) {
    const { adminDb, getAdmin } = await import("./admin-auth.js");
    const user = await getAdmin();
    if (!user) throw new Error("Administrator session required");
    const total = doc(adminDb, "gameLikes", gameId);
    return runTransaction(adminDb, async transaction => {
      const count = ((await transaction.get(total)).data()?.count ?? 0) + 1;
      transaction.set(total, { count, changedBy: user.uid, mode: "admin" });
      return { count, liked: true };
    });
  }
  const total = totalRef(gameId), vote = voteRef(gameId, player);
  return runTransaction(db, async transaction => {
    const [totalSnapshot, voteSnapshot] = await Promise.all([
      transaction.get(total), transaction.get(vote)
    ]);
    const count = totalSnapshot.data()?.count ?? 0;
    if (voteSnapshot.exists() === liked) return { count, liked };
    const next = count + (liked ? 1 : -1);
    if (liked) transaction.set(vote, { liked: true });
    else transaction.delete(vote);
    transaction.set(total, { count: next, changedBy: player.uid, mode: "game-id" });
    return { count: next, liked };
  });
}

