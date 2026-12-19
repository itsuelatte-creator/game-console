import { kartRankingId } from "./kart-race.mjs";
import { freezeTimeRankingId } from "./christmas-edition.mjs?v=rank-play-ties";
import { santaSprintRankingId } from "./santa-sprint.mjs";
import "../js/game-controls.js?v=result-medals";
import { penaltyKick } from "./penalty-kick.js?v=direct-aim";
import { santaDrop, arcadeBasketball } from "./season-arcade.js?v=rapid-delivery";
import { archery, colorBubbles } from "./aim-games.js?v=separate-aim";
import { sevenSeconds, driving, findGorilla } from "./new-games.js?v=driving-input";
import { mountChallengeShare } from "../challenge/share.js?v=chimney-santa";
import { quickGames } from "./quick-game-catalog.mjs";
import { christmasGameIds, catalog, miniScoreText } from "./catalog.mjs?v=kart-dash";
import { pairs, merge } from "./puzzles.js?v=admin-practice";
import { mazeGame } from "./maze-game.js";
import { mazeSeasonRanking } from "./maze-season.mjs";
import { targetGame, reaction, rps } from "./arcade.js?v=dec07";

import { giftDelivery, santaTower, snowballStorm, freezeSanta, santaGiftTrain } from "./christmas-edition.mjs?v=one-reindeer";
const gameId=document.body.dataset.game;
const game=catalog[gameId];
const el=id=>document.getElementById(id);
const node=(tag,text="",className="")=>{
  const item=document.createElement(tag);item.textContent=text;if(className)item.className=className;
  if(tag==="button")item.type="button";
  return item;
};
const intro=el("intro"), play=el("play"), dialog=el("result");
const header=el("play-title"), board=el("board"), hud=el("hud"), controls=el("controls"), feedback=el("feedback");
const boardHeading=el("rank-intro"), boardResult=el("rank-result");
let session, run, audio;
const rankingId=gameId==="traffic-start"?kartRankingId:gameId==="freeze-santa"?freezeTimeRankingId:gameId==="christmas-santa"?santaSprintRankingId:gameId==="lights-maze"?mazeSeasonRanking:gameId==="light-reflection"?"light-reflection-season-2":gameId;
function addLikes(container){
  void import("../js/game-like-button.js?v=glass-result").then(({mountLikeButton})=>mountLikeButton(gameId,container,{intro:true})).catch(()=>{
    const unavailable=node("button","좋아요","mini-button");unavailable.disabled=true;
    unavailable.title="좋아요 서비스를 불러오지 못했어요.";
    container.append(unavailable);
  });
}
async function showRanking(container,id){
  const version=Number(container.dataset.request??0)+1;
  container.dataset.request=version;
  try{
    const {makeRankingPanel}=await import("../js/arcade-ranking-panel.js?v=kart-dash");
    if(Number(container.dataset.request)!==version)return;
    const view=makeRankingPanel(id);
    container.replaceChildren(view.panel);
    if(gameId==="santa-belly"&&container===boardHeading){
      const lifetime=new AbortController();
      window.addEventListener("pagehide",()=>lifetime.abort(),{once:true});
      await view.watch(lifetime.signal);
    }else await view.refresh();
  }catch{
    if(Number(container.dataset.request)===version)container.textContent="랭킹에 연결하지 못했어요.";
  }
}
function loadIntroServices() {
  addLikes(el("intro-like"));
  if(gameId!=="daily-tarot"){
    addLikes(el("result-like"));
    void showRanking(boardHeading,rankingId);
  }
}
const quickGame = Object.hasOwn(quickGames,gameId);
let gameAvailable = !quickGame && !christmasGameIds.includes(gameId);
let checkingAccess = false;
async function checkGameAccess() {
  if (checkingAccess) return;
  checkingAccess = true;
  const launch = el("start");
  const status = el("launch-status");
  launch.disabled = true;
  status.textContent = "게임 공개 상태를 확인하고 있어요.";
  let unpublished = false;
  const publicAccess = import("../js/public-game-visibility.js?v=christmas-edition")
    .then(({readPublicGameVisibility}) => readPublicGameVisibility(AbortSignal.timeout(8000)))
    .then(flags => {
      unpublished = flags.get(gameId) !== true;
      return !unpublished;
    });
  const adminAccess = import("../js/admin-auth.js").then(async ({getAdmin}) => Boolean(await getAdmin()));
  let timeout;
  try {
    await Promise.race([
      Promise.any([publicAccess,adminAccess].map(check => check.then(allowed => {
        if (!allowed) throw new Error("Access not granted");
      }))),
      new Promise((_,reject) => { timeout=setTimeout(() => reject(new Error("Access check timed out")),8500); })
    ]);
    gameAvailable = true;
    status.textContent = "";
    loadIntroServices();
    void import("../js/record-play-entry.js?v=christmas-edition").catch(console.warn);
  } catch {
    status.textContent = unpublished
      ? "아직 공개 전인 게임이에요. 관리자 계정이라면 다시 확인해 주세요."
      : "공개 상태를 확인하지 못했어요. 게임하기를 눌러 다시 시도해 주세요.";
  } finally {
    clearTimeout(timeout);
    checkingAccess = false;
    launch.disabled = false;
  }
}
if (gameAvailable) loadIntroServices();
else void checkGameAccess();
import { optics } from "./optics.js";

