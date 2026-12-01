import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const collectionName = "gamePlayCounts";

export async function getPlayCounts() {
  const snapshot = await getDocsFromServer(collection(db, collectionName));
  return new Map(snapshot.docs.map(entry => [entry.id, entry.data().plays]));
}

export function recordPlay(gameId) {
  return setDoc(doc(db, collectionName, gameId), { plays: increment(1) }, { merge: true });
}
