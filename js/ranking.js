import { towerFinishScoreMinimum } from "../mini/christmas-edition.mjs?v=tower-finish";
import { quickGameIds } from "../mini/quick-game-catalog.mjs";
import { hasAdminSession } from "./admin-auth.js";
import { cleanupNames, legacyGameIdFor, maySubmitScore, ownsRankingRecord, visibleRankingEntries, rankByScoreAndPlays, tiedPlayerIds } from "./ranking-policy.mjs?v=rank-play-ties";
import { db } from "./firebase-config.js";
import { getPlayer, initAuth } from "./auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  limit, startAfter,
  runTransaction,
  serverTimestamp,
  getCountFromServer
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const GAME_IDS = [
  ...quickGameIds,
  "traffic-kart-100m",
  "santa-gift-delivery", "santa-tower", "santa-snowball-storm", "freeze-santa", "freeze-santa-time", "freeze-santa-stage-time", "santa-gift-train",
  "galaga",
  "whackamole",
  "snake", "snake-points",
  "pinball",
  "minesweeper",
  "zodiac-run",
  "brick-breaker",
  "card-memory",
  "number-baseball",
  "penalty-kick", "christmas-santa", "christmas-santa-60s", "arcade-basketball", "colorbottles", "thread-puzzle", "color-path", "sudoku", "one-stroke", "blank-path", "timing-stack", "light-reflection", "sweet-target", "number-merge", "tile-pairs", "lights-maze", "mini-maze", "mini-maze-season-2", "reaction-test", "rps-streak", "seven-seconds", "driving", "find-gorilla", "archery", "color-bubbles", "light-reflection-season-2", "thread-puzzle-season-2"
];

