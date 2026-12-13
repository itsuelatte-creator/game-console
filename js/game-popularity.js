import { hasAdminSession } from "./admin-auth.js";
import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  getDoc, getDocs, writeBatch
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { getPlayer } from "./auth.js";

const collectionName = "gamePlayCounts";

export async function getPlayCounts() {
  const snapshot = await getDocsFromServer(collection(db, collectionName));
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().plays]));
}

export async function recordPlay(gameId, player) {
  if (await hasAdminSession()) {
    const [{ getGameVisibility }, { isGameVisible }] = await Promise.all([
      import("./game-visibility-store.js"), import("./game-visibility-policy.mjs")
    ]);
    if (!isGameVisible(gameId, await getGameVisibility())) return;
  }
  const uid = (player ?? await getPlayer())?.uid;
  if (!uid) return;
  const batch = writeBatch(db);
  batch.set(doc(db, collectionName, gameId), { plays: increment(1) }, { merge: true });
  batch.set(doc(db, "playerActivity", uid), { plays: increment(1) }, { merge: true });
  batch.set(doc(db, "playerActivity", uid, "games", gameId), { plays: increment(1) }, { merge: true });
  await batch.commit();
}

export async function getPersonalPlayCount(uid) {
  return (await getDoc(doc(db, "playerActivity", uid))).data()?.plays ?? 0;
}

export async function getPersonalGamePlays(uid) {
  const snapshot = await getDocs(collection(db, "playerActivity", uid, "games"));
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().plays]));
}