import { buildLaser, traceLaser, buildPairs, pairOpen, assignPairs, buildLights, buildMaze, mazeCanMove, neighbors, spawnMerge, moveMerge, mergeMoves } from "./models.mjs";
import { packedScore } from "./catalog.mjs?v=game-icons";

const icons=["🍬","🕹️","⭐","🪐","🎲","🚀","💎","🍩","🔮","🎈","⚡","🎧"];
const iconNames=["사탕","조이스틱","별","행성","주사위","로켓","보석","도넛","수정구","풍선","번개","헤드폰"];

export function laser(ui) {
  let stage=1, score=0, stars=0, level, moves, startTime, phase, changing=false, lastBeam, key=-1;
  function begin(){
    level=buildLaser(stage);moves=0;phase=0;startTime=performance.now();changing=false;lastBeam=null;key=-1;
    ui.board.style.setProperty("--columns",level.size);
    ui.board.className="mini-board laser-board";
    const beam=document.createElementNS("http://www.w3.org/2000/svg","svg");
    beam.setAttribute("viewBox","0 0 8 8");beam.setAttribute("aria-hidden","true");beam.classList.add("laser-beam");
    const cells=[];
    for(let y=0;y<8;y++)for(let x=0;x<8;x++) {
      const item=ui.node("div","","laser-cell");item.dataset.x=x;item.dataset.y=y;cells.push(item);
    }
    ui.board.replaceChildren(...cells,beam);
    for(const mirror of level.mirrors){
      const button=ui.node("button","","mirror");button.type="button";
      button.addEventListener("click",event=>{
        if(changing||mirror.dragged){mirror.dragged=false;return;}
        mirror.slash=!mirror.slash;moves++;ui.pulse(420+moves*14);render();
      });
      if(mirror.slots){
        let drag;
        button.addEventListener("pointerdown",e=>{ if(!e.isPrimary)return; mirror.dragged=false;mirror.holding=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};button.setPointerCapture(e.pointerId); });
        button.addEventListener("pointerup",e=>{
          if(!drag||drag.id!==e.pointerId)return;
          const moved=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>9; drag=null;mirror.holding=false;
          if(!moved||changing)return;
          mirror.dragged=true;
          const box=ui.board.getBoundingClientRect();
          const x=Math.floor((e.clientX-box.left)/box.width*8), y=Math.floor((e.clientY-box.top)/box.height*8);
          if(mirror.slots.some(([a,b])=>a===x&&b===y)&&(x!==mirror.x||y!==mirror.y)){
            mirror.x=x;mirror.y=y;moves++;ui.pulse(475);render();
          }
        });
        button.addEventListener("pointercancel",()=>{drag=null;mirror.dragged=false;mirror.holding=false;});
        button.addEventListener("keydown",e=>{
          const direction={ArrowUp:-1,ArrowDown:1}[e.key];
          if(!direction||changing)return;
          e.preventDefault();
          const index=mirror.slots.findIndex(([x,y])=>x===mirror.x&&y===mirror.y);
          const next=mirror.slots[index+direction];
          if(next){[mirror.x,mirror.y]=next;moves++;render();button.focus();}
        });
      }
      mirror.button=button;
    }
    function paint(){
      const focus=document.activeElement;
      for(const cell of cells){cell.replaceChildren();cell.className="laser-cell";}
      const put=(x,y,text,cls)=>{const cell=cells[y*8+x];cell.textContent=text;cell.classList.add(cls);};
      put(level.source.x,level.source.y,"◆","source");
      for(const [x,y] of level.walls)put(x,y,"■","absorber");
      for(const gate of level.gates){const [x,y]=gate[phase%gate.length];put(x,y,"▨","absorber");}
      for(const filter of level.filters)put(filter.x,filter.y,"◈",filter.color);
      for(const mirror of level.mirrors){
        for(const [x,y] of mirror.slots??[])cells[y*8+x].classList.add("mirror-slot");
        mirror.button.textContent=mirror.slash?"╱":"╲";
        mirror.button.setAttribute("aria-label",(mirror.slash?"우상향":"우하향")+" 반사판"+(mirror.slots?" · 위아래 키 또는 드래그로 이동":""));
        cells[mirror.y*8+mirror.x].append(mirror.button);
      }
      if(focus?.classList.contains("mirror"))focus.focus({preventScroll:true});
      lastBeam=traceLaser(level,phase);
      level.targets.forEach((target,i)=>put(target.x,target.y,lastBeam.lit.has(i)?"✦":"◇",lastBeam.lit.has(i)?"lit":"target"));
      beam.replaceChildren();
      for(let i=1;i<lastBeam.points.length;i++){
        const [a,b,color]=lastBeam.points[i-1], [x,y]=lastBeam.points[i];
        const segment=document.createElementNS(beam.namespaceURI,"line");
        for(const [k,v] of Object.entries({x1:a+.5,y1:b+.5,x2:x+.5,y2:y+.5}))segment.setAttribute(k,v);
        segment.classList.add(color);beam.append(segment);
      }
    }
    let previousMoves=-1,previousPhase=-1;
    render=()=>{
      if(changing)return;
      const remaining=Math.max(0,30-(performance.now()-startTime)/1000);
      phase=Math.floor((performance.now()-startTime)/640)%3;
      if((moves!==previousMoves||phase!==previousPhase)&&!level.mirrors.some(m=>m.holding)){paint();previousMoves=moves;previousPhase=phase;}
      const second=Math.ceil(remaining);
      if(key!==second||ui.values?.moves!==moves){key=second;ui.hud(["단계",stage],["조작",moves+"/"+level.limit],["남은 시간",second+"초"]);ui.values={moves};}
      if(remaining<=0){ui.end(score,"시간 초과 · 별 "+stars+"개");return;}
      if(lastBeam?.won&&moves<=level.limit){
        changing=true;
        const earned=moves<=level.par?3:moves<=level.par+2?2:1;
        stars+=earned; score+=100+Math.floor(remaining)*3+(level.limit-moves)*5+earned*10;
        ui.message("클리어 · "+"★".repeat(earned)+" · 총 "+score+"점");ui.pulse(750);ui.later(900,()=>{stage++;begin();});
      } else if(moves>=level.limit) ui.end(score,"조작 횟수 소진 · 별 "+stars+"개");
    };
    render();
  }
  let render=()=>{};
  begin();ui.loop(()=>render());
}

