import assert from "node:assert/strict";
import test from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { replaceProvider } from "./replace-provider.js";

test("Firebase Auth emulator replaces Google on the same UID and rejects another profile's Google account", async () => {
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "Run only in the Auth emulator");
  const app = initializeApp({ projectId: "demo-honeygame" });
  const auth = getAuth(app);
  const runId = crypto.randomUUID();
  const provider = (name) => ({ providerId: "google.com", uid: name + runId, email: name + runId + "@example.com" });
  const old = provider("old");
  const replacement = provider("replacement");
  const occupied = provider("occupied");
  const first = await auth.createUser({ email: old.email });
  const second = await auth.createUser({ email: occupied.email });
  const error = (code, message) => Object.assign(new Error(message), { code });
  const identity = (account) => ({ sub: account.uid, email: account.email });

  try {
    await auth.updateUser(first.uid, { providerToLink: old });
    await auth.updateUser(second.uid, { providerToLink: occupied });
    const replace = (currentSubject, target) => replaceProvider({
      auth, uid: first.uid, currentSubject, identity: identity(target), error
    });
    await assert.rejects(replace(old.uid, occupied), { code: "already-exists" });
    assert.equal((await auth.getUserByProviderUid("google.com", old.uid)).uid, first.uid);
    assert.deepEqual(await replace(old.uid, replacement), { changed: true });
    assert.equal((await auth.getUserByProviderUid("google.com", replacement.uid)).uid, first.uid);
    assert.equal((await auth.getUserByProviderUid("google.com", occupied.uid)).uid, second.uid);
    await assert.rejects(auth.getUserByProviderUid("google.com", old.uid), { code: "auth/user-not-found" });
  } finally {
    await auth.deleteUsers([first.uid, second.uid]);
    await deleteApp(app);
  }
});