const executors={"santa-gift-delivery":giftDelivery,"santa-tower":santaTower,"santa-snowball-storm":snowballStorm,"freeze-santa":freezeSanta,"santa-gift-train":santaGiftTrain,"penalty-kick":penaltyKick,"christmas-santa":santaDrop,"arcade-basketball":arcadeBasketball,archery,"color-bubbles":colorBubbles,"seven-seconds":sevenSeconds,"driving":driving,"find-gorilla":findGorilla,"light-reflection":optics,"sweet-target":targetGame,"number-merge":merge,"tile-pairs":pairs,"lights-maze":mazeGame,"reaction-test":reaction,"rps-streak":rps};
async function start(){
  if(!gameAvailable){
    await checkGameAccess();
    if(!gameAvailable)return;
  }
  session?.abort();
  if(dialog.open)dialog.close();
  el("launch-status").textContent="";intro.hidden=true;play.hidden=false;
  el("play-home").hidden=false;
  (header.querySelector("[data-play-title-text]") ?? header).textContent=header.dataset.displayTitle??game.name;
  const controller=new AbortController();session=controller;
  board.className="mini-board";board.removeAttribute("style");board.removeAttribute("tabindex");
  board.replaceChildren();hud.replaceChildren();controls.replaceChildren();feedback.textContent="";
  try{const Engine=window.AudioContext||window.webkitAudioContext;if(Engine){audio??=new Engine();void audio.resume().catch(()=>{});}}catch{}
  const ui=createUI(controller);
  if(gameId==="number-merge"){
    ui.adminPractice=await import("../js/admin-auth.js?v=admin-practice").then(({hasAdminSession})=>hasAdminSession()).catch(()=>true);
    if(controller.signal.aborted)return;
  }
  if(gameId==="daily-tarot")void import("./tarot.js?v=friend-share").then(({tarot})=>{if(!controller.signal.aborted)return tarot(ui);}).catch(()=>ui.message("카드를 불러오지 못했어요."));
  else {
    try {
      if (quickGame) {
        ui.difficulty = Number(el("quick-difficulty")?.value ?? 0);
        const {quickExecutors} = await import("./quick-games.mjs?v=raised-tower");
        if (!controller.signal.aborted) {
          board.classList.add("quick-board");
          quickExecutors[gameId](ui);
        }
      } else executors[gameId](ui);
    }
    catch(error) {
      console.error(gameId+" 실행 오류",error);
      controller.abort();play.hidden=true;intro.hidden=false;el("play-home").hidden=true;
      el("launch-status").textContent="게임을 시작하지 못했어요. 새로고침 후 다시 시도해 주세요.";
    }
  }
}

