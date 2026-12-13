import { hasAdminSession } from "./admin-auth.js";
import { cleanupNames, maySubmitScore, visibleRankingEntries } from "./ranking-policy.mjs";
import { db } from "./firebase-config.js";
import { getPlayer, initAuth } from "./auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit, startAfter,
  runTransaction,
  serverTimestamp,
  getCountFromServer
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const GAME_IDS = [
  "galaga",
  "whackamole",
  "snake", "snake-points",
  "pinball",
  "minesweeper",
  "zodiac-run",
  "brick-breaker",
  "card-memory",
  "number-baseball",
  "penalty-kick", "christmas-santa", "arcade-basketball", "colorbottles", "thread-puzzle", "color-path", "sudoku", "one-stroke", "blank-path", "timing-stack", "light-reflection", "sweet-target", "number-merge", "tile-pairs", "lights-maze", "mini-maze", "mini-maze-season-2", "reaction-test", "rps-streak", "seven-seconds", "driving", "find-gorilla", "archery", "color-bubbles", "light-reflection-season-2", "thread-puzzle-season-2"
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
    void getCountFromServer(query(scores,where("score",">",score))).then(result=>{
      window.dispatchEvent(new CustomEvent("arcade-run-rank",{detail:{gameId,score,rank:result.data().count+1}}));
    }).catch(()=>{});
  }
  return saved;
}

// 게임별 TOP 10 랭킹 조회
export async function getRanking(gameId, count = 10) {
  await initAuth();

  const safeCount = Math.max(
    1,
    Math.min(100, Math.floor(count) || 10)
  );

  const base = query(scoresRef(gameId), where("score", ">", 0), orderBy("score", "desc"));
  let cursor;
  let entries = [];
  do {
    const page = await getDocs(cursor ? query(base,startAfter(cursor),limit(safeCount)) : query(base,limit(safeCount)));
    entries = visibleRankingEntries([...entries,...page.docs.map(item=>({...item.data(),uid:item.data().uid ?? item.id.split("~")[0]}))],safeCount);
    cursor = page.docs.length === safeCount ? page.docs.at(-1) : undefined;
  } while (entries.length < safeCount && cursor);
  let previousScore = null;
  let rank = 0;

  return entries.map((data, index) => {

    if (data.score !== previousScore) {
      rank = index + 1;
      previousScore = data.score;
    }

    return {
      ...data,
      rank
    };
  });
}

// 나의 게임별 최고점수 조회
export async function getMyBest(gameId) {
  const player = await requirePlayer();

  const snapshot = await getDoc(
    doc(scoresRef(gameId), player.uid)
  );

  return snapshot.exists()
    ? snapshot.data().score
    : 0;
}

// 나의 게임별 전체 순위 조회
export async function getMyRank(gameId) {
  const player = await requirePlayer();

  const snapshot = await getDoc(
    doc(scoresRef(gameId), player.uid)
  );

  if (!snapshot.exists()) {
    return null;
  }

  const myScore = snapshot.data().score;
  if(myScore<=0)return null;

  const higherScores = query(
    scoresRef(gameId),
    where("score", ">", myScore)
  );

  const result = await getCountFromServer(higherScores);

  return result.data().count + 1;
}




export async function countRankingRecords(gameId, minimumScore = 0) {
  await initAuth();
  const records = query(scoresRef(gameId), where("score", ">=", Math.max(1,minimumScore)));
  return (await getCountFromServer(records)).data().count;
}




