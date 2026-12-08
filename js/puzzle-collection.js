import { makeSudoku, makeStroke, makeBlankPath } from "./puzzle-boards.js";
import { installGameNavigation } from "./arcade-uniform-nav.js?v=friend-share";

const $=id=>document.getElementById(id);
const gameId=document.body.dataset.puzzle;
const sudoku=gameId==="sudoku", stroke=gameId==="one-stroke", timed=stroke||gameId==="blank-path";
// This range sorts continuous runs above the earlier single-stage records.
const stages=stroke?60:20,stride=100000000000;
const stageLimit=stroke?30000:10000;
const board=$("board"), ranking=$("ranking");
let stage=1,puzzle,values,notes,selected,history,path,visited,used,marked,cleared,pointer,cells,segments;
let runStart=null,completed=0,completedAt=0,advanceAt=null,deadline=null;
let noteMode=false,saving=false,rankRequest=0;
const pending=[];
const format=ms=>(Math.floor(ms/10)/100).toFixed(2)+"초";
const canPlay=()=>runStart!==null&&!cleared&&!arcadeClock.paused&&!ranking.open;
const edgeKey=(a,b)=>a<b?a+":"+b:b+":"+a;
const svg=(name,attrs)=>{
  const el=document.createElementNS("http://www.w3.org/2000/svg",name);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  return el;
};
const cellButton=(index,label)=>{
  const el=document.createElement("button");
  el.className="puzzle-cell";el.type="button";el.dataset.cell=index;
  el.setAttribute("aria-label",label);return el;
};