function createUI(controller){
  const signal=controller.signal;
  let hudText;
  return {
    node,board,signal,
    async personalBest(){
      const {getMyBest}=await import("../js/ranking.js?v=kart-100m");
      return getMyBest(rankingId);
    },
    async personalRanking(){
      const {getMyBest,getMyRank}=await import("../js/ranking.js?v=kart-100m");
      const [best,rank]=await Promise.all([getMyBest(rankingId),getMyRank(rankingId)]);
      return {best,rank};
    },
    hud(...pairs) {
      const encoded=JSON.stringify(pairs);
      if(encoded===hudText)return;
      hudText=encoded;
      if(hud.children.length!==pairs.length)hud.replaceChildren(...pairs.map(()=>{const span=node("span");span.append(node("small"),node("strong"));return span;}));
      pairs.forEach(([label,value],index)=>{
        const element=hud.children[index];
        if(element.firstChild.dataset.label!==label){
          element.firstChild.dataset.label=label;element.firstChild.textContent=label;
        }
        const text=String(value);
        if(element.lastChild.dataset.raw!==text){element.lastChild.dataset.raw=text;element.lastChild.textContent=text;}
      });
    },
    message(text){feedback.textContent=text;},
    control(label,handler){const b=node("button",label,"mini-button");b.onclick=handler;controls.append(b);return b;},
    later(delay,handler){const id=setTimeout(()=>{if(!signal.aborted)handler();},delay);signal.addEventListener("abort",()=>clearTimeout(id),{once:true});},
    loop(handler){
      let id;
      const tick=now=>{if(signal.aborted)return;handler(now);if(!signal.aborted)id=requestAnimationFrame(tick);};
      id=requestAnimationFrame(tick);signal.addEventListener("abort",()=>cancelAnimationFrame(id),{once:true});
    },
    directions(handler){
      let touch=null;
      board.addEventListener("pointerdown",event=>{if(event.isPrimary&&event.button===0)touch={id:event.pointerId,x:event.clientX,y:event.clientY};},{signal});
      let swallowClick=false;
      board.addEventListener("pointerup",event=>{
        if(!touch||touch.id!==event.pointerId)return;
        const dx=event.clientX-touch.x,dy=event.clientY-touch.y;touch=null;
        if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
        swallowClick=true;
        handler(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));
        setTimeout(()=>{swallowClick=false;},0);
      },{signal});
      board.addEventListener("click",event=>{if(swallowClick){event.preventDefault();event.stopImmediatePropagation();}},{capture:true,signal});
      board.addEventListener("pointercancel",()=>{touch=null;},{signal});
      document.addEventListener("keydown",event=>{
        const direction={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"}[event.key];
        if(direction){event.preventDefault();handler(direction);}
      },{signal});
    },
    pulse(hz){
      if(!audio||audio.state!=="running")return;
      const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
      oscillator.frequency.value=hz; oscillator.type="sine";
      gain.gain.setValueAtTime(.065,now);gain.gain.exponentialRampToValueAtTime(.001,now+.14);
      oscillator.connect(gain).connect(audio.destination);oscillator.start(now);oscillator.stop(now+.14);
    },
    end(score,text,id,preview){
      if(signal.aborted)return;
      controller.abort();showResult(score,text,id,this.adminPractice,preview);
    },
    share:shareText,image:saveImage
  };
}

