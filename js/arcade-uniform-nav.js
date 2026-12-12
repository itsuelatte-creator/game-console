import { mountChallengeShare } from "../challenge/share.js";
import { mountLikeButton } from "./game-like-button.js?v=glass-result";

const games = {
  galaga: ["추억의 갤러그","비행기를 좌우로 움직이며 적을 맞히세요. PC는 방향키와 스페이스바, 휴대폰은 드래그와 자동 발사를 사용해요."],
  whackamole: ["두더지를 잡아라","튀어나오는 두더지를 빠르게 눌러 점수를 모으세요. 폭탄은 피하고 연속으로 맞혀 콤보를 쌓으세요."],
  snake: ["스네이크","방향키나 화면 조이스틱으로 이동하고 먹이를 모으세요. 상대의 몸과 위험물에 닿지 않도록 조심하세요."],
  pinball: ["핀볼","공을 발사한 다음 좌우 플리퍼로 받아치세요. 범퍼와 타깃을 맞히면 점수가 올라가요."],
  colorbottles: ["컬러병 맞추기","병 하나를 선택해 빈 병이나 맨 위 색이 같은 병에 부으세요. 병마다 한 가지 색만 남기면 클리어예요."],
  minesweeper: ["지뢰찾기","숫자가 가리키는 주변 지뢰 수를 보고 안전한 칸을 모두 여세요. 의심되는 칸은 깃발로 표시할 수 있어요."],
  "zodiac-run": ["장애물 달리기","캐릭터를 고르고 스페이스바나 화면을 눌러 점프하세요. 길게 누르면 더 높게 뛰어요."],
  "brick-breaker": ["벽돌깨기","게임판을 누르면 공이 발사돼요. 받침대를 움직여 공을 받아치고 벽돌을 모두 깨세요."],
  "card-memory": ["기억력 챌린지","카드의 위치를 외우세요. 카드가 뒤집힌 뒤 공개되는 문제에 맞는 카드만 고르세요."],
  "number-baseball": ["숫자 야구","서로 다른 숫자 세 개를 맞히세요. 위치까지 같으면 스트라이크, 숫자만 있으면 볼이에요."],
  "thread-puzzle": ["실타래 풀기","실 끝을 빈 구멍으로 옮겨 교차를 없애세요. 18단계 동안 제한 시간이 30초에서 18초로 줄어들어요."],
  "color-path": ["색길 채우기","색 블록에서 상하좌우로 길을 늘려 모든 칸을 채우세요. 다른 색의 길과 겹칠 수 없어요."],
  sudoku: ["스도쿠","가로줄·세로줄·3×3 구역에 1부터 9까지 한 번씩 들어가도록 빈칸을 채우세요. 후보 숫자는 메모할 수 있어요."],
  "one-stroke": ["별빛 한붓그리기","연결된 별을 따라 도형의 모든 선을 밝히세요. 화살표나 ×2 표시가 있는 선은 해당 규칙을 따라야 해요."],
  "blank-path": ["빈칸 채우기","빛나는 시작점에서 상하좌우로 이어 모든 빈칸을 한 번씩 지나가세요. 단계마다 10초가 주어져요."]
};

const startSelectors = {
  galaga:"#startBtn", whackamole:"#btnStart", snake:"#overlayStartBtn", pinball:"#launch",
  colorbottles:"#start-game", minesweeper:"#restart", "zodiac-run":"#startBtn",
  "brick-breaker":"#launch", "card-memory":"#action"
};
const unusedLabels = /^(시작|바로 시작|정지|일시정지|전체화면|전체화면 종료|사운드(?:\s+(?:ON|OFF))?|랭킹(?:\s*보기)?|게임방법|점수판\s*보기)$/i;
const unusedIds = [
  "hudRankBtn","btnRank","show-ranking","show-rank","showRunRank","startRankBtn",
  "rankBtn","rank","btnFullscreen","fullscreenBtn","pauseBtn","soundBtn","soundToggleBtn",
  "toggleSound","btnHow","overlayHowBtn","endRankBtn","btnEndRank"
];

