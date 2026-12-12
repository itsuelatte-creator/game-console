import { app } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { browserSessionPersistence, getAuth, setPersistence, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { doc, getDocFromServer, getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const adminApp = initializeApp(app.options, "arcade-admin");
const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
const adminId = "itsuelatte";
const adminEmail = adminId + "@honeygame.firebaseapp.com";

export async function hasAdminSession() {
  await adminAuth.authStateReady();
  return adminAuth.currentUser?.email === adminEmail;
}

export async function getAdmin() {
  await adminAuth.authStateReady();
  const user = adminAuth.currentUser;
  if (user?.email !== adminEmail) return null;
  try {
    const owner = await getDocFromServer(doc(adminDb, "arcadeAdmin", "owner"));
    return owner.data()?.uid === user.uid ? user : null;
  } catch (error) {
    if (error.code === "permission-denied") return null;
    throw error;
  }
}

export async function loginAdmin(id, password) {
  if (![adminId, "itsuealtte"].includes(id.trim())) throw new Error("관리자 ID와 비밀번호를 확인해 주세요.");
  await setPersistence(adminAuth, browserSessionPersistence);
  await signInWithEmailAndPassword(adminAuth, adminEmail, password);
  if (!(await getAdmin())) {
    await logoutAdmin();
    throw new Error("Firebase에서 관리자 계정 UID 연결을 확인해 주세요.");
  }
}

export function logoutAdmin() {
  return signOut(adminAuth);
}

