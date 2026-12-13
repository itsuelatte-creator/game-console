
import { auth, db } from "./firebase-config.js";

import {
  signInAnonymously, GoogleAuthProvider, linkWithPopup, signInWithPopup, reauthenticateWithPopup, signOut,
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

export function linkedGoogleEmail() {
  return auth.currentUser?.providerData.find(provider => provider.providerId === "google.com")?.email ?? "";
}

export async function connectGoogle({ preservePlayer = false } = {}) {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = preservePlayer
    ? await linkWithPopup(auth.currentUser, provider)
    : await signInWithPopup(auth, provider);
  authPromise = Promise.resolve(result.user);
  return result.user;
}

export async function reauthenticateCurrentGoogle() {
  const user = auth.currentUser;
  if (!user || !linkedGoogleEmail()) throw new Error("Google account required");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await reauthenticateWithPopup(user, provider);
  await user.getIdToken(true);
}

export async function logoutPlayer() {
  await signOut(auth);
  authPromise = null;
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
    throw new Error("닉네임은 2~12자로 입력해 주세요.");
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
