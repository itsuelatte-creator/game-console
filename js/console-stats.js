import { nicknameIndex, nicknameRef } from "./nickname-index.js";
import { legacyGameIdFor } from "./ranking-policy.mjs?v=legacy-game-id";
import { db } from "./firebase-config.js";
import {
  doc, onSnapshot, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const visits = doc(db, "consoleStats", "visitsV3");
const registrations = doc(db, "consoleStats", "registrationsV2");
const visitOffset = 5499;
const registrationOffset = 520;

export function recordConsoleVisit() {
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(visits);
    const count = (snapshot.data()?.count ?? 0) + 1;
    transaction.set(visits, { count });
    return visitOffset + count;
  });
}

export function listenForRegistrations(onTotal, onError) {
  const legacy = doc(db, "consoleStats", "legacyIds");
  let current, historical;
  const publish = () => {
    if(current!==undefined&&historical!==undefined)onTotal(registrationOffset+current+historical);
  };
  const watch = (ref, set) => onSnapshot(ref,{includeMetadataChanges:true},snapshot=>{
    if(snapshot.metadata.fromCache)return;
    set(snapshot.data()?.count??0);
    publish();
  },onError);
  const stopCurrent=watch(registrations,value=>{current=value;});
  const stopLegacy=watch(legacy,value=>{historical=value;});
  return ()=>{stopCurrent();stopLegacy();};
}

export function registerConsolePlayer(uid, nickname) {
  const profile = doc(db, "users", uid);
  const registry = doc(db, "consoleGameIds", uid);
  return runTransaction(db, async transaction => {
    const [existing, ids] = await Promise.all([transaction.get(profile),transaction.get(registry)]);
    const data = existing.data();
    const changing = data?.nickname !== nickname;
    const claimRef = nicknameRef(nickname);
    let claimNeeded = false;
    if (changing) {
      const [index, claim] = await Promise.all([transaction.get(nicknameIndex), transaction.get(claimRef)]);
      if (index.data()?.ready !== true) throw new Error("닉네임 중복 확인을 준비하고 있어요. 잠시 후 다시 시도해 주세요.");
      if (claim.exists() && claim.data().uid !== uid) throw new Error("이미 사용 중인 닉네임이에요.");
      claimNeeded = !claim.exists();
    }
    const names = ids.data()?.names ?? {};
    const newId = !Object.prototype.hasOwnProperty.call(names,nickname);
    const snapshot = newId ? await transaction.get(registrations) : null;
    const now = serverTimestamp();
    if (claimNeeded) transaction.set(claimRef, { uid });
    const likeKey = data ? data.likeKey ?? "id-" + data.nickname : "uid-" + uid;
    const legacyGameId = legacyGameIdFor(data);
    if (data) {
      transaction.update(profile, { nickname, lastLoginAt: now, likeKey, ...(legacyGameId && { legacyGameId }) });
    } else {
      transaction.set(profile, { nickname, createdAt: now, lastLoginAt: now, likeKey });
    }
    if (newId) {
      transaction.set(registry, { names: { ...names, [nickname]: now } });
      transaction.set(registrations, { count: (snapshot.data()?.count ?? 0) + 1 });
    }
    transaction.set(doc(db, "publicPlayerProfiles", uid), { nickname }, { merge: true });
    return { uid, nickname, likeKey, ...(legacyGameId && { legacyGameId }) };
  });
}

