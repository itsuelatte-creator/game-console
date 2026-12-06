import { db } from "../js/firebase-config.js";
import {doc,getDoc,setDoc,serverTimestamp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {challengeGames,challengeLifetime,validChallengeId} from "./model.mjs";

export async function readChallenge(id) {
  if(!validChallengeId(id))return null;
  const snapshot=await getDoc(doc(db,"arcadeChallenges",id));
  if(!snapshot.exists())return null;
  const data=snapshot.data();
  if(!Object.hasOwn(challengeGames,data.game) || !data.createdAt?.toMillis)return null;
  return {...data,id,expired:Date.now()>=data.createdAt.toMillis()+challengeLifetime};
}

export async function publishChallenge(game,run,player,parent) {
  const ref=doc(db,"arcadeChallenges",run.id);
  const payload={game,nickname:player.nickname,score:run.score,parent:parent??"",createdAt:serverTimestamp()};
  try {
    await setDoc(ref,payload);
  } catch(error) {
    const old=await readChallenge(run.id).catch(()=>null);
    if(!old || old.expired || old.game!==game || old.nickname!==player.nickname || old.score!==run.score || old.parent!==payload.parent)throw error;
  }
  return new URL("../challenge/?id="+run.id,import.meta.url).href;
}
