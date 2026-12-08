import { challengeGames, challengeLifetime, challengeScore, outcome } from "./model.mjs";

import { cleanRecord, shareGames } from "./share-model.mjs";
const params = new URLSearchParams(location.search);
const id = params.get("id");
const game = params.get("game");
const el = key => document.getElementById(key);
const status = el("challenge-status");
function addRecord(name,value){
  const row=document.createElement("div"), label=document.createElement("dt"), score=document.createElement("dd");
  label.textContent=name;score.textContent=value;row.append(label,score);el("challenge-records").append(row);
}
if(!id && Object.hasOwn(shareGames,game)){
  const record=cleanRecord(params.get("record"));
  el("challenge-game").textContent=shareGames[game];
  el("challenge-result").textContent="친구가 도전장을 보냈어요.";
  if(record)addRecord("친구 기록",record);
  el("challenge-start").href="../"+game+"/";
  status.textContent="";
  el("challenge-detail").hidden=false;
}else try {
  const {readChallenge}=await import("./data.js");
  const entry=await readChallenge(id);
  if(!entry)status.textContent="도전장을 찾을 수 없어요.";
  else {
    const parent=entry.parent ? await readChallenge(entry.parent).catch(()=>null) : null;
    el("challenge-title").textContent=parent?"친구의 도전 결과":"친구 도전장";
    el("challenge-game").textContent=challengeGames[entry.game];
    if(parent){
      addRecord(parent.nickname,challengeScore(parent.game,parent.score));
      el("challenge-result").textContent=entry.nickname+"님 · "+outcome(entry.score,parent.score);
    } else el("challenge-result").textContent=entry.nickname+"님의 기록에 도전해 보세요.";
    addRecord(entry.nickname,challengeScore(entry.game,entry.score));
    const start=el("challenge-start");
    if(entry.createdAt?.toMillis){
      const expiry=new Date(entry.createdAt.toMillis()+challengeLifetime);
      el("challenge-expiry").textContent="도전 가능 기간 · "+new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Seoul"}).format(expiry)+"까지";
    }
    start.href=entry.expired ? "../"+entry.game+"/" : "../?challenge="+encodeURIComponent(id)+"&game="+encodeURIComponent(entry.game);
    start.textContent=entry.expired ? "게임하기" : parent ? "재도전" : "도전 시작";
    status.textContent=entry.expired ? "이 도전장은 만료됐어요." : "";
    el("challenge-detail").hidden=false;
    if(!entry.expired)void import("../js/auth.js").then(({getPlayer})=>getPlayer()).then(player=>{
      if(player?.nickname)start.href="../"+entry.game+"/?challenge="+encodeURIComponent(id);
    }).catch(()=>{});
  }
} catch { status.textContent="도전장을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."; }
