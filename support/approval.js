import { db } from "../js/firebase-config.js";
import { getPlayer } from "../js/auth.js";
import { adminDb, getAdmin } from "../js/admin-auth.js";
import { collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export { getPlayer };
export async function isAdmin() { return Boolean(await getAdmin()); }

export async function apply(player) {
  const code = "SWEET-" + crypto.randomUUID().slice(0, 13).replace("-", "").toUpperCase();
  const ref = doc(db, "supportRequests", code);
  await setDoc(ref, {
      uid: player.uid, nickname: player.nickname, method: "coffee",
      status: "pending", createdAt: serverTimestamp()
    });
  return code;
}

export async function listPending() {
  return (await getDocs(query(collection(adminDb, "supportRequests"), where("status", "==", "pending"))))
    .docs.map(snapshot => ({ code: snapshot.id, ...snapshot.data() }))
    .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
}

export async function listPlaques() {
  return (await getDocs(collection(db, "supportPlaques"))).docs.map(snapshot => snapshot.data());
}

export async function approve(code, amount, original, reference) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000000) throw new Error("원화 환산 금액을 1원 이상 정수로 입력해 주세요.");
  if (!/^[A-Za-z0-9._-]{3,120}$/.test(reference)) throw new Error("거래 식별값은 영문, 숫자, 마침표, 밑줄, 하이픈으로 입력해 주세요.");
  const requestRef = doc(adminDb, "supportRequests", code);
  await runTransaction(adminDb, async transaction => {
    const request = (await transaction.get(requestRef)).data();
    if (request?.status !== "pending") throw new Error("이미 처리됐거나 찾을 수 없는 신청이에요.");
    const receipt = doc(adminDb, "supportReceipts", request.method + "-" + reference);
    if ((await transaction.get(receipt)).exists()) throw new Error("이미 승인에 사용한 거래 식별값이에요.");
    transaction.set(receipt, { code });
    transaction.update(requestRef, { status: "approved", amount, original, reference, approvedAt: serverTimestamp() });
    transaction.set(doc(adminDb, "supportPlaques", code), { nickname: request.nickname, amount, approvedAt: serverTimestamp() });
  });
}





export async function restorePlaqueAmounts() {
  const plaques = await getDocs(collection(adminDb, "supportPlaques"));
  let restored = 0;
  for (const plaque of plaques.docs) {
    if (Number.isSafeInteger(plaque.data().amount)) continue;
    const request = (await getDoc(doc(adminDb, "supportRequests", plaque.id))).data();
    if (request?.status !== "approved" || !Number.isSafeInteger(request.amount)) continue;
    await updateDoc(plaque.ref, { amount: request.amount });
    restored++;
  }
  return restored;
}
