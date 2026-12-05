import { createColorPathPuzzle, extendColorPath, colorPathHint } from "./color-path-puzzle.js";
import { installGameNavigation } from "./arcade-uniform-nav.js?v=result-actions";

const $=id=>document.getElementById(id);
// All continuous-run scores must sort above the legacy per-stage range.
const gameId="color-path", stages=25, cohort=4000000000000, stageLimit=30000;
const board=$("board"), ranking=$("ranking");
const colors=["#55e6d0","#ffc45f","#ec88e9","#83a6ff","#f88e88","#a9ef83","#d5a5ff"];
const names=["민트","노랑","분홍","파랑","산호","연두","보라"];
let stage=1, puzzle, paths=[], cells=[], active=-1, hint, pointer, history=[];
let runStart=null, completed=0, advanceAt=null, deadline=null;
let cleared=false, rankRequest=0, saving=false;
const pending=[];
const canPlay=()=>runStart!==null&&!cleared&&!arcadeClock.paused&&!ranking.open;

function render(){
  const owners=new Map(), tips=new Set();
  const east=new Set(),south=new Set();
  paths.forEach((path,color)=>{
    path.forEach((cell,index)=>{
      owners.set(cell,color);
      const previous=path[index-1];
      const distance=Math.abs(cell-previous);
      if(distance===1)east.add(Math.min(cell,previous));
      if(distance===puzzle.size)south.add(Math.min(cell,previous));
    });
    tips.add(path.at(-1));
  });
  cells.forEach((button,index)=>{
    const owner=owners.get(index);
    const seed=owner!==undefined && paths[owner][0]===index;
    button.toggleAttribute("data-owned",owner!==undefined);
    button.toggleAttribute("data-seed",seed);
    button.toggleAttribute("data-tip",active===owner&&tips.has(index));
    button.toggleAttribute("data-hint",hint?.cell===index);
    button.toggleAttribute("data-east",east.has(index));
    button.toggleAttribute("data-south",south.has(index));
    if(owner!==undefined)button.style.setProperty("--ink",colors[owner]);
    button.setAttribute("aria-label",(Math.floor(index/puzzle.size)+1)+"행 "+(index%puzzle.size+1)+"열, "+(owner===undefined?"빈칸":names[owner]+(seed?" 시작점":" 길")));
  });
  $("filled").textContent=owners.size+" / "+puzzle.openCells.length;
  $("undo").disabled=!history.length||cleared;
  $("hint").disabled=cleared;
  $("reset").disabled=cleared;
}
function openStage(resetDeadline=true){
  if(resetDeadline){deadline=arcadeClock.time()+stageLimit;$("time").textContent="30.0초";}
  puzzle=createColorPathPuzzle(stage);
  paths=puzzle.solution.map(path=>[path[0]]);
  history=[];active=-1;hint=null;pointer=null;cleared=false;
  board.style.gridTemplateColumns="repeat("+puzzle.size+",minmax(0,1fr))";
  const openCells=new Set(puzzle.openCells);
  cells=Array.from({length:puzzle.size**2},(_,index)=>{
    const button=document.createElement("button");
    button.className="cell";button.type="button";button.dataset.cell=index;
    if(!openCells.has(index)){button.disabled=true;button.classList.add("blocked");}
    for(const direction of ["east","south"]){
      const bridge=document.createElement("span");
      bridge.className="bridge "+direction;
      bridge.setAttribute("aria-hidden","true");
      button.append(bridge);
    }
    return button;
  });
  board.replaceChildren(...cells);
  $("frame").hidden=false;$("tools").hidden=false;$("start").hidden=true;
  $("stage").textContent=stage+" / "+stages;
  $("status").textContent="색 시작점이나 그 색의 길을 눌러 빈칸으로 이으세요.";
  document.body.dataset.arcadePhase="playing";
  render();
}
function choose(index, select){
  if(!canPlay()||cells[index]?.disabled)return;
  if(arcadeClock.time()>=deadline){finishRun("제한시간 종료");return;}
  const owner=paths.findIndex(path=>path.includes(index));
  if(select && owner>=0)active=owner;
  if(active<0)return;
  const before=paths.map(path=>path.slice());
  if(extendColorPath(paths,active,index,puzzle.size)){
    history.push(before);hint=null;
    if(paths.reduce((sum,path)=>sum+path.length,0)===puzzle.openCells.length){
      const now=performance.now();
      completed=stage;
      cleared=true;
      if(stage===stages)finishRun("25단계 모두 클리어!");
      else {
        advanceAt=now+450;
        $("status").textContent=stage+"단계 클리어! 다음 단계로 넘어가요.";
      }
    }
  }
  render();
}
function finishRun(reason){
  if(runStart===null)return;
  runStart=null;advanceAt=null;cleared=true;pointer=null;
  document.body.dataset.arcadePhase="result";
  $("tools").hidden=true;$("start").hidden=false;$("start").textContent="다시 시작";
  $("time").textContent="—";
  const summary=completed?completed+"단계 클리어":"클리어한 단계 없음";
  const result=reason+" · "+summary;
  $("status").textContent=result;
  const id=completed&&globalThis.crypto?.randomUUID?.();
  if(id)pending.push({id,score:cohort+completed});
  showRank(result);
  if(id)void save();
}
function tick(now=performance.now()){
  if(runStart===null)return;
  if(!cleared){
    const left=Math.max(0,deadline-arcadeClock.time());
    $("time").textContent=(Math.ceil(left/100)/10).toFixed(1)+"초";
    if(!left){finishRun("제한시간 종료");return;}
  }
  if(advanceAt!==null&&now>=advanceAt){
    advanceAt=null;stage++;openStage();
  }
}
board.addEventListener("pointerdown",event=>{
  const target=event.target.closest("[data-cell]");
  if(!target||pointer!==null||!canPlay())return;
  pointer=event.pointerId;
  board.setPointerCapture(pointer);
  choose(Number(target.dataset.cell),true);
});
board.addEventListener("pointermove",event=>{
  if(pointer!==event.pointerId)return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-cell]");
  if(target&&board.contains(target))choose(Number(target.dataset.cell),false);
});
for(const event of ["pointerup","pointercancel","lostpointercapture"]){
  board.addEventListener(event,change=>{if(pointer===change.pointerId)pointer=null;});
}
board.addEventListener("keydown",event=>{
  const index=Number(event.target.dataset.cell);
  if(!Number.isInteger(index))return;
  if(event.key==="Enter"||event.key===" "){event.preventDefault();choose(index,true);return;}
  const delta={ArrowUp:-puzzle.size,ArrowDown:puzzle.size,ArrowLeft:-1,ArrowRight:1}[event.key];
  if(delta===undefined)return;
  event.preventDefault();
  if((delta===-1&&index%puzzle.size===0)||(delta===1&&index%puzzle.size===puzzle.size-1))return;
  cells[index+delta]?.focus();
});
$("undo").onclick=()=>{if(!canPlay()||!history.length)return;paths=history.pop();hint=null;render();};
$("hint").onclick=()=>{
  if(!canPlay())return;
  hint=colorPathHint(paths,puzzle.solution);
  if(!hint)return;
  active=hint.color;
  $("status").textContent=hint.rewind?"표시된 칸까지 이 색의 길을 되돌려 보세요.":"표시된 칸으로 이 색의 길을 이어 보세요.";
  render();
};
$("reset").onclick=()=>{if(canPlay())openStage(false);};
$("start").onclick=()=>{
  stage=1;completed=0;advanceAt=null;runStart=performance.now();
  openStage();tick();
};
$("end-run").onclick=()=>finishRun("게임 종료");
setInterval(tick,80);

