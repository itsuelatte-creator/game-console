import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-honeygame",
    firestore: { rules: await readFile("firestore.rules", "utf8") }
  });
});
after(() => env?.cleanup());

const playerDb = (uid, provider = "google.com") =>
  env.authenticatedContext(uid, { firebase: { sign_in_provider: provider } }).firestore();

test("new profiles require Google and a vote key for the same UID", async () => {
  const fields = { nickname: "New player", likeKey: "uid-new-user" };
  await assertFails(setDoc(doc(playerDb("new-user", "anonymous"), "users/new-user"), fields));
  const profile = doc(playerDb("new-user"), "users/new-user");
  await assertFails(setDoc(profile, { ...fields, likeKey: "uid-other-user" }));
  await assertFails(setDoc(profile, { ...fields, legacyGameId: "CHO" }));
  await assertSucceeds(setDoc(profile, fields));
  await assertFails(updateDoc(profile, { legacyGameId: "CHO" }));
});

test("legacy profiles keep access and carry the previous vote key across a rename", async () => {
  await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), "users/legacy-user"), { nickname: "Old name" }));
  const profile = doc(playerDb("legacy-user", "anonymous"), "users/legacy-user");
  await assertSucceeds(getDoc(profile));
  await assertFails(updateDoc(profile, { nickname: "New name", likeKey: "id-someone" }));
  await assertFails(updateDoc(profile, { nickname: "New name" }));
  await assertFails(updateDoc(profile, { legacyGameId: "CHO" }));
  await assertSucceeds(updateDoc(profile, { nickname: "New name", likeKey: "id-Old name", legacyGameId: "Old name" }));
  await assertFails(updateDoc(profile, { legacyGameId: "New name" }));
  await assertFails(updateDoc(profile, { likeKey: "id-New name" }));
});

test("personal plays are private and the global and personal increments can be batched", async () => {
  await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), "users/counter"), { nickname: "Counter" }));
  const db = playerDb("counter");
  const activity = doc(db, "playerActivity/counter");
  const batch = writeBatch(db);
  batch.set(activity, { plays: 1 });
  batch.set(doc(db, "gamePlayCounts/brick-breaker"), { plays: 1 });
  await assertSucceeds(batch.commit());
  await assertSucceeds(updateDoc(activity, { plays: 2 }));
  await assertFails(updateDoc(activity, { plays: 4 }));
  await assertFails(getDoc(doc(playerDb("some-other-user"), "playerActivity/counter")));
  await assertFails(getDoc(doc(db, "googleAccountChanges/counter")));
});

test("only the verified, Google-linked owner can read the registered player list", async () => {
  const ownerEmail = "itsuelatte@gmail.com";
  const context = (uid, email, verified, googleLinked) => env.authenticatedContext(uid, {
    email, email_verified: verified,
    firebase: { sign_in_provider: googleLinked ? "google.com" : "password",
      identities: googleLinked ? { "google.com": ["provider-subject"] } : {} }
  }).firestore();
  for (const unauthorized of [
    context("nickname-itsuelatte", "other@example.com", true, true),
    context("unverified-owner", ownerEmail, false, true),
    context("password-owner", ownerEmail, true, false)
  ]) {
    await assertFails(getDocs(collection(unauthorized, "users")));
  }
  await assertSucceeds(getDocs(collection(context("google-owner", ownerEmail, true, true), "users")));
});