function showResult(score,text,id=crypto.randomUUID(),adminPractice=false,preview){
  mountChallengeShare(el("result-actions"),gameId,{record:()=>run?.score>0?miniScoreText(rankingId,run.score):""});
  run={ score,text,id,game:rankingId };
  dialog.dataset.rankGame=rankingId;
  dialog.dataset.rankRun=id;
  dialog.querySelector(".arcade-medal-burst")?.remove();
  el("result-text").textContent=text;
  const figure=el("quick-result-preview");
  if (figure) {
    figure.hidden=!preview;
    if (preview) figure.src=preview;
    else figure.removeAttribute("src");
  }
  const scoreParts=miniScoreText(rankingId,score).split(" · ");
  el("finish-score").textContent=gameId==="seven-seconds"?(text.match(/^최고 기록 ([0-9.]+초)/)?.[1]??"—"):rankingId===mazeSeasonRanking ? (scoreParts[1] ?? "—") : scoreParts[0];
  const stage=text.match(/(?:라운드|단계)\s*(\d+)|([\d,]+)단계/);
  el("finish-stage").textContent=stage ? (stage[1] ?? stage[2])+"단계" : "—";
  if(gameId==="freeze-santa")el("finish-score").textContent=text.split(" · ")[1]??"—";
  if(gameId==="santa-tower")el("finish-score").textContent=score>0?scoreParts[0]:"미완주";
  el("finish-rank").textContent="—";
  el("finish-personal").textContent="";
  el("result-status").textContent="";
  el("placement").textContent="";


  boardResult.dataset.request=Number(boardResult.dataset.request??0)+1;
  boardResult.replaceChildren();
  dialog.showModal();
  if(gameId==="reaction-test")window.dispatchEvent(new CustomEvent("arcade-challenge-run",{detail:run}));
  if(adminPractice){ el("result-status").textContent="관리자 플레이는 랭킹에 저장되지 않아요.";void showRanking(boardResult,rankingId); }
  else if(score>0) void persist(run);
  else { void showRanking(boardResult,rankingId); void showPersonal(run); }
}
async function persist(entry){
el("result-status").textContent="기록을 저장하고 있어요.";
  try{
    const {saveScore,countRankingRecords}=await import("../js/ranking.js?v=kart-100m");
    const saved=await saveScore(entry.game,entry.score,entry.id);
    if(run!==entry||!dialog.open)return;
    el("result-status").textContent=saved.excluded?"관리자 플레이는 랭킹에 저장되지 않아요.":""; void showRanking(boardResult,entry.game);
    if(!saved.excluded)void showPersonal(entry);
    if(entry.game==="reaction-test" && !saved.excluded && entry.score>0)window.dispatchEvent(new CustomEvent("arcade-challenge-saved",{detail:entry}));
    if(entry.game==="reaction-test"&&!saved.excluded){
      const [ahead,total]=await Promise.all([countRankingRecords(entry.game,entry.score+1),countRankingRecords(entry.game,1)]);
      if(run===entry&&dialog.open&&total>0)el("placement").textContent="등록 기록 "+total+"건 중 상위 "+Math.ceil(100*(ahead+1)/total)+"%";
    }
  } catch{
    if(run!==entry||!dialog.open)return;
    el("result-status").textContent="기록 저장 또는 순위 확인에 실패했어요.";
    void showRanking(boardResult,entry.game);
  }
}
async function showPersonal(entry) {
  try {
    if(gameId==="freeze-santa")return;
    const { getMyBest, getMyRank } = await import("../js/ranking.js?v=kart-100m");
    const [best,rank] = await Promise.all([getMyBest(entry.game),getMyRank(entry.game)]);
    if(run===entry && dialog.open && rank!==null)
      el("finish-personal").textContent=gameId==="santa-tower"
        ? "최고 기록 "+miniScoreText(entry.game,best)
        : "내 최고 기록 "+miniScoreText(entry.game,best)+" · 내 순위 "+rank+"위";
  } catch {}
}
async function shareText(title,text){
  const url=new URL("./",location.href).href;
  if(navigator.share){
    try{await navigator.share({title,text,url});return true;}
    catch(error){if(error.name==="AbortError")return false;}
  }
  try{
    await navigator.clipboard.writeText(text+"\n"+url);
    feedback.textContent="기록과 게임 링크를 복사했어요.";
    return true;
  }catch{
    window.prompt("공유할 링크",url);return false;
  }
}
function saveImage(title,text){
  const canvas=node("canvas");canvas.width=930;canvas.height=590;
  const ctx=canvas.getContext("2d");if(!ctx)return;
  const fill=ctx.createLinearGradient(0,0,930,590);
  fill.addColorStop(0,"#442752");fill.addColorStop(1,"#111328");
  ctx.fillStyle=fill;ctx.fillRect(0,0,930,590);
  ctx.strokeStyle="#f9d285";ctx.strokeRect(28,28,874,534);
  ctx.font="bold 48px system-ui";ctx.fillStyle="#ffe5a6";ctx.fillText(title,63,127,790);
  ctx.fillStyle="#f4eafc";ctx.font="31px system-ui";
  let line="",y=215;
  for(const word of text.split(" ")){
    if(ctx.measureText(line+" "+word).width>800&&line){ctx.fillText(line,63,y);line=word;y+=44;}
    else line=(line+" "+word).trim();
  }
  ctx.fillText(line,63,y,800);
  ctx.fillStyle="#d8c5ed";ctx.font="24px system-ui";ctx.fillText("달콤한 오락실",63,535);
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download=gameId+"-result.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  },"image/png");
}
el("start").onclick=start;
el("restart").onclick=start;
window.addEventListener("arcade-run-rank",event=>{
  if(dialog.open&&event.detail.gameId===run?.game&&event.detail.runId===run.id)el("finish-rank").textContent=event.detail.rank+"위";
});
dialog.addEventListener("close",()=>{
  if(session?.signal.aborted){play.hidden=true;intro.hidden=false;el("play-home").hidden=true;if(gameId!=="daily-tarot")void showRanking(boardHeading,rankingId);}
});




