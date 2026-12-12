import { db } from "./firebase-config.js";
import { adminDb } from "./admin-auth.js";
import { collection, doc, getDocsFromServer, onSnapshot, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const name = "arcadeGameVisibility";
export const categoryOrderKey = "home-category-order";
export const homeThemeKey = "home-season-theme";
export const newRegistrationTimeKey = id => id + ":registeredAt";
const asMap = snapshot => new Map(snapshot.docs.flatMap(entry => {
  const data = entry.data();
  const value = entry.id===categoryOrderKey ? data.order : entry.id===homeThemeKey ? data.theme : data.published;
  const fields = [[entry.id,value]];
  if (data.published && data.registeredAt) fields.push([newRegistrationTimeKey(entry.id),data.registeredAt]);
  return fields;
}));
export function watchGameVisibility(onChange, onError) {
  return onSnapshot(collection(db, name), { includeMetadataChanges: true }, snapshot => {
    if (!snapshot.metadata.fromCache) onChange(asMap(snapshot));
  }, onError);
}

export async function getGameVisibility() {
  return asMap(await getDocsFromServer(collection(db, name)));
}

export function setGameVisibility(id, published) {
  return setDoc(doc(adminDb, name, id), { published });
}

export function registerNewGame(id) {
  return setDoc(doc(adminDb, name, id), { published:true, registeredAt:serverTimestamp() });
}

export function setCategoryOrder(order) {
  return setDoc(doc(adminDb, name, categoryOrderKey), { order });
}

export function setHomeTheme(theme) {
  return setDoc(doc(adminDb, name, homeThemeKey), { theme });
}
