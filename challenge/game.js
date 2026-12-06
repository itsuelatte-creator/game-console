import {challengeGames,challengeScore,outcome,validChallengeId} from "./model.mjs";

const slug=location.pathname.split("/").filter(Boolean).at(-1);
const game=slug==="index.html"?location.pathname.split("/").filter(Boolean).at(-2):slug;
const id=new URLSearchParams(location.search).get("challenge");
const target = validChallengeId(id) ? import("./data.js").then(({readChallenge})=>readChallenge(id)).then(entry=>entry?.game===game&&!entry.expired?entry:null).catch(()=>null) : Promise.resolve(null);
const popup=()=>document.querySelector(game==="whackamole"?"#overlayEnd":game==="reaction-test"?"#result":"#ranking");
const isOpen=panel=>panel.open||panel.classList.contains("show");
function notice(text){
  const p=document.createElement("p");p.className="challenge-target";p.textContent=text;
  document.body.append(p);
}
if(validChallengeId(id))void target.then(entry=>notice(entry
  ? entry.nickname+"님의 도전 기록 · "+challengeScore(game,entry.score)
  : "도전장이 만료됐거나 기록을 불러올 수 없어요."));

async function sendLink(url,title,text,status){
  if(navigator.share){
    try {await navigator.share({title,text,url});return;}
    catch(error){if(error.name==="AbortError")return;}
  }
  try {await navigator.clipboard.writeText(text+"\n"+url);status.textContent="공유 링크를 복사했어요.";}
  catch {window.prompt("공유 링크",url);}
}

window.addEventListener("arcade-challenge-run",event=>{
  const run=event.detail, panel=popup();
  if(!panel||!isOpen(panel)||!validChallengeId(run.id)||run.score<=0)return;
  panel.querySelector(".challenge-result-box")?.remove();
  const box=document.createElement("div"), status=document.createElement("p"), button=document.createElement("button");
  box.className="challenge-result-box";status.setAttribute("role","status");
  button.className="challenge-share";button.type="button";button.textContent="친구에게 도전장 보내기";
  box.append(button,status);
  const actions=panel.querySelector(".arcade-result-actions,#result-actions");
  (actions ?? panel.lastElementChild).before(box);
  let destination;
  void target.then(entry=>{
    if(!entry||!box.isConnected)return;
    const comparison=document.createElement("p");
    comparison.textContent=outcome(run.score,entry.score)+" 내 기록 "+challengeScore(game,run.score)+" · 목표 "+challengeScore(game,entry.score);
    box.prepend(comparison);button.textContent="결과 보내기";
  });
  button.addEventListener("click", async ()=>{
    if(button.disabled)return;
    button.disabled=true;status.textContent="";
    try{
      const entry=await target;
      if(!destination){
        const [{publishChallenge},{getPlayer}]=await Promise.all([import("./data.js"),import("../js/auth.js")]);
        const player=await getPlayer();
        if(!player)throw new Error("Missing game ID");
        destination=await publishChallenge(game,run,player,entry?.id);
      }
      const title=entry?"친구의 도전 결과":"친구 도전장";
      const message=challengeGames[game]+" · "+challengeScore(game,run.score)+(entry?" 기록으로 답장을 보냈어요.":" 기록에 도전해 보세요!");
      await sendLink(destination,title,message,status);
    } catch {status.textContent="공유 링크를 만들지 못했어요. 다시 시도해 주세요.";}
    finally {button.disabled=false;}
  });
});

const resultPanel=popup();
if(resultPanel){
  const clear=()=>{if(!isOpen(resultPanel))resultPanel.querySelector(".challenge-result-box")?.remove();};
  const observer=new MutationObserver(clear);
  observer.observe(resultPanel,{attributes:true,attributeFilter:["open","class","hidden"]});
}