function openStage(resetDeadline=true){
  if(timed&&resetDeadline){deadline=arcadeClock.time()+stageLimit;$("stage-time").textContent=(stageLimit/1000).toFixed(1)+"초";}
  document.body.dataset.arcadePhase="playing";
  cleared=false;pointer=null;marked=null;selected=-1;
  noteMode=false;history=[];path=[];visited=new Set();used=new Map();segments=[];
  board.replaceChildren();
  if(sudoku){
    puzzle=makeSudoku(stage);values=puzzle.cells.slice();
    notes=Array.from({length:81},()=>new Set());
    board.style.setProperty("--size",9);
    cells=values.map((_,index)=>cellButton(index,""));
    board.append(...cells);
    selected=values.indexOf(0);
  }else if(stroke){
    puzzle=makeStroke(stage);
    const canvas=svg("svg",{viewBox:"0 0 700 250",class:"stroke-board","aria-label":"한붓그리기 도형"});
    const xs=puzzle.points.map(point=>point.x),ys=puzzle.points.map(point=>point.y);
    const minX=Math.min(...xs),minY=Math.min(...ys),spanX=Math.max(...xs)-minX,spanY=Math.max(...ys)-minY;
    const points=puzzle.points.map(({x,y})=>[28+(x-minX)/spanX*644,32+(y-minY)/spanY*186]);
    for(const rule of puzzle.edges){
      const {from:a,to:b}=rule;
      const line=svg("line",{x1:points[a][0],y1:points[a][1],x2:points[b][0],y2:points[b][1]});
      segments.push({...rule,key:edgeKey(a,b),line});canvas.append(line);
      line.classList.toggle("double",rule.uses>1);
      if(rule.uses>1||rule.directed){
        const x=(points[a][0]+points[b][0])/2,y=(points[a][1]+points[b][1])/2;
        const angle=Math.atan2(points[b][1]-points[a][1],points[b][0]-points[a][0])*180/Math.PI;
        const marker=svg("text",{x,y,"text-anchor":"middle","dominant-baseline":"middle"});
        if(rule.directed)marker.setAttribute("transform","rotate("+angle+" "+x+" "+y+")");
        marker.textContent=rule.directed?"➜":"×"+rule.uses;
        canvas.append(marker);
      }
    }
    cells=points.map(([cx,cy],index)=>svg("circle",{cx,cy,r:16,tabindex:0,role:"button","data-cell":index,"aria-label":(index+1)+"번 점"}));
    cells.forEach((cell,i)=>{
      cell.classList.toggle("starting",puzzle.start===i);
      cell.classList.toggle("checkpoint",puzzle.checkpoints.includes(i));
    });
    canvas.append(...cells);
    for(const checkpoint of puzzle.checkpoints){
      const label=svg("text",{x:points[checkpoint][0],y:points[checkpoint][1]-18,"text-anchor":"middle"});
      label.textContent=checkpoint+1;canvas.append(label);
    }
    board.append(canvas);
    $("pattern").textContent=puzzle.title;
  }else{
    puzzle=makeBlankPath(stage);
    board.style.setProperty("--size",puzzle.size);
    const walkable=new Set(puzzle.trail);
    cells=Array.from({length:puzzle.size**2},(_,index)=>{
      const label=(Math.floor(index/puzzle.size)+1)+"행 "+(index%puzzle.size+1)+"열";
      const cell=cellButton(index,label);
      if(!walkable.has(index)){cell.disabled=true;cell.classList.add("blocked");}
      if(index===puzzle.trail[0])cell.classList.add("seed");
      return cell;
    });
    board.append(...cells);
  }
  $("start").hidden=true;$("tools").hidden=false;board.hidden=false;
  $("stage").textContent=stage+" / "+stages;
  $("status").textContent=sudoku?"빈칸을 고른 뒤 숫자를 입력하세요.":stroke?strokeGuide():"빛나는 시작점에서 한 줄로 모든 빈칸을 지나가세요.";
  render();
}
function strokeGuide(){
  const rules=[];
  if(puzzle.edges.some(edge=>edge.directed))rules.push("화살표 방향으로 이동");
  if(puzzle.edges.some(edge=>edge.uses>1))rules.push("×2 선은 두 번 통과");
  if(puzzle.checkpoints.length)rules.push("금색 별은 "+puzzle.checkpoints.map(i=>i+1+"번").join(" → ")+" 순으로 경유");
  return rules.length?rules.join(" · "):puzzle.start===null?"시작 별을 골라 모든 선을 이으세요.":"반짝이는 별에서 시작하세요.";
}
function strokeUseCount(){return [...used.values()].reduce((n,value)=>n+value,0);}
function possibleStroke(index){
  const last=path.at(-1);
  const checkpoint=puzzle.checkpoints.find(id=>!visited.has(id));
  if(puzzle.checkpoints.includes(index)&&!visited.has(index)&&index!==checkpoint)return false;
  if(last===undefined)return puzzle.start===null||puzzle.start===index;
  const edge=segments.find(candidate=>candidate.key===edgeKey(last,index));
  return Boolean(edge&&(used.get(edge.key)??0)<edge.uses&&(!edge.directed||edge.from===last));
}
function render(){
  let progress=0,total=0;
  if(sudoku){
    total=81;
    cells.forEach((cell,i)=>{
      if(values[i])progress++;
      cell.textContent=values[i]||[...notes[i]].sort().join(" ");
      cell.classList.toggle("given",Boolean(puzzle.cells[i]));
      cell.classList.toggle("notes",!values[i]&&notes[i].size>0);
      cell.classList.toggle("selected",i===selected);
      cell.classList.toggle("hinted",marked===i);
      cell.classList.toggle("wrong",Boolean(values[i]&&values[i]!==puzzle.solution[i]));
      cell.setAttribute("aria-label",(Math.floor(i/9)+1)+"행 "+(i%9+1)+"열, "+(values[i]||"빈칸")+(puzzle.cells[i]?", 고정 숫자":""));
    });
    $("memo").setAttribute("aria-pressed",String(noteMode));
  }else{
    total=stroke?puzzle.required:puzzle.trail.length;
    progress=stroke?strokeUseCount():path.length;
    cells.forEach((cell,i)=>{
      cell.classList.toggle("filled",visited.has(i));
      cell.classList.toggle("selected",path.at(-1)===i);
      cell.classList.toggle("hinted",marked===i);
    });
    for(const edge of segments){
      const count=used.get(edge.key)??0;
      edge.line.classList.toggle("filled",count>=edge.uses);
      edge.line.classList.toggle("partial",count>0&&count<edge.uses);
    }
    if(stroke){
      const stuck=path.length&&!cleared&&!cells.some((_,i)=>possibleStroke(i));
      board.querySelector("svg").classList.toggle("stuck",Boolean(stuck));
      if(stuck)$("status").textContent="막다른 길이에요. 되돌리거나 이 판을 다시 그려 보세요.";
    }
  }
  $("progress").textContent=progress+" / "+total;
  $("undo").disabled=cleared||(sudoku?!history.length:!path.length);
  $("hint").disabled=cleared;
  $("reset").disabled=cleared;
  if(sudoku) $("memo").disabled=cleared;
}
function enterNumber(value){
  if(!canPlay()||selected<0||puzzle.cells[selected])return;
  const before=notes[selected];
  history.push({index:selected,value:values[selected],notes:new Set(before)});
  marked=null;
  if(noteMode&&value){
    values[selected]=0;
    if(before.has(value))before.delete(value);else before.add(value);
  }else{values[selected]=value;before.clear();}
  if(values.every((n,i)=>n===puzzle.solution[i]))finish();
  else $("status").textContent=value&&values[selected]!==0&&value!==puzzle.solution[selected]?"이 칸의 숫자를 다시 확인해 보세요.":"가로·세로·3×3 구역마다 1부터 9까지 한 번씩 들어가요.";
  render();
}
function takeStep(index){
  if(!canPlay())return;
  if(timed&&arcadeClock.time()>=deadline){finishRun("제한시간 종료");return;}
  if(sudoku){selected=index;render();return;}
  const last=path.at(-1);
  if(last===index)return;
  if(stroke){
    if(!possibleStroke(index))return;
    if(last!==undefined){const key=edgeKey(last,index);used.set(key,(used.get(key)??0)+1);}
  }else{
    if(!puzzle.trail.includes(index)||visited.has(index))return;
    if(last===undefined&&index!==puzzle.trail[0])return;
    if(last!==undefined){
      const distance=Math.abs(Math.floor(index/puzzle.size)-Math.floor(last/puzzle.size))+Math.abs(index%puzzle.size-last%puzzle.size);
      if(distance!==1)return;
    }
  }
  path.push(index);visited.add(index);marked=null;
  if(stroke?strokeUseCount()===puzzle.required:path.length===puzzle.trail.length)finish();
  render();
}
function undo(){
  if(!canPlay())return;
  marked=null;
  if(sudoku){
    const previous=history.pop();
    if(!previous)return;
    selected=previous.index;values[selected]=previous.value;notes[selected]=previous.notes;
  }else{
    const last=path.pop(), current=path.at(-1);
    if(stroke&&current!==undefined){const key=edgeKey(current,last);used.set(key,used.get(key)-1);}
    visited=new Set(path);
  }
  $("status").textContent="한 단계 되돌렸어요.";render();
}
function showHint(){
  if(!canPlay())return;
  if(sudoku){
    marked=(selected>=0&&!puzzle.cells[selected]&&values[selected]!==puzzle.solution[selected])
      ?selected:values.findIndex((value,index)=>value!==puzzle.solution[index]);
    selected=marked;
    $("status").textContent="표시된 칸의 숫자는 "+puzzle.solution[marked]+"이에요.";
  }else{
    const guide=stroke?(path[0]===puzzle.route.at(-1)?puzzle.route.slice().reverse():puzzle.route):puzzle.trail;
    const diverged=path.some((value,index)=>value!==guide[index]);
    marked=diverged?null:guide[path.length];
    $("status").textContent=diverged?"안내 경로와 다른 곳에 있어요. 되돌리면 다음 점을 안내할 수 있어요.":"빛나는 칸이나 점으로 이어 보세요.";
  }
  render();
}
board.addEventListener("pointerdown",event=>{
  const cell=event.target.closest("[data-cell]");
  if(!cell||cell.disabled||pointer!==null||event.button!==0||!canPlay())return;
  takeStep(Number(cell.dataset.cell));
  if(!sudoku){pointer=event.pointerId;board.setPointerCapture(pointer);}
});
board.addEventListener("pointermove",event=>{
  if(pointer!==event.pointerId)return;
  const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-cell]");
  if(cell&&board.contains(cell)&&!cell.disabled)takeStep(Number(cell.dataset.cell));
});
for(const name of ["pointerup","pointercancel","lostpointercapture"])
  board.addEventListener(name,event=>{if(pointer===event.pointerId)pointer=null;});