export function installGameNavigation(gameId, options = {}) {
  const [title,description]=games[gameId];
  const clock=window.arcadeClock;
  const select=selector=>document.querySelector(selector);
  const byId=id=>id&&document.getElementById(id);
  const make=(tag,label,action)=>{
    const node=document.createElement(tag);
    node.className="arcade-standard";
    node.textContent=label;
    if(tag==="a")node.href="../";
    else {node.type="button";node.addEventListener("click",action);}
    return node;
  };
  function stopGameEvents(node){
    for(const type of ["pointerdown","pointerup","mousedown","touchstart","click","keydown","keyup"])
      node.addEventListener(type,event=>event.stopPropagation());
  }
  const home=make("a","홈");
  home.classList.add("arcade-flow-home");
  stopGameEvents(home);
  document.body.append(home);
  document.body.classList.add("arcade-standard-flow");

  const intro=document.createElement("dialog");
  intro.className="arcade-flow-intro";
  intro.setAttribute("aria-labelledby","arcade-flow-title");
  const heading=document.createElement("h1");
  heading.id="arcade-flow-title";heading.textContent=title;
  const copy=document.createElement("p");copy.textContent=description;
  const actions=document.createElement("div");actions.className="arcade-flow-actions";
  const gameStart=()=>select(startSelectors[gameId]||"#start");
  const play=make("button","게임하기",()=>{
    intro.close();
    document.body.dataset.arcadeView="game";
    const start=gameStart();
    if(start&&!start.disabled)start.focus();
  });
  play.classList.add("arcade-start");
  actions.append(play);mountLikeButton(gameId,actions,{intro:true});
  const introHome=make("a","");
  introHome.setAttribute("aria-label","이전");
  introHome.title="이전";
  introHome.className="arcade-flow-intro-home arcade-back";
  const ranks=document.createElement("div");
  ranks.className="arcade-flow-ranks";
  intro.append(introHome,heading,copy,actions,ranks);
  intro.addEventListener("cancel",event=>event.preventDefault());
  stopGameEvents(intro);
  document.body.append(intro);
  document.body.dataset.arcadeView="intro";
  intro.showModal();
  void import("./arcade-ranking-panel.js?v=guest-console").then(({makeRankingPanel})=>{
    const ranking=makeRankingPanel(gameId);
    ranks.append(ranking.panel);
    return ranking.refresh();
  }).catch(()=>{ranks.textContent="랭킹을 불러오지 못했어요.";});

  function restart(){
    clock?.resume();
    if(options.restartEvent)document.dispatchEvent(new Event("arcade-restart"));
    else byId(options.restart)?.click();
  }
  function addResultActions(panel,config){
    const anchor=config.anchor?panel.querySelector(config.anchor):panel.querySelector('form[method="dialog"]');
    if(!anchor||panel.querySelector(".arcade-result-actions"))return;
    const row=document.createElement("div");row.className="arcade-result-actions";
    const originalClose=byId(config.close);
    const originalRestart=anchor.matches("button") ? anchor : anchor.querySelector("[data-arcade-restart]");
    const close=()=>{
      if(panel.tagName==="DIALOG")panel.close();
      else if(originalClose)originalClose.click();
      else document.dispatchEvent(new Event(config.closeEvent||"arcade-result-close"));
    };
    row.append(make("button","재시작",()=>{
      if(originalRestart){clock?.resume();originalRestart.click();}
      else if(config.restartByClose){close();restart();}
      else { if(panel.tagName==="DIALOG")panel.close(); restart(); }
    }));
    const end=panel.id==="gameOverOverlay"||panel.id==="overlayEnd";
    const endHome=make("a","홈");endHome.classList.add("arcade-result-home");
    mountLikeButton(gameId,row,{intro:true});row.append(endHome);
    if(!(end&&gameId==="zodiac-run")){
      const button=make("button","닫기",close);
      button.classList.add("arcade-result-close");
      row.append(button);
    }
    stopGameEvents(row);
    anchor.after(row);anchor.classList.add("arcade-original-control");
    if(originalClose)originalClose.classList.add("arcade-original-control");
  }
  const resultFields={galaga:["#scoreEl","#stageEl"],whackamole:["#endScore","#endStage"],snake:["#scoreValue","#snake-stage"],pinball:["#score"],colorbottles:[],minesweeper:[],"zodiac-run":["#score","#runStage"],"brick-breaker":["#score","#stage"],"card-memory":["#score","#round"]};
  const resultTextSelector="#result,#gameOverText,#resultText,#rank-result,#color-result,#pinball-result";
  let awardedRank=null;
  window.addEventListener("arcade-run-rank",event=>{
    if(event.detail.gameId!==(gameId==="snake"?"snake-points":gameId)||document.body.dataset.arcadePhase!=="result")return;
    awardedRank=event.detail.rank;
    for(const node of document.querySelectorAll(".arcade-finish-rank"))node.textContent=awardedRank+"위";
  });
  function resultStyle(panel,enabled){
    panel.classList.toggle("arcade-unified-result",enabled);
    if(!enabled)return;
    const content=panel.querySelector(":scope > .card,:scope > .sheet,:scope > .panel,:scope > .modal")??panel;
    content.classList.add("arcade-brick-result-shell");
    if(content.querySelector(":scope > .arcade-finish-summary"))return;
    const original=panel.querySelector(resultTextSelector);
    const raw=original?.textContent.trim()??"";
    const fields=resultFields[gameId]??[];
    const number=selector=>selector?select(selector)?.textContent.trim().match(/[\d,]+/)?.[0]:null;
    const scoreMatch=raw.match(/([\d,]+(?:\.\d+)?)\s*(점|초)/);
    const score=number(fields[0]);
    const completed=raw.match(/([\d,]+)단계\s*(?:클리어|도달)/)?.[1]??number(fields[1])??raw.match(/([\d,]+)단계/)?.[1];
    const box=document.createElement("section");box.className="arcade-finish-summary";
    const heading=document.createElement("h2");heading.textContent="게임 종료";
    const summary=document.createElement("dl");
    const facts=[[score!==undefined&&score!==null||scoreMatch?.[2]==="점"?"최종 점수":"최종 기록",score!==undefined&&score!==null?score+"점":scoreMatch?scoreMatch[1]+scoreMatch[2]:completed?completed+"단계":raw||"—"],["도달 단계",completed?completed+"단계":"—"],["달성 순위",awardedRank?awardedRank+"위":"—"]];
    facts.forEach(([label,value],i)=>{const row=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=label;dd.textContent=value;if(i===2)dd.className="arcade-finish-rank";row.append(dt,dd);summary.append(row);});
    box.append(heading,summary);
    for(const old of content.querySelectorAll(":scope > h1,:scope > h2,:scope > .eyebrow,:scope > .head,:scope > .sub"))old.classList.add("arcade-native-result-part");
    original?.classList.add("arcade-native-result-part");
    content.prepend(box);
    for(const list of panel.querySelectorAll("ol,.rank-list,.rankList,.rank-rows")){
      const personal = list.parentElement.querySelector(":scope > p[id*=personal],:scope > p[id*=Personal]");
      if(personal && (personal.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING))list.after(personal);
      list.tabIndex=0;list.setAttribute("aria-label","랭킹 최대 10개. 아래로 스크롤해 더 볼 수 있어요.");
    }
  }
  function sync(){
    const ending=document.body.dataset.arcadePhase==="result";
    if(!ending){awardedRank=null;for(const node of document.querySelectorAll(".arcade-finish-summary"))node.remove();}
    for(const config of options.results??[]){
      const panel=select(config.panel);
      if(panel){
        addResultActions(panel,config);resultStyle(panel,ending);
        const actions=panel.querySelector(".arcade-result-actions");
        if(ending)mountChallengeShare(actions,gameId,{record:()=>panel.querySelector(".arcade-finish-summary dd")?.textContent});
        else for(const node of actions?.querySelectorAll(".friend-challenge,.friend-challenge-status")??[])node.remove();
      }
    }
    const start=gameStart();
    if(start)start.classList.add("arcade-flow-start");
    for(const id of unusedIds)byId(id)?.classList.add("arcade-flow-unused");
    for(const button of document.querySelectorAll('button,[role="button"]')){
      if(button!==start&&!button.closest("dialog,.arcade-result-actions")&&unusedLabels.test(button.textContent.trim()))
        button.classList.add("arcade-flow-unused");
    }
  }
  let listDrag=null;
  document.addEventListener("pointerdown",event=>{
    if(event.pointerType!=="mouse"||event.button!==0)return;
    const list=event.target.closest?.(".arcade-unified-result :is(ol,.rank-list,.rankList,.rank-rows)");
    if(!list||list.scrollHeight<=list.clientHeight)return;
    listDrag={id:event.pointerId,list,y:event.clientY,top:list.scrollTop};
  });
  document.addEventListener("pointermove",event=>{
    if(listDrag?.id!==event.pointerId||!event.buttons)return;
    listDrag.list.scrollTop=listDrag.top+listDrag.y-event.clientY;
    if(event.cancelable)event.preventDefault();
  },{passive:false});
  for(const name of ["pointerup","pointercancel"])window.addEventListener(name,event=>{if(listDrag?.id===event.pointerId)listDrag=null;});
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:["data-arcade-phase"]});
  if(options.dynamicPanel){
    const panel=select(options.dynamicPanel);
    if(panel)observer.observe(panel,{childList:true});
  }
  sync();
}







