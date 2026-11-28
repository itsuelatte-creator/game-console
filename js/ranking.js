import { db } from "./firebase-config.js";
import { getPlayer } from "./auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  runTransaction,
  serverTimestamp,
  getCountFromServer
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const GAME_IDS = [
  "galaga",
  "whackamole",
  "snake",
  "pinball",
  "minesweeper"
];

function validateGameId(gameId) {
  if (!GAME_IDS.includes(gameId)) {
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
    throw new Error("게임 ID를 먼저 등록해 주세요.");
  }

  return player;
}

// 게임별 최고점수 저장
export async function saveScore(gameId, score) {
  validateGameId(gameId);

  if (!Number.isSafeInteger(score) || score < 0) {
    throw new Error("올바르지 않은 점수입니다.");
  }

  const player = await requirePlayer();
  const ref = doc(scoresRef(gameId), player.uid);

  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);

    const previousBest = snapshot.exists()
      ? snapshot.data().score
      : 0;

    if (snapshot.exists() && score <= previousBest) {
      return {
        updated: false,
        bestScore: previousBest
      };
    }

    transaction.set(ref, {
      uid: player.uid,
      nickname: player.nickname,
      score,
      updatedAt: serverTimestamp()
    });

    return {
      updated: true,
      bestScore: score
    };
  });
}

// 게임별 TOP 10 랭킹 조회
export async function getRanking(gameId, count = 10) {
  await requirePlayer();

  const safeCount = Math.max(
    1,
    Math.min(100, Math.floor(count) || 10)
  );

  const rankingQuery = query(
    scoresRef(gameId),
    orderBy("score", "desc"),
    limit(safeCount)
  );

  const snapshot = await getDocs(rankingQuery);

  let previousScore = null;
  let rank = 0;

  return snapshot.docs.map((item, index) => {
    const data = item.data();

    if (data.score !== previousScore) {
      rank = index + 1;
      previousScore = data.score;
    }

    return {
      ...data,
      uid: item.id,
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

  const higherScores = query(
    scoresRef(gameId),
    where("score", ">", myScore)
  );

  const result = await getCountFromServer(higherScores);

  return result.data().count + 1;
}
