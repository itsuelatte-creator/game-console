export { optics as laser } from "./optics.js";
import { rankMilliseconds } from "../js/ranking-time.mjs";
import { buildPairs, pairOpen, assignPairs, spawnMerge, moveMerge, mergeMoves } from "./models.mjs";
import { packedScore } from "./catalog.mjs?v=dec07";

const icons=["🍬","🕹️","⭐","🪐","🎲","🚀","💎","🍩","🔮","🎈","⚡","🎧"];
const iconNames=["사탕","조이스틱","별","행성","주사위","로켓","보석","도넛","수정구","풍선","번개","헤드폰"];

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
    const tie=clearedAt?1000000-Math.min(999990,rankMilliseconds(clearedAt-first)):0;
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
