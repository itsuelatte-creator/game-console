import { db } from "./firebase-config.js";
import {
  collection, doc, getDocFromServer, getDocsFromServer, runTransaction, setDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const totals = collection(db, "gameLikes");
const totalRef = gameId => doc(totals, gameId);
const voteRef = (gameId, nickname) => doc(db, "gameLikes", gameId, "gameIdVotes", "id-" + nickname);
const adminOwner = doc(db, "arcadeAdmin", "owner");
const adminSettings = doc(db, "arcadeAdmin", "settings");

export async function readAdminSettings(player) {
  if (player.nickname !== "gjslfkEp") return null;
  try {
    const owner = await getDocFromServer(adminOwner);
    if (owner.data()?.uid !== player.uid) return null;
    const settings = await getDocFromServer(adminSettings);
    return { repeatLikes: settings.data()?.repeatLikes === true };
  } catch (error) {
    if (error.code === "permission-denied") return null;
    throw error;
  }
}

export async function saveAdminSettings(repeatLikes) {
  await setDoc(adminSettings, { repeatLikes });
}

export async function getLikeCounts() {
  const snapshot = await getDocsFromServer(totals);
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().count]));
}

export async function getLikeState(gameId, player) {
  const [total, vote] = await Promise.all([
    getDocFromServer(totalRef(gameId)),
    getDocFromServer(voteRef(gameId, player.nickname))
  ]);
  return { count: total.data()?.count ?? 0, liked: vote.exists() };
}

export function setLike(gameId, player, liked, repeat = false) {
  const total = totalRef(gameId), vote = voteRef(gameId, player.nickname);
  return runTransaction(db, async transaction => {
    const [totalSnapshot, voteSnapshot] = await Promise.all([
      transaction.get(total), transaction.get(vote)
    ]);
    const count = totalSnapshot.data()?.count ?? 0;
    if (!repeat && voteSnapshot.exists() === liked) return { count, liked };
    const next = count + (repeat || liked ? 1 : -1);
    if (repeat) {
      transaction.set(total, { count: next, changedBy: player.uid, mode: "admin" });
      return { count: next, liked: voteSnapshot.exists() };
    }
    if (liked) transaction.set(vote, { liked: true });
    else transaction.delete(vote);
    transaction.set(total, { count: next, changedBy: player.uid, mode: "game-id" });
    return { count: next, liked };
  });
}
