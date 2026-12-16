import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";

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
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, "arcadeNicknameIndex/ready"), { ready: true });
    await setDoc(doc(db, "arcadeNicknames/id-new player"), { uid: "new-user" });
  });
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
  await env.withSecurityRulesDisabled(async ctx =>
    setDoc(doc(ctx.firestore(), "arcadeNicknames/id-new name"), { uid: "legacy-user" }));
  const profile = doc(playerDb("legacy-user", "anonymous"), "users/legacy-user");
  await assertSucceeds(getDoc(profile));
  await assertFails(updateDoc(profile, { nickname: "New name", likeKey: "id-someone" }));
  await assertFails(updateDoc(profile, { nickname: "New name" }));
  await assertFails(updateDoc(profile, { legacyGameId: "CHO" }));
  await assertSucceeds(updateDoc(profile, { nickname: "New name", likeKey: "id-Old name", legacyGameId: "Old name" }));
  await assertFails(updateDoc(profile, { legacyGameId: "New name" }));
  await assertFails(updateDoc(profile, { likeKey: "id-new name" }));
});

test("public play counts and private profiles are isolated and increments can be batched", async () => {
  await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), "users/counter"), { nickname: "Counter" }));
  const db = playerDb("counter");
  const activity = doc(db, "playerActivity/counter");
  const batch = writeBatch(db);
  batch.set(activity, { plays: 1 });
  batch.set(doc(db, "gamePlayCounts/brick-breaker"), { plays: 1 });
  batch.set(doc(db, "playerActivity/counter/games/brick-breaker"), { plays: 1 });
  await assertSucceeds(batch.commit());
  await assertSucceeds(updateDoc(activity, { plays: 2 }));
  await assertFails(updateDoc(activity, { plays: 4 }));
  await assertSucceeds(getDoc(doc(playerDb("some-other-user"), "playerActivity/counter")));
  await assertFails(getDoc(doc(playerDb("some-other-user"), "users/counter")));
  await assertSucceeds(setDoc(doc(db, "publicPlayerProfiles/counter"), { nickname: "Counter", avatar: "cat" }));
  await assertSucceeds(getDoc(doc(playerDb("some-other-user"), "publicPlayerProfiles/counter")));
  await assertFails(setDoc(doc(db, "publicPlayerProfiles/counter"), { nickname: "Counter", email: "private@example.com" }));
  await assertFails(setDoc(doc(db, "publicPlayerProfiles/counter"), { nickname: "Counter", avatar: "https://example.com/tracker.png" }));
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

test("the nickname reservation and profile are one write and cannot be claimed twice", async () => {
  const attempt = async uid => {
    const db = playerDb(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, "arcadeNicknames/id-unique name"), { uid });
    batch.set(doc(db, "users", uid), { nickname: uid === "duplicate-user" ? "UNIQUE NAME" : "Unique name", likeKey: "uid-" + uid });
    await batch.commit();
  };
  await assertSucceeds(attempt("unique-user"));
  await assertFails(attempt("duplicate-user"));
});
test("renaming a Google profile keeps the public avatar and account play documents", async () => {
  const uid = "linked-rename";
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", uid), { nickname: "Old linked", likeKey: "uid-" + uid });
    await setDoc(doc(db, "publicPlayerProfiles", uid), { nickname: "Old linked", avatar: "fox" });
    await setDoc(doc(db, "playerActivity", uid), { plays: 8 });
    await setDoc(doc(db, "playerActivity", uid, "games", "galaga"), { plays: 5 });
  });
  const db = playerDb(uid);
  const batch = writeBatch(db);
  batch.set(doc(db, "arcadeNicknames/id-fresh name"), { uid });
  batch.update(doc(db, "users", uid), { nickname: "Fresh name" });
  batch.set(doc(db, "publicPlayerProfiles", uid), { nickname: "Fresh name" }, { merge: true });
  await assertSucceeds(batch.commit());
  const profile = (await getDoc(doc(db, "publicPlayerProfiles", uid))).data();
  assert.deepEqual(profile, { nickname: "Fresh name", avatar: "fox" });
  const total = (await getDoc(doc(db, "playerActivity", uid))).data();
  const game = (await getDoc(doc(db, "playerActivity", uid, "games", "galaga"))).data();
  assert.equal(total.plays, 8);
  assert.equal(game.plays, 5);
});

test("administrator ranking cleanup follows the account UID across nickname changes", async () => {
  const path = "games/archery/scores/";
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await Promise.all([
      setDoc(doc(db, path + "ranking-owner"), { uid: "ranking-owner", nickname: "CHO", score: 80 }),
      setDoc(doc(db, path + "ranking-owner~previous"), { uid: "ranking-owner", nickname: "Earlier", score: 60 }),
      setDoc(doc(db, path + "another-player"), { uid: "another-player", nickname: "CHO", score: 75 }),
      setDoc(doc(db, path + "old-admin"), { uid: "old-admin", nickname: "gjslfkEp", score: 55 })
    ]);
  });
  const admin = env.authenticatedContext("ranking-owner", {
    email: "itsuelatte@gmail.com", email_verified: true,
    firebase: { sign_in_provider: "google.com", identities: { "google.com": ["provider-subject"] } }
  }).firestore();
  await assertFails(deleteDoc(doc(playerDb("ranking-owner"), path + "ranking-owner")));
  await assertFails(deleteDoc(doc(admin, path + "another-player")));
  await assertSucceeds(deleteDoc(doc(admin, path + "ranking-owner")));
  await assertSucceeds(deleteDoc(doc(admin, path + "ranking-owner~previous")));
  await assertSucceeds(deleteDoc(doc(admin, path + "old-admin")));
});

