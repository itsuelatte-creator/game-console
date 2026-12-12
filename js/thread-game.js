import { createPuzzle, intersections, suggestedMove } from "./thread-puzzle.js?v=tension";
import { installGameNavigation } from "./arcade-uniform-nav.js?v=friend-share";

import { threadStages as stages, threadTimeForStage, threadRankMinimum as stride, formatThreadStageScore as record, encodeThreadScore } from "./thread-score.mjs?v=tension";

const $ = id => document.getElementById(id);
const gameId = "thread-puzzle";
const rankingGame = "thread-puzzle-season-2";
const board = $("board"), ranking = $("ranking");
const colors = ["#be6655","#378579","#be8d2c","#6e60a2","#3979aa","#ae547c","#617d42","#ad6631"];
let stage=1, puzzle, pins, points, history, selected, pointer, marked, moves=0, cleared=false;
let stageStart=null, completed=0, completedAt=0, advanceAt=null;
let rankRequest=0, saving=false, hintsLeft=2;
const pending=[];

function svg(tag, attrs) {
  const element=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [name,value] of Object.entries(attrs)) element.setAttribute(name,value);
  return element;
}
function drawRopes() {
  const group=$("threads");
  group.replaceChildren();
  for(let i=0;i<pins.length;i+=2){
    const position=pin=>pointer?.pin===pin && pointer.moved?pointer.position:points[pins[pin]];
    const a=position(i), b=position(i+1), color=colors[(i/2)%colors.length];
    const line={x1:a.x,y1:a.y,x2:b.x,y2:b.y};
    const rope=svg("g",{class:"rope"});
    rope.append(svg("line",{...line,stroke:"#553c36","stroke-width":11,opacity:.32,transform:"translate(1 3)"}),
      svg("line",{...line,stroke:color,"stroke-width":8}),
      svg("line",{...line,stroke:"#fff6e6","stroke-width":3,class:"shine"}));
    group.append(rope);
  }
}
function render(focus) {
  const holes=$("holes");
  holes.replaceChildren();
  points.forEach(({x,y},hole)=>{
    const pin=pins.indexOf(hole);
    const group=svg("g",{transform:"translate("+x+" "+y+")","data-hole":hole,tabindex:0,role:"button",
      class:"hole "+(pin===selected&&pin>=0?"selected":""),
      "aria-label":pin<0?(hole+1)+"번 빈 구멍":(hole+1)+"번 구멍, "+(1+Math.floor(pin/2))+"번 실의 끝"});
    if(marked&&(hole===marked.hole||pin===marked.pin))group.setAttribute("data-hint","");
    group.append(svg("circle",{class:"halo",r:15}),svg("circle",{r:15,fill:"transparent"}),
      svg("circle",{r:pin<0?6:10,class:"marker lift",fill:pin<0?"#623e2b":colors[Math.floor(pin/2)%colors.length]}));
    if(pin>=0) group.append(svg("circle",{cx:-2,cy:-3,r:2.5,fill:"#fff9e8",opacity:.67}));
    holes.append(group);
  });
  drawRopes();
  $("stage").textContent=stage+" / "+stages;
  $("moves").textContent=moves;
  $("crossings").textContent=intersections(pins,puzzle.holes).count;
  $("undo").disabled=!history.length||cleared;
  $("hint").disabled=cleared||hintsLeft===0;
  $("hint").textContent="힌트 ("+hintsLeft+")";
  $("reset").disabled=cleared;
  if(focus!==undefined&&!ranking.open)holes.children[focus]?.focus();
}
function openStage(resetClock = true) {
  if (resetClock) stageStart=performance.now();
  document.body.dataset.arcadePhase="playing";
  puzzle=createPuzzle(stage);pins=puzzle.pins.slice();
  points=Array.from({length:puzzle.holes},(_,index)=>{
    const angle=index/puzzle.holes*2*Math.PI-Math.PI/2;
    const shapes=[[178,178,0],[180,159,.26],[158,181,-.28],[179,167,.52]];
    const [rx,ry,rotation]=shapes[Math.floor((stage-1)/2)%shapes.length];
    const x=Math.cos(angle)*rx,y=Math.sin(angle)*ry;
    return {x:220+x*Math.cos(rotation)-y*Math.sin(rotation),y:220+x*Math.sin(rotation)+y*Math.cos(rotation)};
  });
  history=[];selected=-1;pointer=null;marked=null;moves=0;cleared=false;
  $("tools").hidden=false;
  $("start").hidden=true;
  $("status").textContent="실 끝을 선택하거나 끌어서 빈 구멍에 놓으세요.";
  render();
}
function move(pin,hole) {
  const now=performance.now();
  if(!canPlay(now)||pin<0||pins.includes(hole))return;
  history.push(pins.slice());
  pins[pin]=hole;moves++;selected=-1;marked=null;
  const count=intersections(pins,puzzle.holes).count;
  cleared=count===0;
  if(cleared){
    completed=stage;completedAt+=Math.floor(now-stageStart);
    if(stage===stages)finishRun(stages+"단계 모두 클리어!");
    else {
      advanceAt=now+420;
      $("status").textContent=stage+"단계 클리어! 다음 단계로 넘어가요.";
    }
  } else $("status").textContent="남은 교차 "+count+"곳";
  render(hole);
}
function finishRun(reason){
  if(stageStart===null)return;
  stageStart=null;advanceAt=null;cleared=true;pointer=null;
  document.body.dataset.arcadePhase="result";
  $("start").hidden=false;$("start").textContent="다시 시작";
  const result=reason+" · "+(completed?completed+"단계 클리어 · "+format(completedAt):"클리어한 단계 없음");
  $("status").textContent=result;
  const id=completed&&globalThis.crypto?.randomUUID?.();
  if(id)pending.push({id,score:encodeThreadScore(completed,completedAt)});
  showRank(result);
  if(id)void save();
}
function canPlay(now=performance.now()){
  if(stageStart===null||cleared)return false;
  if(now-stageStart>=threadTimeForStage(stage)){tick(now);return false;}
  return !ranking.open;
}
function tick(now=performance.now()){
  if(stageStart===null)return;
  if(advanceAt!==null){
    if(now<advanceAt)return;
    advanceAt=null;stage++;openStage();now=performance.now();
  }
  const seconds=Math.ceil(Math.max(0,threadTimeForStage(stage)-(now-stageStart))/1000);
  $("time").textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  $("time").dataset.urgent=String(seconds<=5);
  if(!seconds){finishRun("시간 종료");render();return;}

}
function selectHole(hole) {
  if(!canPlay())return;
  const pin=pins.indexOf(hole);
  if(pin>=0){
    selected=selected===pin?-1:pin;
    marked=null;
    $("status").textContent=selected<0?"실 끝을 다시 고르세요.":"옮겨 놓을 빈 구멍을 고르세요.";
    render(hole);
  }else if(selected>=0) move(selected,hole);
}
function boardPoint(event) {
  const matrix=board.getScreenCTM();
  return new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
}
board.addEventListener("pointerdown",event=>{
  const hole=event.target.closest("[data-hole]");
  if(!hole||!canPlay()||pointer)return;
  const origin=Number(hole.dataset.hole);
  pointer={origin,pin:pins.indexOf(origin),id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  board.setPointerCapture(event.pointerId);
});
board.addEventListener("pointermove",event=>{
  if(pointer?.id!==event.pointerId||pointer.pin<0)return;
  if(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<6&&!pointer.moved)return;
  pointer.moved=true;pointer.position=boardPoint(event);drawRopes();
});
board.addEventListener("pointerup",event=>{
  if(pointer?.id!==event.pointerId)return;
  const {origin,pin,moved}=pointer;pointer=null;
  if(!moved){selectHole(origin);return;}
  const point=boardPoint(event);
  const target=points.findIndex(({x,y},hole)=>!pins.includes(hole)&&Math.hypot(x-point.x,y-point.y)<21);
  if(target>=0)move(pin,target);
  else render(origin);
});
board.addEventListener("pointercancel",()=>{pointer=null;if(points)render();});
board.addEventListener("keydown",event=>{
  const hole=event.target.closest("[data-hole]");
  if(!hole||![" ","Enter","ArrowLeft","ArrowRight"].includes(event.key))return;
  event.preventDefault();
  const index=Number(hole.dataset.hole);
  if(event.key.startsWith("Arrow"))$("holes").children[(index+(event.key==="ArrowLeft"?-1:1)+puzzle.holes)%puzzle.holes].focus();
  else selectHole(index);
});
$("undo").onclick=()=>{
  if(!canPlay()||!history.length)return;
  pins=history.pop();moves++;selected=-1;marked=null;render();
  $("status").textContent="이전 배치로 되돌렸어요. 되돌리기도 이동 1회로 계산돼요.";
};
$("hint").onclick=()=>{
  if(!hintsLeft||!canPlay())return;
  marked=suggestedMove(pins,puzzle,history);
  if(!marked)return;
  hintsLeft--;stageStart-=3000;
  if(!canPlay())return;
  selected=marked.pin;render(pins[selected]);
  $("status").textContent="선택된 실 끝을 점선이 표시된 빈 구멍으로 옮겨 보세요.";
};
$("reset").onclick=()=>{if(canPlay())openStage(false);};
$("start").onclick=()=>{
  hintsLeft=2;stage=1;completed=0;completedAt=0;advanceAt=null;
  openStage();tick();
};
setInterval(tick,80);

const format=ms=>(Math.floor(ms/10)/100).toFixed(2)+"초";

const api=()=>import("./ranking.js?v=puzzle-renewal");
async function loadRank(){
  const request=++rankRequest, current=()=>ranking.open&&rankRequest===request;
  const status=$("rank-status"), list=$("rank-list");
  list.replaceChildren();$("personal").textContent="";status.textContent="랭킹을 불러오고 있어요.";
  try{
    const ranks=await api();
    const [rows,best,rank]=await Promise.all([ranks.getRanking(rankingGame,10),ranks.getMyBest(rankingGame),ranks.getMyRank(rankingGame)]);
    if(!current())return;
    const timedRows=rows.filter(row=>row.score>=stride);
    status.textContent=timedRows.length?"":"아직 시간제 기록이 없어요.";
    for(const row of timedRows){
      const item=document.createElement("li");
      (await import("./rank-card.js?v=medal-shine")).rankCard(item, row.rank, row.nickname, record(row.score));
      list.append(item);
    }
    $("personal").textContent=rank===null||best<stride?"아직 내 시간제 기록이 없어요.":"내 최고 기록 "+record(best)+" · "+rank+"위";
  }catch{ if(current())status.textContent="랭킹에 연결하지 못했어요."; }
}
function showRank(result=""){
  $("result").textContent=result;
  if(!ranking.open)ranking.showModal();
  void loadRank();
}
async function save(){
  if(saving||!pending.length)return;
  saving=true;$("retry").hidden=true;$("save-status").textContent="기록을 저장하고 있어요.";
  try{
    const ranks=await api();
    while(pending.length){
      const {id,score}=pending[0];
      await ranks.saveScore(rankingGame,score,id);
      pending.shift();
    }
    $("save-status").textContent="기록을 저장했어요.";
    if(ranking.open)void loadRank();
  }catch(error){
    $("save-status").textContent=error?.code==="permission-denied"?"Firestore 규칙에서 실타래 풀기를 허용해 주세요.":"기록을 저장하지 못했어요.";
    $("retry").hidden=false;
  }finally{saving=false;}
}
$("retry").onclick=save;
$("show-rank").onclick=()=>showRank();
ranking.addEventListener("close",()=>{if(stageStart===null&&!$("start").hidden)$("start").focus();});
installGameNavigation(gameId,{likeAnchor:"#show-rank",rankTarget:"show-rank",restart:"start",
  results:[{panel:"#ranking",restartByClose:true}]});




