import { createPuzzle, intersections, suggestedMove } from "./thread-puzzle.js";
import { installGameNavigation } from "./arcade-uniform-nav.js";

const $ = id => document.getElementById(id);
const gameId = "thread-puzzle", stages = 24, stride = 10000;
const board = $("board"), ranking = $("ranking");
const colors = ["#be6655","#378579","#be8d2c","#6e60a2","#3979aa","#ae547c","#617d42","#ad6631"];
let stage=1, puzzle, pins, points, history, selected, pointer, marked, moves=0, cleared=false;
let rankRequest=0, saving=false;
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
    const a=position(i), b=position(i+1), color=colors[i/2];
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
      svg("circle",{r:pin<0?6:10,class:"marker lift",fill:pin<0?"#623e2b":colors[Math.floor(pin/2)]}));
    if(pin>=0) group.append(svg("circle",{cx:-2,cy:-3,r:2.5,fill:"#fff9e8",opacity:.67}));
    holes.append(group);
  });
  drawRopes();
  $("stage").textContent=stage+" / "+stages;
  $("moves").textContent=moves;
  $("crossings").textContent=intersections(pins,puzzle.holes).count;
  $("undo").disabled=!history.length||cleared;
  $("hint").disabled=cleared;
  $("next").hidden=!cleared||stage===stages;
  if(focus!==undefined)holes.children[focus]?.focus();
}
function openStage() {
  document.body.dataset.arcadePhase="playing";
  puzzle=createPuzzle(stage);pins=puzzle.pins.slice();
  points=Array.from({length:puzzle.holes},(_,index)=>{
    const angle=index/puzzle.holes*2*Math.PI-Math.PI/2;
    return {x:220+Math.cos(angle)*178,y:220+Math.sin(angle)*178};
  });
  history=[];selected=-1;pointer=null;marked=null;moves=0;cleared=false;
  $("tools").hidden=false;
  $("start").hidden=true;
  $("status").textContent="실 끝을 선택하거나 끌어서 빈 구멍에 놓으세요.";
  render();
}
function move(pin,hole) {
  if(pin<0||pins.includes(hole))return;
  history.push(pins.slice());
  pins[pin]=hole;moves++;selected=-1;marked=null;
  const count=intersections(pins,puzzle.holes).count;
  cleared=count===0;
  $("status").textContent=cleared?"실타래를 다 풀었어요!":"남은 교차 "+count+"곳";
  render(hole);
  if(cleared) {
    document.body.dataset.arcadePhase="result";
    const id=globalThis.crypto?.randomUUID?.();
    if(id)pending.push({ id, score:stage*stride+stride-1-Math.min(moves,stride-1) });
    showRank(stage+"단계 클리어 · "+moves+"회 이동");
    if(id) void save();
  }
}
function selectHole(hole) {
  if(cleared||arcadeClock.paused)return;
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
  if(!hole||cleared||arcadeClock.paused||pointer)return;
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
  if(!history.length||cleared)return;
  pins=history.pop();moves++;selected=-1;marked=null;render();
  $("status").textContent="이전 배치로 되돌렸어요. 되돌리기도 이동 1회로 계산돼요.";
};
$("hint").onclick=()=>{
  marked=suggestedMove(pins,puzzle,history);
  if(!marked)return;
  selected=marked.pin;render(pins[selected]);
  $("status").textContent="선택된 실 끝을 점선이 표시된 빈 구멍으로 옮겨 보세요.";
};
$("reset").onclick=openStage;
$("start").onclick=()=>{stage=1;openStage();};
$("next").onclick=()=>{if(cleared&&stage<stages){stage++;openStage();}};

const record=score=>Math.floor(score/stride)+"단계 · "+(stride-1-score%stride)+"회";
const api=()=>import("./ranking.js?v=thread-puzzle");
async function loadRank(){
  const request=++rankRequest, current=()=>ranking.open&&rankRequest===request;
  const status=$("rank-status"), list=$("rank-list");
  list.replaceChildren();$("personal").textContent="";status.textContent="랭킹을 불러오고 있어요.";
  try{
    const ranks=await api();
    const [rows,best,rank]=await Promise.all([ranks.getRanking(gameId,10),ranks.getMyBest(gameId),ranks.getMyRank(gameId)]);
    if(!current())return;
    status.textContent=rows.length?"":"아직 클리어 기록이 없어요.";
    for(const row of rows){
      const item=document.createElement("li");
      item.textContent=row.rank+"위 · "+row.nickname+" · "+record(row.score);
      list.append(item);
    }
    $("personal").textContent=rank===null?"아직 내 기록이 없어요.":"내 최고 기록 "+record(best)+" · "+rank+"위";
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
      await ranks.saveScore(gameId,score,id);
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
ranking.addEventListener("close",()=>{if(!$("next").hidden)$("next").focus();});
installGameNavigation(gameId,{likeAnchor:"#show-rank",rankTarget:"show-rank",restart:"start",
  results:[{panel:"#ranking",restartByClose:true}]});