test("the verified administrator can select any of the three home themes", async () => {
  const admin = env.authenticatedContext("theme-owner", {
    email: "itsuelatte@gmail.com", email_verified: true,
    firebase: { sign_in_provider: "google.com", identities: { "google.com": ["provider-subject"] } }
  }).firestore();
  const settings = "arcadeGameVisibility/home-season-theme";
  for (const theme of ["default", "christmas", "light"]) {
    await assertSucceeds(setDoc(doc(admin, settings), { theme }));
  }
  await assertFails(setDoc(doc(admin, settings), { theme: "unknown" }));
  await assertFails(setDoc(doc(playerDb("theme-visitor"), settings), { theme: "light" }));
  assert.equal((await getDoc(doc(playerDb("theme-visitor"), settings))).data().theme, "light");
});

test("public play totals initialize once and continue one play at a time", async () => {
  const fresh = doc(playerDb("new-play-visitor", "anonymous"), "gamePlayCounts/santa-tower");
  await assertFails(setDoc(fresh, { plays: 1, displayOffset: 99 }));
  await assertFails(setDoc(fresh, { plays: 1, displayOffset: 201 }));
  await assertSucceeds(setDoc(fresh, { plays: 1, displayOffset: 128 }));
  await assertSucceeds(updateDoc(fresh, { plays: 2 }));
  assert.deepEqual((await getDoc(fresh)).data(), { plays: 2, displayOffset: 128 });

  const path = "gamePlayCounts/timing-stack";
  await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), path), { plays: 40 }));
  const counter = doc(playerDb("play-visitor", "anonymous"), path);
  await assertFails(updateDoc(counter, { plays: 41, displayOffset: 500 }));
  await assertSucceeds(updateDoc(counter, { plays: 41, displayOffset: 310 }));
  await assertFails(updateDoc(counter, { plays: 42, displayOffset: 314 }));
  await assertFails(setDoc(counter, { plays: 42 }));
  await assertSucceeds(updateDoc(counter, { plays: 42 }));
  assert.deepEqual((await getDoc(counter)).data(), { plays: 42, displayOffset: 310 });
});

test("daily game plays advance with the corresponding lifetime counter", async () => {
  const db = playerDb("daily-play-visitor", "anonymous");
  const day = Math.floor((Date.now() + 32400000) / 86400000);
  const counter = doc(db, "gamePlayCounts", "find-gorilla");
  const daily = doc(db, "gamePlayDays", "find-gorilla~" + day);
  const entry = { gameId: "find-gorilla", day, plays: 1 };
  await assertFails(setDoc(daily, entry));
  const first = writeBatch(db);
  first.set(counter, { plays: 1, displayOffset: 150 });
  first.set(daily, entry);
  await assertSucceeds(first.commit());
  const next = writeBatch(db);
  next.update(counter, { plays: 2 });
  next.update(daily, { plays: 2 });
  await assertSucceeds(next.commit());
  assert.deepEqual((await getDoc(daily)).data(), { ...entry, plays: 2 });
});

test("only the administrator can publish the Christmas edition lineup", async () => {
  const { christmasGameIds } = await import("../mini/catalog.mjs");
  const admin = env.authenticatedContext("christmas-owner", {
    email: "itsuelatte@gmail.com", email_verified: true,
    firebase: { sign_in_provider: "google.com", identities: { "google.com": ["provider-subject"] } }
  }).firestore();
  const guest = env.unauthenticatedContext().firestore();
  const path = "arcadeGameVisibility/home-christmas-edition";
  const lineup = { published: true, games: christmasGameIds };
  await assertFails(setDoc(doc(guest, path), lineup));
  await assertFails(setDoc(doc(admin, path), { published:true, games:[christmasGameIds[0], christmasGameIds[0]] }));
  await assertSucceeds(setDoc(doc(admin, path), lineup));
  assert.deepEqual((await getDoc(doc(guest, path))).data(), lineup);
  for (const id of christmasGameIds) {
    const game = doc(guest, "arcadeGameVisibility", id);
    assert.equal((await getDoc(game)).exists(), false);
  }
  const order = ["recommended","new","arcade","puzzle","draw","beta"];
  const orderRef = doc(admin, "arcadeGameVisibility/home-category-order");
  await assertSucceeds(setDoc(orderRef, {order}));
  await assertSucceeds(setDoc(orderRef, {order:[...order,"christmas-edition"]}));
});
