import { hasAdminSession } from "./admin-auth.js";
import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  getDoc, getDocs, query, where, runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { initialPlayOffset, startingPlayCount, displayedGamePlayTotal } from "./play-totals.mjs?v=starting-count";
import { getPlayer } from "./auth.js";
import { recentPlayWindows, seoulPlayDay } from "./console-rails.mjs?v=recent-plays";

const collectionName = "gamePlayCounts";

export async function getPlayCounts({ display = false } = {}) {
  const snapshot = await getDocsFromServer(collection(db, collectionName));
  return new Map(snapshot.docs.map(entry => {
    const { plays, displayOffset } = entry.data();
    return [entry.id, display ? displayedGamePlayTotal(entry.id, plays, displayOffset) : plays];
  }));
}

export async function getHomePlayCounts() {
  const today = seoulPlayDay();
  const [totals, days] = await Promise.all([
    getDocsFromServer(collection(db, collectionName)),
    getDocsFromServer(query(collection(db, "gamePlayDays"),
      where("day", ">=", today - recentPlayWindows.at(-1) + 1), where("day", "<=", today)))
      .catch(error => { console.warn("최근 게임 플레이 집계 조회 실패", error); return null; })
  ]);
  const display = new Map(), lifetime = new Map();
  for (const entry of totals.docs) {
    const { plays, displayOffset } = entry.data();
    display.set(entry.id, displayedGamePlayTotal(entry.id, plays, displayOffset));
    lifetime.set(entry.id, plays);
  }
  const recent = recentPlayWindows.map(() => new Map());
  for (const entry of days?.docs ?? []) {
    const { gameId, day, plays } = entry.data();
    recentPlayWindows.forEach((window, index) => {
      if (today - day >= window) return;
      const counts = recent[index];
      counts.set(gameId, (counts.get(gameId) ?? 0) + plays);
    });
  }
  return { display, lifetime, recent, recentAvailable: Boolean(days) };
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
    const displayOffset = stored?.displayOffset ?? (stored ? initialPlayOffset(plays) : startingPlayCount(gameId));
    transaction.set(counter, { plays: plays + 1, displayOffset }, { merge: true });
    const day = seoulPlayDay();
    transaction.set(doc(db, "gamePlayDays", gameId + "~" + day),
      { gameId, day, plays: increment(1) }, { merge: true });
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