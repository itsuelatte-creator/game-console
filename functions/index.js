import { randomBytes } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { defineString } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { OAuth2Client } from "google-auth-library";
import { replaceProvider } from "./replace-provider.js";

initializeApp();
const auth = getAuth();
const db = getFirestore();
const google = new OAuth2Client();
const googleClientId = defineString("ARCADE_GOOGLE_CLIENT_ID");
const options = { region: "asia-northeast3", timeoutSeconds: 30 };
const lifetime = 5 * 60 * 1000;
const googleProvider = "google.com";

async function verifiedCurrentAccount(request) {
  const session = request.auth;
  const age = Date.now() / 1000 - session?.token.auth_time;
  if (!session || !Number.isFinite(age) || age > lifetime / 1000 ||
      session.token.firebase?.sign_in_provider !== googleProvider) {
    throw new HttpsError("unauthenticated", "Reauthenticate with the current Google account.");
  }
  const account = await auth.getUser(session.uid);
  const provider = account.providerData.find(entry => entry.providerId === googleProvider);
  const signedProviders = session.token.firebase?.identities?.[googleProvider];
  if (!provider || !signedProviders?.includes(provider.uid) ||
      session.token.auth_time < Date.parse(account.tokensValidAfterTime) / 1000 ||
      !(await db.collection("users").doc(session.uid).get()).exists) {
    throw new HttpsError("unauthenticated", "The active profile could not be verified.");
  }
  return { uid: session.uid, provider };
}

export const beginGoogleAccountChange = onCall(options, async request => {
  const { uid, provider } = await verifiedCurrentAccount(request);
  const clientId = googleClientId.value();
  const nonce = randomBytes(32).toString("base64url");
  const ref = db.collection("googleAccountChanges").doc(uid);
  await db.runTransaction(async transaction => {
    const previous = (await transaction.get(ref)).data();
    if (previous?.working && previous.expiresAt > Date.now()) {
      throw new HttpsError("aborted", "An account change is already in progress.");
    }
    transaction.set(ref, { nonce, previousSubject: provider.uid, expiresAt: Date.now() + lifetime });
  });
  return { clientId, nonce };
});

export const finishGoogleAccountChange = onCall(options, async request => {
  const { uid, provider } = await verifiedCurrentAccount(request);
  const credential = request.data?.credential;
  if (typeof credential !== "string" || credential.length > 8192) {
    throw new HttpsError("invalid-argument", "A Google credential is required.");
  }
  let identity;
  try {
    const ticket = await google.verifyIdToken({ idToken: credential, audience: googleClientId.value() });
    identity = ticket.getPayload();
  } catch {
    throw new HttpsError("invalid-argument", "The new Google account could not be verified.");
  }
  if (!identity?.nonce || !identity.sub || !identity.email || identity.email_verified !== true) {
    throw new HttpsError("invalid-argument", "Verified Google account details are required.");
  }

  const ref = db.collection("googleAccountChanges").doc(uid);
  await db.runTransaction(async transaction => {
    const attempt = (await transaction.get(ref)).data();
    if (!attempt || attempt.working || attempt.expiresAt <= Date.now() ||
        attempt.nonce !== identity.nonce || attempt.previousSubject !== provider.uid) {
      throw new HttpsError("failed-precondition", "Start a new account change.");
    }
    transaction.update(ref, { working: true, expiresAt: Date.now() + lifetime });
  });

  try {
    return await replaceProvider({
      auth, uid, currentSubject: provider.uid, identity,
      error: (code, message) => new HttpsError(code, message)
    });
  } finally {
    // Never leave the nonce reusable, even if the provider update fails.
    await ref.delete().catch(() => {});
  }
});
