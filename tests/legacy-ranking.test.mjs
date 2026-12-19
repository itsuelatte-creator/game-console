import { rankByScoreAndPlays, tiedPlayerIds } from "../js/ranking-policy.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { ownsRankingRecord } from "../js/ranking-policy.mjs";

const choMedals = Array.from({length: 7}, (_, index) => ({ uid: "device-" + index, nickname: "CHO" }));
const legacy = { uid: "device-0", nickname: "CHO" };
const otherNameSameDevice = { uid: legacy.uid, nickname: "itsuelatte" };

test("the seven CHO medals match the legacy Game ID across device UIDs", () => {
  assert.deepEqual([...choMedals, otherNameSameDevice].filter(entry => ownsRankingRecord(legacy, entry)), choMedals);
});

test("a new Google user cannot claim medals by entering the same nickname", () => {
  const newUser = { uid: "new-uid", likeKey: "uid-new-uid", nickname: "CHO" };
  assert.equal(choMedals.some(entry => ownsRankingRecord(newUser, entry)), false);
  assert.equal(ownsRankingRecord(newUser, { uid: newUser.uid, nickname: "Previous name" }), true);
});

test("renaming retains the old Game ID and only matches the new name on the same UID", () => {
  const renamed = { ...legacy, nickname: "New name", legacyGameId: "CHO" };
  assert.equal(ownsRankingRecord(renamed, choMedals[3]), true);
  assert.equal(ownsRankingRecord(renamed, { uid: renamed.uid, nickname: renamed.nickname }), true);
  assert.equal(ownsRankingRecord(renamed, { uid: "other-uid", nickname: renamed.nickname }), false);
});

test("renaming a linked legacy account repeatedly keeps play records from each earlier nickname", () => {
  const account = { uid: legacy.uid, nickname: "Third name", likeKey: "id-CHO", legacyGameId: "CHO" };
  assert.equal(ownsRankingRecord(account, { uid: account.uid, nickname: "Second name" }), true);
  assert.equal(ownsRankingRecord(account, { uid: "different-account", nickname: "Second name" }), false);
  assert.equal(ownsRankingRecord(account, choMedals[6]), true);
  assert.equal(ownsRankingRecord(account, otherNameSameDevice), false);
});
test("equal scores favor a player's total arcade plays, with exact ties sharing rank",()=>{
  const rows=[{uid:"a",score:20},{uid:"b",score:20},{uid:"c",score:19},{uid:"d",score:20}];
  assert.deepEqual(tiedPlayerIds(rows),["a","b","d"]);
  const ranked=rankByScoreAndPlays(rows,new Map([["a",3],["b",8],["c",900],["d",8]]));
  assert.deepEqual(ranked.map(({uid,rank})=>[uid,rank]),[["b",1],["d",1],["a",3],["c",4]]);
});
