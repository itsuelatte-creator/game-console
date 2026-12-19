import { db } from "./firebase-config.js";
import { GAME_IDS } from "./ranking.js";
import { ownsRankingRecord, cleanupNames, legacyGameIdFor } from "./ranking-policy.mjs?v=account-owned-records";
import { collection, getDocsFromServer, query, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// The counters could not overlap score timestamps before these production merges.
const playerTotalsStarted = Date.parse("2026-12-13T12:49:42+09:00");
const perGameTotalsStarted = Date.parse("2026-12-13T20:06:45+09:00");

function countRun(summary, record, trackingStarted) {
  summary.recorded++;
  if (record.updatedAt?.toMillis?.() < trackingStarted) summary.beforeTracking++;
}

export function knownPlayCount(tracked, history) {
  return Math.max(tracked + (history?.beforeTracking ?? 0), history?.recorded ?? 0);
}

const seasons = new Map([
  ["traffic-start", ["traffic-start", "traffic-kart-100m"]],
  ["freeze-santa", ["freeze-santa", "freeze-santa-time", "freeze-santa-stage-time"]],
  ["christmas-santa", ["christmas-santa", "christmas-santa-60s"]],
  ["snake", ["snake", "snake-points"]],
  ["lights-maze", ["lights-maze", "mini-maze", "mini-maze-season-2"]],
  ["thread-puzzle", ["thread-puzzle", "thread-puzzle-season-2"]],
  ["light-reflection", ["light-reflection", "light-reflection-season-2"]]
]);
const scoresRef = id => collection(db, "games", id, "scores");

function distinctScores(snapshots) {
  const records = new Map();
  for (const snapshot of snapshots) {
    for (const entry of snapshot.docs) {
      const data = entry.data();
      const uid = data.uid ?? entry.id.split("~")[0];
      const key = data.runId ? JSON.stringify([uid, data.runId]) : entry.id;
      if (data.score > 0 && !cleanupNames.includes(data.nickname)) records.set(key, { ...data, uid });
    }
  }
  return [...records.values()];
}

export async function countHistoricalGamePlays(game, player) {
  const legacy = legacyGameIdFor(player);
  const ids = seasons.get(game) ?? (GAME_IDS.includes(game) ? [game] : []);
  const counts = await Promise.all(ids.map(async id => {
    const scores = scoresRef(id);
    const lookups = [getDocsFromServer(query(scores, where("uid", "==", player.uid)))];
    if (legacy) lookups.push(getDocsFromServer(query(scores, where("nickname", "==", legacy))));
    const records = distinctScores(await Promise.all(lookups));
    return records.filter(record => ownsRankingRecord(player, record));
  }));
  const summary = { recorded: 0, beforeTracking: 0 };
  for (const record of counts.flat()) countRun(summary, record, perGameTotalsStarted);
  return summary;
}

export async function getKnownGamePlayCounts(games, player, tracked = new Map()) {
  const ids = [...new Set(games)];
  const results = await Promise.allSettled(ids.map(game => countHistoricalGamePlays(game, player)));
  const counts = new Map(tracked);
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const game = ids[index];
    const history = result.value;
    if (counts.has(game) || history.recorded > 0) {
      counts.set(game, knownPlayCount(counts.get(game) ?? 0, history));
    }
  });
  return counts;
}

export async function countHistoricalPlaysByName(profiles) {
  const totals = new Map();
  const users = new Map(profiles.map(entry => [entry.id, { ...entry.data(), uid: entry.id }]));
  const ids = GAME_IDS;
  for (let offset = 0; offset < ids.length; offset += 5) {
    const pages = await Promise.allSettled(ids.slice(offset, offset + 5).map(id => getDocsFromServer(scoresRef(id))));
    for (const page of pages) {
      if (page.status === "rejected") continue;
      for (const record of distinctScores([page.value])) {
        const player = users.get(record.uid);
        if (record.nickname === "itsuelatte" && player && !ownsRankingRecord(player, record)) continue;
        const nickname = player?.nickname ?? record.nickname;
        if (!nickname) continue;
        if (!totals.has(nickname)) totals.set(nickname, { recorded: 0, beforeTracking: 0 });
        countRun(totals.get(nickname), record, playerTotalsStarted);
      }
    }
  }
  return totals;
}
