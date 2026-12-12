import { db } from "./firebase-config.js";
import { hasAdminSession } from "./admin-auth.js";
import { doc, increment, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const counted = new Set();

export async function recordGameIdVisit({uid,nickname}) {
  if (!uid || !nickname || nickname.includes("/")) return;
  const key = uid + "~" + nickname;
  if (counted.has(key)) return;
  counted.add(key);
  try {
    if (await hasAdminSession()) return;
    await setDoc(doc(db,"arcadeGameIdVisits",key),{uid,nickname,count:increment(1)},{merge:true});
  } catch (error) {
    counted.delete(key);
    throw error;
  }
}
