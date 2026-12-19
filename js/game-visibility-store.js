import { db } from "./firebase-config.js";
import { adminDb } from "./admin-auth.js";
import { collection, doc, getDocsFromServer, onSnapshot, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { visibilityCollection as name, gameVisibilityFields, gameTitleKey, christmasEditionKey, categoryOrderKey, homeThemeKey } from "./public-game-visibility.js?v=game-names";
export { categoryOrderKey, homeThemeKey, newRegistrationTimeKey } from "./public-game-visibility.js?v=game-names";

const asMap = snapshot => new Map(snapshot.docs.flatMap(entry => gameVisibilityFields(entry.id, entry.data())));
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

export function setChristmasEdition(settings) {
  return setDoc(doc(adminDb, name, christmasEditionKey), settings);
}

export function setHomeTheme(theme) {
  return setDoc(doc(adminDb, name, homeThemeKey), { theme });
}

export function setGameTitle(id,title) {
  return setDoc(doc(adminDb,name,gameTitleKey(id)),{title});
}
