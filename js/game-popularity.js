import { hasAdminSession } from "./admin-auth.js";
import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  getDoc, getDocs, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { initialPlayOffset, publicPlayTotal } from "./play-totals.mjs";
import { getPlayer } from "./auth.js";

const collectionName = "gamePlayCounts";

export async function getPlayCounts({ display = false } = {}) {
  const snapshot = await getDocsFromServer(collection(db, collectionName));
  return new Map(snapshot.docs.map(entry => {
    const { plays, displayOffset } = entry.data();
    return [entry.id, display ? publicPlayTotal(plays, displayOffset) : plays];
  }));
}

export async function recordPlay(gameId, player) {
  if (await hasAdminSession()) {
    const [{ getGameVisibility }, { isGameVisible }] = await Promise.all([
      import("./game-visibility-store.js"), import("./game-visibility-policy.mjs")
    ]);
    if (!isGameVisible(gameId, await getGameVisibility())) return;
  }
  const uid = (player ?? await getPlayer())?.uid;
  const counter = doc(db, collectionName, gameId);
  await runTransaction(db, async transaction => {
    const stored = (await transaction.get(counter)).data();
    const plays = stored?.plays ?? 0;
    const displayOffset = stored?.displayOffset ?? initialPlayOffset(plays);
    transaction.set(counter, { plays: plays + 1, displayOffset }, { merge: true });
    if (uid) {
      transaction.set(doc(db, "playerActivity", uid), { plays: increment(1) }, { merge: true });
      transaction.set(doc(db, "playerActivity", uid, "games", gameId), { plays: increment(1) }, { merge: true });
    }
  });
}

export async function getPersonalPlayCount(uid) {
  return (await getDoc(doc(db, "playerActivity", uid))).data()?.plays ?? 0;
}

export async function getPersonalGamePlays(uid) {
  const snapshot = await getDocs(collection(db, "playerActivity", uid, "games"));
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().plays]));
}