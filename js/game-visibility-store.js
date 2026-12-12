import { db } from "./firebase-config.js";
import { adminDb } from "./admin-auth.js";
import { collection, doc, getDocsFromServer, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const name = "arcadeGameVisibility";
export const categoryOrderKey = "home-category-order";
export const homeThemeKey = "home-season-theme";
const asMap = snapshot => new Map(snapshot.docs.map(entry => [entry.id, entry.id===categoryOrderKey?entry.data().order:entry.id===homeThemeKey?entry.data().theme:entry.data().published]));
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

export function setCategoryOrder(order) {
  return setDoc(doc(adminDb, name, categoryOrderKey), { order });
}

export function setHomeTheme(theme) {
  return setDoc(doc(adminDb, name, homeThemeKey), { theme });
}
