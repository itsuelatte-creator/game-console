import {challengeGames,challengeScore,outcome,validChallengeId} from "./model.mjs";

const path=location.pathname.split("/").filter(Boolean);
const game=path.at(-1)==="index.html"?path.at(-2):path.at(-1);
const id=new URLSearchParams(location.search).get("challenge");
const target=validChallengeId(id)
  ? import("./data.js").then(({readChallenge})=>readChallenge(id)).then(entry=>entry?.game===game&&!entry.expired?entry:null).catch(()=>null)
  : Promise.resolve(null);
const panel=document.querySelector(game==="whackamole"?"#overlayEnd":game==="reaction-test"?"#result":"#ranking");
const isOpen=()=>panel?.open||panel?.classList.contains("show");
let active;

function node(tag,text,className){
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  if(className)element.className=className;
  if(tag==="button")element.type="button";
  return element;
}
function notifyTarget(entry){
  const notice=node("p",entry
    ? entry.nickname+"님의 목표 · "+challengeScore(game,entry.score)
    : "도전장이 만료됐거나 기록을 불러올 수 없어요.","challenge-target");
  document.body.append(notice);
}
if(validChallengeId(id))void target.then(notifyTarget);

async function shareOrCopy(url,title,message,status){
  if(navigator.share){
    try {await navigator.share({title,text:message,url});return;}
    catch(error){if(error.name==="AbortError")return;}
  }
  try {
    await navigator.clipboard.writeText(message+"\n"+url);
    status.textContent="공유 링크를 복사했어요.";
  } catch {status.textContent="아래 링크를 직접 선택해 복사해 주세요.";}
}

function mountRun(run){
  if(!validChallengeId(id)||!isOpen())return;
  active?.box.remove();
  const box=node("section","","challenge-result-box");
  const heading=node("strong","친구에게 도전장 보내기","challenge-box-title");
  const comparison=node("p","","challenge-comparison");
  const status=node("p","","challenge-message");status.setAttribute("role","status");
  const button=node("button","도전 링크 만들기","challenge-share");
  const link=node("input","","challenge-copy-field");
  link.type="url";link.readOnly=true;link.hidden=true;link.setAttribute("aria-label","도전 링크");
  link.addEventListener("focus",()=>link.select());
  box.append(heading,comparison,button,status,link);
  const actions=panel.querySelector(".arcade-result-actions,#result-actions");
  if(actions)actions.before(box);else (panel.querySelector(".card,.sheet,.panel,.modal")??panel).append(box);
  const item={run,box};
  active=item;

  if(!validChallengeId(run.id)||run.score<=0){
    button.disabled=true;
    status.textContent=run.score<=0?"기록을 달성하면 도전장을 보낼 수 있어요.":"이 환경에서는 도전 링크를 만들 수 없어요.";
  }else status.textContent="이 기록을 친구에게 보낼 수 있어요.";

  void target.then(entry=>{
    if(!entry||active!==item)return;
    heading.textContent="친구의 기록에 도전한 결과";
    comparison.textContent=outcome(run.score,entry.score)+" 내 기록 "+challengeScore(game,run.score)+" · 목표 "+challengeScore(game,entry.score);
    if(!link.value)button.textContent="결과 링크 만들기";
  });

  let title, message;
  button.addEventListener("click",async()=>{
    if(button.disabled)return;
    if(link.value){await shareOrCopy(link.value,title,message,status);return;}
    button.disabled=true;
    status.textContent="기록을 확인하고 공유 링크를 만들고 있어요.";
    let step="score";
    try {
      const [{getPlayer},{saveScore},entry]=await Promise.all([
        import("../js/auth.js"),import("../js/ranking.js?v=guest-console"),target
      ]);
      const player=await getPlayer();
      if(!player){status.textContent="홈에서 게임 ID를 등록한 뒤 다시 플레이해 주세요.";return;}
      if(!item.saved){
        const saved=await saveScore(game,run.score,run.id);
        if(saved.excluded){status.textContent="관리자 테스트 기록은 도전장에 사용할 수 없어요.";return;}
        item.saved=true;
      }
      step="link";
      const {publishChallenge}=await import("./data.js");
      const url=await publishChallenge(game,run,player,entry?.id);
      if(active!==item)return;
      title=entry?"친구의 도전 결과":"친구 도전장";
      const record=challengeScore(game,run.score);
      message=entry
        ? player.nickname+"님이 "+challengeGames[game]+"에서 "+record+"을 기록했어요."
        : player.nickname+"님의 "+challengeGames[game]+" "+record+" 기록에 도전해 보세요!";
      link.value=url;link.hidden=false;
      button.textContent=entry?"결과 보내기":"도전장 공유";
      status.textContent="링크가 준비됐어요. 버튼을 다시 누르면 공유하거나 복사할 수 있어요.";
    } catch(error){
      status.textContent=error?.code==="permission-denied"
        ? step==="score"?"기록을 확인할 수 없어요. 게임 ID와 랭킹 저장 상태를 확인해 주세요.":"도전장 저장 권한이 없어요. 관리자에게 Firestore 규칙 확인을 요청해 주세요."
        : "공유 링크를 만들지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.";
    } finally {button.disabled=false;}
  });
}

window.addEventListener("arcade-challenge-run",event=>mountRun(event.detail));
window.addEventListener("arcade-challenge-saved",event=>{
  if(active?.run.id===event.detail.id)active.saved=true;
});
if(panel)new MutationObserver(()=>{
  if(!isOpen()){active?.box.remove();active=undefined;}
}).observe(panel,{attributes:true,attributeFilter:["open","class","hidden"]});
