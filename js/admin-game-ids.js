import { countHistoricalPlaysByName, knownPlayCount } from "./play-history.js";
import { nicknameIndex, nicknameKey, nicknameRef } from "./nickname-index.js";
import {adminDb as db,getAdmin} from "./admin-auth.js";
import {GAME_IDS} from "./ranking.js?v=puzzle-renewal";
import {collection,doc,deleteDoc,getDocFromServer,getDocsFromServer,limit,query,runTransaction,setDoc,where,writeBatch} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

async function requireAdmin(){
  const admin=await getAdmin();
  if(!admin)throw new Error("관리자 권한이 필요해요.");
  return admin;
}
async function readRegistries(){
  const [profiles,registries]=await Promise.all([
    getDocsFromServer(collection(db,"users")),getDocsFromServer(collection(db,"consoleGameIds"))
  ]);
  return {profiles:profiles.docs,registries:registries.docs};
}
export async function listRegisteredIds(){
  await requireAdmin();
  const [{profiles,registries},locks,visitDocs,activity]=await Promise.all([
    readRegistries(),getDocsFromServer(collection(db,"arcadeIdDeletions")),getDocsFromServer(collection(db,"arcadeGameIdVisits")),getDocsFromServer(collection(db,"playerActivity"))
  ]);
  const totals=new Map();
  for(const entry of visitDocs.docs){
    const {nickname,count}=entry.data();
    totals.set(nickname,(totals.get(nickname)??0)+count);
  }
  const counts = new Map(activity.docs.map(entry => [entry.id, entry.data().plays ?? 0]));
  const plays = new Map();
  for (const profile of profiles) {
    const nickname = profile.data().nickname;
    plays.set(nickname, (plays.get(nickname) ?? 0) + (counts.get(profile.id) ?? 0));
  }
  const recorded = await countHistoricalPlaysByName(profiles);
  const ids=new Map();
  const pending=new Set(locks.docs.filter(entry=>entry.id.startsWith("id-")).map(entry=>entry.id.slice(3)));
  const add=(id,date)=>{
    if(typeof id!=="string"||!id||id.includes("/"))return;
    const current=ids.get(id);
    if(date?.toMillis && (!current || date.toMillis()<current.toMillis()))ids.set(id,date);
    else if(!ids.has(id))ids.set(id,null);
  };
  const histories=new Map(registries.map(entry=>[entry.id,entry.data().names??{}]));
  for(const names of histories.values())for(const [id,date] of Object.entries(names))add(id,date);
  for(const entry of profiles){
    const {nickname,createdAt}=entry.data();
    const names=Object.keys(histories.get(entry.id)??{});
    add(nickname,names.length===1&&names[0]===nickname ? createdAt : null);
  }
  for(const id of pending)add(id,null);
  return [...ids].map(([id,registeredAt])=>({id,registeredAt,visits:totals.get(id)??0,plays:knownPlayCount(plays.get(id)??0, recorded.get(id)),pending:pending.has(id)})).sort((a,b)=>b.plays-a.plays || a.id.localeCompare(b.id,"ko"));
}
async function deletePages(target,filter){
  for(;;){
    const page=await getDocsFromServer(filter ? query(target,filter,limit(250)) : query(target,limit(250)));
    if(page.empty)return;
    const batch=writeBatch(db);
    for(const entry of page.docs)batch.delete(entry.ref);
    await batch.commit();
  }
}
async function deleteVote(game,voteId,admin){
  const total=doc(db,"gameLikes",game);
  const vote=doc(db,"gameLikes",game,"gameIdVotes",voteId);
  await runTransaction(db,async transaction=>{
    const [stored,voted]=await Promise.all([transaction.get(total),transaction.get(vote)]);
    if(!voted.exists())return;
    const count=stored.data()?.count??0;
    if(count>0)transaction.set(total,{count:count-1,changedBy:admin.uid,mode:"cleanup",cleanupId:voteId});
    transaction.delete(vote);
  });
}
async function deleteProfileId(uid,nickname){
  const profile=doc(db,"users",uid), registry=doc(db,"consoleGameIds",uid);
  const count=doc(db,"consoleStats","registrationsV2");
  await runTransaction(db,async transaction=>{
    const [current,history,total]=await Promise.all([transaction.get(profile),transaction.get(registry),transaction.get(count)]);
    const names={...history.data()?.names};
    if(Object.hasOwn(names,nickname)){
      delete names[nickname];
      if(Object.keys(names).length)transaction.set(registry,{names});
      else transaction.delete(registry);
      const old=total.data()?.count??0;
      if(old>0)transaction.update(count,{count:old-1});
    }
    if(current.data()?.nickname===nickname){
      transaction.delete(doc(db,"playerActivity",uid));
      transaction.delete(doc(db,"publicPlayerProfiles",uid));
      transaction.delete(profile);
    }
  });
}
export async function deleteRegisteredId(nickname,gameIds){
  const admin=await requireAdmin();
  if(typeof nickname!=="string" || nickname.length<2 || nickname.length>12 || nickname.includes("/"))throw new Error("유효한 닉네임을 선택해 주세요.");
  const lock=doc(db,"arcadeIdDeletions","id-"+nickname);
  await setDoc(lock,{active:true});
  const {profiles,registries}=await readRegistries();
  const uidSet=new Set(profiles.filter(entry=>entry.data().nickname===nickname).map(entry=>entry.id));
  const histories=new Map(registries.map(entry=>[entry.id,entry.data().names??{}]));
  const active=new Map(profiles.map(entry=>[entry.id,entry.data().nickname]));
  for(const [uid,names] of histories)if(Object.hasOwn(names,nickname))uidSet.add(uid);

  const dailyGames=await getDocsFromServer(query(collection(db,"games"),where("dailySudoku","==",true)));
  for(const game of [...GAME_IDS,...dailyGames.docs.map(day=>day.id)]){
    await deletePages(collection(db,"games",game,"scores"),where("nickname","==",nickname));
  }
  const voteIds = new Set(["id-"+nickname]);
  for (const profile of profiles) {
    const { nickname: currentName, likeKey } = profile.data();
    if (currentName === nickname && likeKey) voteIds.add(likeKey);
    if (currentName !== nickname && likeKey === "id-"+nickname) voteIds.delete(likeKey);
  }
  for (const voteId of voteIds) {
    const voteLock = doc(db,"arcadeIdDeletions",voteId);
    await setDoc(voteLock,{active:true});
    for (const game of gameIds) await deleteVote(game,voteId,admin);
    if (voteId !== "id-"+nickname) await deleteDoc(voteLock);
  }
  const owned=where("nickname","==",nickname);
  await deletePages(collection(db,"arcadeChallenges"),owned);
  await deletePages(collection(db,"arcadeGameIdVisits"),owned);
  const support=collection(db,"supportRequests");
  const requests=await getDocsFromServer(query(support,owned));
  for(const entry of requests.docs)await deletePages(collection(db,"supportReceipts"),where("code","==",entry.id));
  await deletePages(collection(db,"supportPlaques"),owned);
  await deletePages(support,owned);
  for(const uid of uidSet){
    const otherId=Object.keys(histories.get(uid)??{}).some(id=>id!==nickname) ||
      (active.has(uid)&&active.get(uid)!==nickname);
    if(!otherId)await deletePages(collection(db,"dailyTarot",uid,"days"));
    if(active.get(uid)===nickname)await deletePages(collection(db,"playerActivity",uid,"games"));
    await deleteProfileId(uid,nickname);
  }
  await deleteDoc(lock);
}