const record=score=>(score-cohort)+"단계";
const api=()=>import("./ranking.js?v=admin-no-rank");
async function loadRank(){
  const request=++rankRequest, current=()=>ranking.open&&request===rankRequest;
  const status=$("rank-status"), list=$("rank-list");
  list.replaceChildren();$("personal").textContent="";status.textContent="랭킹을 불러오고 있어요.";
  try{
    const ranks=await api();
    const [rows,best,rank]=await Promise.all([ranks.getRanking(gameId,10),ranks.getMyBest(gameId),ranks.getMyRank(gameId)]);
    if(!current())return;
    const continuous=rows.filter(row=>row.score>=cohort);
    status.textContent=continuous.length?"":"아직 연속 도전 기록이 없어요.";
    for(const row of continuous){
      const item=document.createElement("li");
      (await import("./rank-card.js?v=rank-columns")).rankCard(item, row.rank, row.nickname, record(row.score));
      list.append(item);
    }
    $("personal").textContent=rank===null||best<cohort?"아직 내 연속 도전 기록이 없어요.":"내 최고 기록 "+record(best)+" · "+rank+"위";
  }catch{if(current())status.textContent="랭킹에 연결하지 못했어요.";}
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
    $("save-status").textContent=error?.code==="permission-denied"?"Firestore 규칙에서 색길 채우기를 허용해 주세요.":"기록을 저장하지 못했어요.";
    $("retry").hidden=false;
  }finally{saving=false;}
}
$("retry").onclick=save;
$("show-rank").onclick=()=>showRank();
ranking.addEventListener("close",()=>{if(runStart===null&&!$("start").hidden)$("start").focus();});
installGameNavigation(gameId,{likeAnchor:"#show-rank",rankTarget:"show-rank",restart:"start",
  results:[{panel:"#ranking",restartByClose:true}]});