export function pairs(ui) {
  let stage=1,score=0,combo=0,selected=null,board,deadline,lastMatch=0,first=performance.now(),clearedAt=0,busy=false,hints=2,shuffles=2;
  const hint=ui.control("힌트",()=>{if(!hints||busy)return;const pair=available();if(!pair){ui.message("열린 짝이 없어요. 셔플을 이용하세요.");return;}hints--;mark=pair.map(t=>t.id);paint();});
  const shuffle=ui.control("셔플",()=>{
    if(!shuffles||busy)return;shuffles--;selected=null;mark=[];
    const kinds=Math.min(12,4+stage);
    let solution;
    try { solution=assignPairs(board.tiles,kinds); }
    catch {
      const capacity=board.columns*board.rows;
      board.tiles=board.tiles.filter(tile=>!tile.gone).map((tile,i)=>({
        ...tile,id:i,x:i%board.columns,y:Math.floor(i%capacity/board.columns),z:Math.floor(i/capacity)
      }));
      solution=assignPairs(board.tiles,kinds);
    }
    for(const [a,b,icon] of solution)board.tiles[a].icon=board.tiles[b].icon=icon;
    paint();ui.message("짝을 다시 섞었어요.");
  });
  let mark=[];
  function available() {
    const options=board.tiles.filter(tile=>pairOpen(tile,board.tiles));
    for(const tile of options) {
      const second=options.find(other=>other.id!==tile.id&&other.icon===tile.icon);
      if(second)return [tile,second];
    }
    return null;
  }
  function finish(){
    const tie=clearedAt?1000000-Math.min(999999,Math.round(clearedAt-first)):0;
    ui.end(packedScore("tile-pairs",score,tie),"총 "+score+"점 · "+(stage-1)+"단계 클리어");
  }
  function start(){
    board=buildPairs(stage);deadline=performance.now()+Math.max(38,64-stage*2)*1000;
    selected=null;mark=[];lastMatch=0;combo=0;busy=false; hints=2;shuffles=2;paint();
  }
  function pick(tile){
    if(busy||!pairOpen(tile,board.tiles))return;
    mark=[];
    if(selected===tile){selected=null;paint();return;}
    if(!selected){selected=tile;paint();return;}
    if(selected.icon!==tile.icon){selected=tile;combo=0;lastMatch=0;ui.message("같은 그림을 골라 주세요.");paint();return;}
    const now=performance.now();combo=now-lastMatch<2400?combo+1:1;lastMatch=now;
    score+=25+Math.min(combo,12)*5;
    const other=selected;selected=null;
    other.gone=tile.gone=true;
    for(const id of [other.id,tile.id])ui.board.querySelector('[data-tile="'+id+'"]')?.classList.add("pair-spark");
    ui.pulse(420+combo*30);
    if(board.tiles.every(t=>t.gone)){
      clearedAt=now;score+=Math.max(0,Math.floor((deadline-now)/1000))*4;busy=true;
      ui.message("단계 클리어 · "+score+"점");ui.later(650,()=>{stage++;start();});
    } else {
      busy=true;
      ui.later(155,()=>{
        busy=false;paint();
        if(!available()){
          ui.message(shuffles?"열린 짝이 없어요. 셔플을 이용하세요.":"더 이상 맞출 수 있는 짝이 없어요.");
          if(!shuffles)finish();
        }
      });
    }
  }
  function paint(){
    ui.board.className="mini-board pair-board";
    ui.board.style.setProperty("--columns",board.columns);
    ui.board.style.setProperty("--rows",board.rows);
    ui.board.replaceChildren(...board.tiles.filter(t=>!t.gone).map(t=>{
      const button=ui.node("button",icons[t.icon],"pair-tile");
      button.dataset.tile=t.id;
      button.style.setProperty("--x",t.x);button.style.setProperty("--y",t.y);button.style.setProperty("--z",t.z);
      button.setAttribute("aria-label",iconNames[t.icon]);button.disabled=!pairOpen(t,board.tiles);
      if(selected===t)button.classList.add("selected");
      if(mark.includes(t.id))button.classList.add("hint");
      button.onclick=()=>pick(t);
      return button;
    }));
    hint.textContent="힌트 "+hints;shuffle.textContent="셔플 "+shuffles;hint.disabled=!hints;shuffle.disabled=!shuffles;
  }
  start();ui.loop(now=>{
    const remaining=Math.max(0,Math.ceil((deadline-now)/1000));
    ui.hud(["단계",stage],["점수",score],["콤보",combo],["남은 시간",remaining+"초"]);
    if(!remaining&&!busy)finish();
  });
}