export async function prepareNicknameIndex() {
  await requireAdmin();
  if ((await getDocFromServer(nicknameIndex)).data()?.ready) return;
  const { profiles, registries } = await readRegistries();
  const claims = new Map();
  const collect = (nickname, uid) => {
    if (typeof nickname !== "string" || !nickname || nickname.includes("/")) return;
    const key = nicknameKey(nickname);
    if (!claims.has(key)) claims.set(key, new Set());
    claims.get(key).add(uid);
  };
  for (const entry of profiles) collect(entry.data().nickname, entry.id);
  for (const entry of registries) {
    for (const nickname of Object.keys(entry.data().names ?? {})) collect(nickname, entry.id);
  }
  const entries = [...claims];
  for (let offset = 0; offset < entries.length; offset += 90) {
    const slice = entries.slice(offset, offset + 90);
    await runTransaction(db, async transaction => {
      const refs = slice.map(([nickname]) => nicknameRef(nickname));
      const existing = await Promise.all(refs.map(ref => transaction.get(ref)));
      refs.forEach((ref, index) => {
        const owners = slice[index][1];
        if (!existing[index].exists()) transaction.set(ref, { uid: owners.size === 1 ? [...owners][0] : "" });
      });
    });
  }
  await setDoc(nicknameIndex, { ready: true });
}