import { collection, getDocs, orderBy, query } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const noticeCollection = "arcadeNotices";

export async function listNotices(db) {
  const result = await getDocs(query(collection(db, noticeCollection), orderBy("createdAt", "desc")));
  return result.docs.map(entry => ({ ...entry.data(), id: entry.id }));
}

export function noticeDate(timestamp) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat(document.documentElement.lang, {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul"
  }).format(timestamp.toDate());
}