const mergeKey="sweet-arcade-number-merge-v1";
export function merge(ui) {
  const fresh=()=>({ board:spawnMerge(spawnMerge(Array(16).fill(0))),score:0,undo:null,used:false,runId:crypto.randomUUID() });
  const validBoard=board=>Array.isArray(board)&&board.length===16&&board.every(n=>Number.isSafeInteger(n)&&n>=0&&(n===0||Number.isInteger(Math.log2(n))));
  let game;
  try{
    const saved=JSON.parse(localStorage.getItem(mergeKey));
    game=saved&&validBoard(saved.board)&&Number.isSafeInteger(saved.score)&&saved.score>=0&&
      (saved.undo===null||validBoard(saved.undo.board)&&Number.isSafeInteger(saved.undo.score))&&typeof saved.used==="boolean" ? saved:fresh();
  }catch{game=fresh();}
  const store=()=>{try{localStorage.setItem(mergeKey,JSON.stringify(game));}catch{}};
  const undo=ui.control("한 수 되돌리기",()=>{
    if(game.used||!game.undo)return;
    game={...game,...game.undo,undo:null,used:true};store();render();
  });
  ui.control("새 판",()=>{
    if(!confirm("진행 중인 판을 지우고 새로 시작할까요?"))return;
    game=fresh();waiting=false;finish.hidden=true;store();render();ui.message("");
  });
  let waiting=false;
  function play(direction){
    if(waiting)return;
    const result=moveMerge(game.board,direction);
    if(!result.changed)return;
    const previousMax=Math.max(...game.board);
    if(!game.used)game.undo={board:game.board,score:game.score};
    game.board=spawnMerge(result.board);game.score+=result.gain;
    if(previousMax<2048&&Math.max(...game.board)>=2048)ui.message("2048 달성! 더 큰 타일에 도전하세요.");
    if(result.gain)ui.pulse(510);
    render(result.combined);store();
    if(!mergeMoves(game.board)) review();
  }
  function review(){
    waiting=true;
    ui.message("더 움직일 수 없어요. 되돌리기를 쓰거나 기록을 확정하세요.");
    undo.disabled=game.used||!game.undo;
    finish.hidden=false;
  }
  undo.addEventListener("click",()=>{if(mergeMoves(game.board)){waiting=false;finish.hidden=true;}});
  const finish=ui.control("기록 확정",()=>{
    const score=packedScore("number-merge",game.score,Math.log2(Math.max(...game.board)));
    try{localStorage.removeItem(mergeKey);}catch{}
    ui.end(score,game.score+"점 · 최고 타일 "+Math.max(...game.board),game.runId);
  });
  finish.hidden=true;
  function render(combined=[]){
    ui.board.style.setProperty("--columns",4);ui.board.className="mini-board merge-board";ui.board.tabIndex=0;
    ui.board.replaceChildren(...game.board.map((value,i)=>{
      const tile=ui.node("div",value?String(value):"","merge-tile"+(combined.includes(i)?" merged":""));
      if(value)tile.style.setProperty("--hue",String(Math.max(28,278-(Math.log2(value)-1)*21)));
      return tile;
    }));
    undo.disabled=game.used||!game.undo;
    ui.hud(["점수",game.score],["최고 타일",Math.max(...game.board)],["되돌리기",game.used?0:1]);
  }
  for(const [arrow,direction] of [["←","left"],["↑","up"],["↓","down"],["→","right"]])ui.control(arrow,()=>play(direction));
  ui.directions(play);render();store();
  if(!mergeMoves(game.board))review();
}