const isDailySudoku = gameId => /^sudoku-daily-[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(gameId);

function validateGameId(gameId) {
  if (!GAME_IDS.includes(gameId) && !isDailySudoku(gameId)) {
    throw new Error("등록되지 않은 게임입니다.");
  }
}

function scoresRef(gameId) {
  validateGameId(gameId);
  return collection(db, "games", gameId, "scores");
}

async function requirePlayer() {
  const player = await getPlayer();

  if (!player) {
    throw new Error("닉네임을 먼저 등록해 주세요.");
  }

  return player;
}

/**
 * The UID document holds the best run and is itself a ranking entry.
 * Other runs use UID-prefixed document IDs in the same collection.
 */
export async function saveScore(gameId, score, runId = crypto.randomUUID()) {
  validateGameId(gameId);

  if (!Number.isSafeInteger(score) || score < 0) {
    throw new Error("올바르지 않은 점수입니다.");
  }
  if (await hasAdminSession()) return { recorded:false, updated:false, bestScore:0, excluded:true };
  if (score === 0) return { recorded: false, updated: false, bestScore: await getMyBest(gameId) };
  if (typeof runId !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(runId)) {
    throw new Error("올바르지 않은 게임 기록 ID입니다.");
  }

  const player = await requirePlayer();
  if (!maySubmitScore(player, false)) return { recorded:false, updated:false, bestScore:0, excluded:true };
  const scores = scoresRef(gameId);
  const bestRef = doc(scores, player.uid);
  const runRef = doc(scores, player.uid + "~" + runId);

  const daily = isDailySudoku(gameId);
  const saved = await runTransaction(db, async transaction => {
    const [bestSnapshot, runSnapshot] = await Promise.all([
      transaction.get(bestRef),
      transaction.get(runRef)
    ]);
    const previous = bestSnapshot.exists() ? bestSnapshot.data() : null;
    const bestScore = previous?.score ?? 0;

    if (previous?.runId === runId || runSnapshot.exists()) {
      return { recorded: false, updated: false, bestScore };
    }

    const entry = {
      uid: player.uid,
      nickname: player.nickname,
      score,
      runId,
      updatedAt: serverTimestamp()
    };

    if (!previous || score > bestScore) {
      if (previous && !daily && !cleanupNames.includes(previous.nickname)) {
        const previousRef = doc(scores, player.uid + "~" + (previous.runId ?? "legacy"));
        transaction.set(previousRef, previous);
      }
      if (daily) transaction.set(doc(db, "games", gameId), {dailySudoku:true});
      transaction.set(bestRef, entry);
      return { recorded: true, updated: true, bestScore: score };
    }

    if (daily) return { recorded:false, updated:false, bestScore };
    transaction.set(runRef, entry);
    return { recorded: true, updated: false, bestScore };
  });
  if(typeof window!=="undefined"){
    void getRankForScore(gameId,score,player.uid).then(rank=>{
      if(rank===null)return;
      window.dispatchEvent(new CustomEvent("arcade-run-rank",{detail:{gameId,score,runId,rank}}));
    }).catch(()=>{});
  }
  return saved;
}

// 게임별 랭킹 조회
export async function watchRankingLeaders(gameId, next, onError) {
  await initAuth();
  return onSnapshot(query(scoresRef(gameId),where("score",">",0),orderBy("score","desc")),snapshot=>{
    const rows=visibleRankingEntries(snapshot.docs.map(item=>{
      const data=item.data();
      return {...data,uid:data.uid ?? item.id.split("~")[0]};
    }),Infinity);
    void finishRanking(rows).then(ranked=>next(ranked.slice(0,10)),onError);
  },onError);
}

export async function getRanking(gameId, count = 10) {
  await initAuth();

  const all = count === Infinity;
  const safeCount = all ? Infinity : Math.max(1, Math.min(100, Math.floor(count) || 10));
  const pageSize = 100;

  const base = query(scoresRef(gameId), where("score", ">=", gameId==="santa-tower"?towerFinishScoreMinimum:1), orderBy("score", "desc"));
  let cursor;
  const entries = [];
  do {
    const page = await getDocs(cursor ? query(base,startAfter(cursor),limit(pageSize)) : query(base,limit(pageSize)));
    const rows = page.docs.map(item => {
      const data = item.data();
      return {...data, uid:data.uid ?? item.id.split("~")[0]};
    });
    entries.push(...visibleRankingEntries(rows,Infinity));
    cursor = page.docs.length === pageSize ? page.docs.at(-1) : undefined;
  } while (cursor && (all || entries.length<safeCount || entries.at(-1).score===entries[safeCount-1].score));
  const cutoff=entries[safeCount-1]?.score??0;
  return (await finishRanking(entries.filter(entry=>entry.score>=cutoff))).slice(0,safeCount);
}

async function finishRanking(rows) {
  const totals=await loadPlayTotals(tiedPlayerIds(rows));
  return rankByScoreAndPlays(rows,totals);
}

const pendingPlayTotals=new Map();
async function loadPlayTotals(uids) {
  return new Map(await Promise.all(uids.filter(uid=>typeof uid==="string"&&uid&&!uid.includes("/")).map(async uid=>{
    if(!pendingPlayTotals.has(uid)){
      pendingPlayTotals.set(uid,getDoc(doc(db,"playerActivity",uid)).then(snapshot=>snapshot.data()?.plays??0)
        .finally(()=>pendingPlayTotals.delete(uid)));
    }
    return [uid,await pendingPlayTotals.get(uid)];
  })));
}

async function getRankForScore(gameId,score,uid,legacyId="") {
  const scores=scoresRef(gameId);
  const [higher,ties]=await Promise.all([
    getCountFromServer(query(scores,where("score",">",score))),
    getDocs(query(scores,where("score","==",score))),
  ]);
  const rows=visibleRankingEntries(ties.docs.map(item=>{
    const data=item.data();
    return {...data,uid:data.uid??item.id.split("~")[0]};
  }),Infinity);
  const ranked=await finishRanking(rows);
  const own=ranked.find(row=>row.uid===uid)??ranked.find(row=>legacyId&&row.nickname===legacyId);
  return own?higher.data().count+own.rank:null;
}

const pendingLegacyBest = new Map();

function getLegacyBest(scores, gameId) {
  const key = JSON.stringify([scores.path, gameId]);
  if (!pendingLegacyBest.has(key)) {
    const lookup = getDocs(query(scores, where("nickname", "==", gameId)))
      .then(snapshot => snapshot.docs.reduce((best, entry) => Math.max(best, entry.data().score ?? 0), 0))
      .finally(() => pendingLegacyBest.delete(key));
    pendingLegacyBest.set(key, lookup);
  }
  return pendingLegacyBest.get(key);
}

async function getBestForPlayer(gameId) {
  const player = await requirePlayer();
  const scores = scoresRef(gameId);
  const legacyId = legacyGameIdFor(player);
  const [stored, legacyBest] = await Promise.all([
    getDoc(doc(scores, player.uid)),
    legacyId ? getLegacyBest(scores, legacyId) : 0
  ]);
  const own = stored.data();
  if (!own) return legacyBest;
  if (ownsRankingRecord(player, { ...own, uid: player.uid })) return Math.max(own.score, legacyBest);

  // Older administrator entries can occupy the UID's best-score slot.
  const runs = await getDocs(query(scores, where("uid", "==", player.uid)));
  return runs.docs.reduce((best, run) => {
    const record = run.data();
    return ownsRankingRecord(player, record) ? Math.max(best, record.score) : best;
  }, legacyBest);
}

export function getMyBest(gameId) {
  return getBestForPlayer(gameId);
}

export async function getMyRank(gameId) {
  const myScore = await getMyBest(gameId);
  if (myScore <= 0) return null;

  const player=await requirePlayer();
  return getRankForScore(gameId,myScore,player.uid,legacyGameIdFor(player));
}




export async function countRankingRecords(gameId, minimumScore = 0) {
  await initAuth();
  const records = query(scoresRef(gameId), where("score", ">=", Math.max(gameId==="santa-tower"?towerFinishScoreMinimum:1,minimumScore)));
  return (await getCountFromServer(records)).data().count;
}




