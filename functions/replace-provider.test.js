import assert from "node:assert/strict";
import test from "node:test";
import { replaceProvider } from "./replace-provider.js";

const identity = { sub: "new-subject", email: "new@example.com" };
const missing = () => { throw Object.assign(new Error("missing"), { code: "auth/user-not-found" }); };
const error = (code, message) => Object.assign(new Error(message), { code });

test("replaces the sign-in provider on the same UID and revokes prior sessions", async () => {
  const calls = [];
  const auth = {
    getUserByProviderUid: missing,
    getUserByEmail: missing,
    async updateUser(uid, update) {
      calls.push({ uid, update });
      return { providerData: [update.providerToLink] };
    },
    async revokeRefreshTokens(uid) { calls.push(uid); }
  };
  assert.deepEqual(await replaceProvider({ auth, uid: "profile", currentSubject: "old-subject", identity, error }), { changed: true });
  assert.deepEqual(calls, [{
    uid: "profile",
    update: {
      email: identity.email, emailVerified: true,
      providersToUnlink: ["google.com"],
      providerToLink: { providerId: "google.com", uid: identity.sub, email: identity.email }
    }
  }, "profile"]);
});

test("blocks both provider and email collisions before mutating either account", async () => {
  for (const search of ["getUserByProviderUid", "getUserByEmail"]) {
    const auth = { getUserByProviderUid: missing, getUserByEmail: missing };
    auth[search] = async () => ({ uid: "another-profile" });
    await assert.rejects(replaceProvider({ auth, uid: "profile", currentSubject: "old-subject", identity, error }), { code: "already-exists" });
  }
});

test("accepts selecting the currently connected Google account without a write", async () => {
  assert.deepEqual(await replaceProvider({ auth: {}, uid: "profile", currentSubject: identity.sub, identity, error }), { changed: false });
});

test("reports a collision that arises after the ownership check", async () => {
  const auth = {
    getUserByProviderUid: missing,
    getUserByEmail: missing,
    updateUser: async () => { throw error("auth/email-already-exists", "Conflict"); }
  };
  await assert.rejects(replaceProvider({ auth, uid: "profile", currentSubject: "old-subject", identity, error }), { code: "already-exists" });
});