export function lightsMaze(ui,mazeMode) {
  let stage=1,cleared=0,perfect=0,board,current,initial,steps=0,deadline=0,busy=false;
  const mode=mazeMode?"mini-maze":"lights-maze";
  const finish=()=>ui.end(packedScore(mode,cleared,perfect),cleared+"단계 · 퍼펙트 "+perfect);
  ui.control("현재 단계 초기화",()=>{ if(!busy){current=initial;steps=0;render();} });
  ui.control("도전 종료",finish);
  function start(){
    board=mazeMode?buildMaze(stage):buildLights(stage);initial=mazeMode?0:board.initial;current=initial;
    deadline=performance.now()+(mazeMode?Math.min(75,32+stage*4):90)*1000;steps=0;busy=false;render();
  }
  function move(cell){
    if(busy||performance.now()>=deadline)return;
    if(mazeMode){
      if(!mazeCanMove(board,current,cell)){ui.message("벽 또는 일방통행 게이트로 막혔어요.");return;}
      current=cell;
    } else {
      if(!board.masks[cell])return;
      current^=board.masks[cell];
    }
    steps++;ui.pulse(370+steps%5*25);render();
    if(mazeMode?current===board.end:current===0){
      busy=true;cleared++;if(steps===board.par)perfect++;
      ui.message(steps===board.par?"퍼펙트 · 최소 이동 달성":"단계 클리어");ui.later(760,()=>{stage++;start();});
    }
  }
  function render(){
    const size=mazeMode?board.size:5;
    ui.board.style.setProperty("--columns",size);ui.board.className="mini-board "+(mazeMode?"maze-board":"lights-board");
    ui.board.replaceChildren(...Array.from({length:size*size},(_,i)=>{
      if(!mazeMode){
        const lit=Boolean(current&(1<<i));
        const tile=ui.node("button",!board.masks[i]?"▣":[6,12,18].includes(i)&&stage>=4?"×":lit?"•":"","light-cell "+(lit?"on":"off"));
        tile.disabled=!board.masks[i];tile.setAttribute("aria-label",(i+1)+"번 "+(lit?"켜짐":"꺼짐"));tile.onclick=()=>move(i);
        return tile;
      }
      const gates=board.edges[i].filter(to=>board.gates.has(to+":"+i)).map(to=>to===i+1?"→":to===i-1?"←":to===i+size?"↓":"↑");
      const tile=ui.node("button",i===current?"●":i===board.end?"⚑":gates.join(""),"maze-cell"+(i===current?" player":"")+(i===board.end?" exit":""));
      const offsets=[-size,1,size,-1];
      ["Top","Right","Bottom","Left"].forEach((side,index)=>{if(board.edges[i].includes(i+offsets[index]))tile.style["border"+side+"Color"]="transparent";});
      if(gates.length)tile.classList.add("gate");
      tile.setAttribute("aria-label",(i+1)+"번 칸");tile.onclick=()=>move(i);return tile;
    }));
  }
  if(mazeMode)ui.directions(direction=>{
    const next={up:current-board.size,down:current+board.size,left:current-1,right:current+1}[direction];
    if(neighbors(current,board.size).includes(next))move(next);
  });
  start();ui.loop(now=>{
    const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    ui.hud(["단계",stage],["이동",steps+" / Par "+board.par],["남은 시간",seconds+"초"]);
    if(!seconds&&!busy)finish();
  });
}