board.addEventListener("keydown",event=>{
  const index=Number(event.target.dataset.cell);
  if(!Number.isInteger(index)||!canPlay())return;
  if(event.key==="Enter"||event.key===" "){event.preventDefault();takeStep(index);}
  if(sudoku && /^[1-9]$/.test(event.key)){event.preventDefault();selected=index;enterNumber(Number(event.key));}
  if(sudoku && ["Delete","Backspace"].includes(event.key)){event.preventDefault();selected=index;enterNumber(0);}
  const width=sudoku?9:puzzle.size||1;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-width,ArrowDown:width}[event.key];
  if(delta!==undefined){event.preventDefault();cells[index+delta]?.focus();}
});
if(sudoku){
  for(let value=1;value<=9;value++){
    const button=cellButton(value,String(value));button.textContent=value;
    button.onclick=()=>enterNumber(value);$("numbers").append(button);
  }
  $("erase").onclick=()=>enterNumber(0);
  $("memo").onclick=()=>{if(canPlay()){noteMode=!noteMode;render();}};
}
$("start").onclick=()=>{
  stage=1;completed=0;completedAt=0;advanceAt=null;runStart=performance.now();
  openStage();tick();
};
$("reset").onclick=()=>{if(canPlay())openStage(false);};
$("undo").onclick=undo;
$("hint").onclick=showHint;
$("end-run").onclick=()=>finishRun("게임 종료");
setInterval(tick,80);

