import { db } from "./firebase-config.js";
import {
  doc, onSnapshot, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const visits = doc(db, "consoleStats", "visits");
const registrations = doc(db, "consoleStats", "registrations");
const visitOffset = 9999;
const registrationOffset = 1000;

export function recordConsoleVisit() {
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(visits);
    const count = (snapshot.data()?.count ?? 0) + 1;
    transaction.set(visits, { count });
    return visitOffset + count;
  });
}

export function listenForRegistrations(onTotal, onError) {
  return onSnapshot(registrations, { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache) return;
    onTotal(registrationOffset + (snapshot.data()?.count ?? 0));
  }, onError);
}

export function registerConsolePlayer(uid, nickname) {
  const profile = doc(db, "users", uid);
  return runTransaction(db, async transaction => {
    const existing = await transaction.get(profile);
    const now = serverTimestamp();
    if (existing.exists()) {
      transaction.update(profile, { nickname, lastLoginAt: now });
    } else {
      const snapshot = await transaction.get(registrations);
      const count = (snapshot.data()?.count ?? 0) + 1;
      transaction.set(profile, { nickname, createdAt: now, lastLoginAt: now });
      transaction.set(registrations, { count });
    }
    return { uid, nickname };
  });
}
