
import { auth, db } from "./firebase-config.js";

import {
  signInAnonymously,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

let authPromise = null;

export function initAuth() {
  if (!authPromise) {
    authPromise = (async () => {
      await setPersistence(auth, browserLocalPersistence);
      await auth.authStateReady();

      if (auth.currentUser) {
        return auth.currentUser;
      }

      const result = await signInAnonymously(auth);
      return result.user;
    })().catch(error => {
      authPromise = null;
      throw error;
    });
  }

  return authPromise;
}

export async function getPlayer() {
  const user = await initAuth();
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    ...snapshot.data(),
    uid: user.uid
  };
}

export async function registerPlayer(nickname) {
  nickname = String(nickname).trim();

  if (nickname.length < 2 || nickname.length > 12) {
    throw new Error("게임 ID는 2~12자로 입력해 주세요.");
  }

  const user = await initAuth();
  const ref = doc(db, "users", user.uid);
  const snapshot = await getDoc(ref);

  if (snapshot.exists()) {
    await setDoc(ref, {
      nickname,
      lastLoginAt: serverTimestamp()
    }, { merge: true });
  } else {
    await setDoc(ref, {
      nickname,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp()
    });
  }

  return {
    uid: user.uid,
    nickname
  };
}

export async function updateLastLogin() {
  const player = await getPlayer();

  if (!player) return;

  await setDoc(doc(db, "users", player.uid), {
    lastLoginAt: serverTimestamp()
  }, { merge: true });
}