function finish(){
  const now=performance.now();
  completed=stage;completedAt=Math.min(stride-1,Math.floor((now-runStart)/10)*10);cleared=true;
  if(stage===stages)finishRun(stages+"단계 모두 클리어!");
  else {
    advanceAt=now+450;
    $("status").textContent=stage+"단계 클리어! 다음 단계로 넘어가요.";
  }
}
function tick(now=performance.now()){
  if(runStart===null)return;
  $("time").textContent=format(now-runStart);
  if(timed&&!cleared){
    const left=Math.max(0,deadline-arcadeClock.time());
    $("stage-time").textContent=(Math.ceil(left/100)/10).toFixed(1)+"초";
    if(!left){finishRun("제한시간 종료");return;}
  }
  if(advanceAt!==null&&now>=advanceAt){
    advanceAt=null;
    const refocus=board.contains(document.activeElement)&&!ranking.open;
    stage++;openStage();
    if(refocus){
      const index=sudoku?selected:stroke?puzzle.route[0]:puzzle.trail[0];
      cells[index]?.focus();
    }
  }
}
function finishRun(reason){
  if(runStart===null)return;
  runStart=null;advanceAt=null;cleared=true;pointer=null;
  document.body.dataset.arcadePhase="result";
  $("tools").hidden=true;$("start").hidden=false;$("start").textContent="다시 시작";
  $("time").textContent=completed?format(completedAt):"—";
  const result=reason+" · "+(completed?completed+"단계 클리어 · 누적 "+format(completedAt):"클리어한 단계 없음");
  $("status").textContent=result;
  const id=completed&&globalThis.crypto?.randomUUID?.();
  if(id)pending.push({id,score:completed*stride+stride-1-completedAt});
  showRanking(result);
  if(id)void save();
}
const record=score=>Math.floor(score/stride)+"단계 · "+format(stride-1-score%stride);
const api=()=>import("./ranking.js?v=guest-console");
async function loadRank(){
  const request=++rankRequest, current=()=>ranking.open&&rankRequest===request;
  const list=$("rank-list"),status=$("rank-status");
  list.replaceChildren();$("personal").textContent="";status.textContent="랭킹을 불러오고 있어요.";
  try{
    const ranks=await api();
    const [rows,best,rank]=await Promise.all([ranks.getRanking(gameId,10),ranks.getMyBest(gameId),ranks.getMyRank(gameId)]);
    if(!current())return;
    const continuous=rows.filter(row=>row.score>=stride);
    status.textContent=continuous.length?"":"아직 연속 도전 기록이 없어요.";
    for(const row of continuous){
      const item=document.createElement("li");
      (await import("./rank-card.js?v=medal-shine")).rankCard(item, row.rank, row.nickname, record(row.score));list.append(item);
    }
    $("personal").textContent=rank===null||best<stride?"아직 내 연속 도전 기록이 없어요.":"내 최고 기록 "+record(best)+" · "+rank+"위";
  }catch{if(current())status.textContent="공용 랭킹에 연결하지 못했어요.";}
}
function showRanking(result=""){
  $("result").textContent=result;if(!ranking.open)ranking.showModal();void loadRank();
}
async function save(){
  if(saving||!pending.length)return;
  saving=true;$("retry").hidden=true;$("save-status").textContent="기록을 저장하고 있어요.";
  try{
    const ranks=await api();
    while(pending.length){
      const {id,score}=pending[0];await ranks.saveScore(gameId,score,id);pending.shift();
    }
    $("save-status").textContent="기록을 저장했어요.";
    if(ranking.open)void loadRank();
  }catch(error){
    $("save-status").textContent=error?.code==="permission-denied"?"Firestore 규칙에서 이 게임을 허용해 주세요.":"기록을 저장하지 못했어요.";
    $("retry").hidden=false;
  }finally{saving=false;}
}
$("show-rank").onclick=()=>showRanking();
$("retry").onclick=save;
ranking.addEventListener("close",()=>{if(runStart===null&&!$("start").hidden)$("start").focus();});
installGameNavigation(gameId,{likeAnchor:"#show-rank",rankTarget:"show-rank",restart:"start",results:[{panel:"#ranking",restartByClose:true}]});




