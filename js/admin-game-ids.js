import {adminDb as db,getAdmin} from "./admin-auth.js";
import {GAME_IDS} from "./ranking.js?v=puzzle-renewal";
import {collection,doc,deleteDoc,getDocsFromServer,limit,query,runTransaction,setDoc,where,writeBatch} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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
  const [{profiles,registries},locks,visitDocs]=await Promise.all([
    readRegistries(),getDocsFromServer(collection(db,"arcadeIdDeletions")),getDocsFromServer(collection(db,"arcadeGameIdVisits"))
  ]);
  const totals=new Map();
  for(const entry of visitDocs.docs){
    const {nickname,count}=entry.data();
    totals.set(nickname,(totals.get(nickname)??0)+count);
  }
  const ids=new Map();
  const pending=new Set(locks.docs.map(entry=>entry.id.slice(3)));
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
  return [...ids].map(([id,registeredAt])=>({id,registeredAt,visits:totals.get(id)??0,pending:pending.has(id)})).sort((a,b)=>a.id.localeCompare(b.id,"ko"));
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
async function deleteVote(game,nickname,admin){
  const total=doc(db,"gameLikes",game), voteId="id-"+nickname;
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
    if(current.data()?.nickname===nickname)transaction.delete(profile);
  });
}
export async function deleteRegisteredId(nickname,gameIds){
  const admin=await requireAdmin();
  if(typeof nickname!=="string" || nickname.length<2 || nickname.length>12 || nickname.includes("/"))throw new Error("유효한 게임 ID를 선택해 주세요.");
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
  for(const game of gameIds)await deleteVote(game,nickname,admin);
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
    await deleteProfileId(uid,nickname);
  }
  await deleteDoc(lock);
}
