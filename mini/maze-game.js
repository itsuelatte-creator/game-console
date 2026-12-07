import { neighbors } from './models.mjs';
import { buildSeasonMaze, mazeChapters, mazeItemRules, mazeSeasonStages, transition } from './maze-season.mjs';
import { packStageTime, rankSeconds } from '../js/ranking-time.mjs';

const labels=['A','B'];
const sides=['Top','Right','Bottom','Left'];

export function mazeGame(ui){
  let stage=1, cleared=0, elapsed=0, maze, cells, cell, keys, steps, started, deadline;
  let phase='ready', lanternReady, lanternUntil, bonusTaken, seen;
  const lantern=ui.control('랜턴 켜기',()=>{
    if(phase!=='playing'||!lanternReady||performance.now()>=deadline)return;
    lanternReady=false;lanternUntil=steps+mazeItemRules.lanternMoves;
    ui.message('랜턴을 켰어요. 다음 6회 이동 동안 주변이 밝아져요.');
    render();
  });
  ui.control('시작점으로 복귀',()=>{
    if(phase!=='playing'||performance.now()>=deadline)return;
    cell=0;keys=0;
    ui.message('시작점으로 돌아왔어요. 열쇠를 다시 찾아야 해요.');
    render();
  });
  ui.control('도전 종료',()=>finish('도전을 종료했어요.'));

  function finish(message){
    if(phase==='ended')return;
    phase='ended';
    ui.message(message);
    ui.end(packStageTime(cleared,elapsed),cleared+'단계 · '+rankSeconds(elapsed));
  }
  function start(){
    maze=buildSeasonMaze(stage);
    cell=0;keys=0;steps=0;lanternReady=Boolean(maze.fog);lanternUntil=0;bonusTaken=false;seen=new Set();
    ui.board.className='mini-board maze-board maze-season-board';
    ui.board.style.setProperty('--columns',maze.size);
    cells=maze.edges.map((links,index)=>{
      const tile=ui.node('button','','maze-cell');
      tile.type='button';
      const offsets=[-maze.size,1,maze.size,-1];
      preserveWalls(tile,index,links,offsets);
      tile.onclick=()=>{if(index!==cell)move(index);};
      return tile;
    });
    ui.board.replaceChildren(...cells);
    const intro=stage===6?'열쇠 A를 찾아 잠긴 문을 여세요.'
      :stage===11?'시야가 좁아져요. 밝은 칸과 지나온 길을 확인하세요.'
      :stage===16?'시야가 더 좁아져요. 열쇠와 랜턴을 활용하세요.'
      :stage===20?'열쇠 A와 B를 모두 찾아 탈출하세요.'
      :'제한 시간 안에 출구를 찾아보세요.';
    ui.message(intro);
    started=performance.now();deadline=started+maze.seconds*1000;phase='playing';
    render();
  }
  function preserveWalls(tile,index,links,offsets){
    for(const [i,side] of sides.entries()){
      const next=index+offsets[i];
      if(!links.includes(next))continue;
      const door=maze.doors.get(Math.min(index,next)+':'+Math.max(index,next));
      if(door)tile.dataset['door'+side]=String(door);
      else tile.classList.add('open-'+side.toLowerCase());
    }
  }
  function move(to){
    const now=performance.now();
    if(phase!=='playing'||now>=deadline)return;
    const result=transition(maze,cell,to,keys);
    if(result.blocked){
      ui.message(result.blocked==='door'?'열쇠 '+result.label+'가 필요한 문이에요.':'벽으로 막혀 있어요.');
      return;
    }
    const newKey=result.keys^keys;
    keys=result.keys;cell=to;steps++;
    if(newKey)ui.message('열쇠 '+labels[newKey===2?1:0]+'를 찾았어요.');
    if(cell===maze.bonus&&!bonusTaken){
      bonusTaken=true;deadline+=mazeItemRules.bonusSeconds*1000;
      ui.message('모래시계를 찾았어요. 제한 시간 +'+mazeItemRules.bonusSeconds+'초!');
    }
    ui.pulse(370+steps%5*25);render();
    if(cell!==maze.end||keys!==maze.requiredKeys)return;
    phase='cleared';cleared=stage;elapsed+=now-started;
    if(stage===mazeSeasonStages){finish('20단계를 모두 탈출했어요!');return;}
    ui.message(steps===maze.par?'최소 이동으로 탈출했어요!':'단계 클리어!');
    ui.later(720,()=>{stage++;start();});
  }
  function render(){
    const radius=maze.fog+(steps<lanternUntil?2:0);
    const playerRow=Math.floor(cell/maze.size), playerCol=cell%maze.size;
    cells.forEach((tile,index)=>{
      const dist=Math.abs(Math.floor(index/maze.size)-playerRow)+Math.abs(index%maze.size-playerCol);
      const visible=!maze.fog||dist<=radius;
      if(index===cell)seen.add(index);
      const known=visible||seen.has(index);
      const key=maze.keys.get(index);
      const visibleKey=visible&&key&&!(keys&key);
      const visibleBonus=visible&&index===maze.bonus&&!bonusTaken;
      tile.classList.toggle('fog',!known);
      tile.classList.toggle('memory',known&&!visible);
      tile.classList.toggle('player',index===cell);
      tile.classList.toggle('exit',visible&&index===maze.end);
      tile.classList.toggle('maze-key',Boolean(visibleKey));
      tile.classList.toggle('maze-bonus',visibleBonus);
      tile.textContent=index===cell?'●':visibleKey?'◆'+labels[key===2?1:0]:visibleBonus?'⌛':visible&&index===maze.end?'⚑':'';
      tile.setAttribute('aria-label',!known?'안 보이는 칸':index===cell?'현재 위치':visibleKey?'열쇠 '+labels[key===2?1:0]:visibleBonus?'모래시계':visible&&index===maze.end?'출구':(index+1)+'번 칸');
      tile.tabIndex=index===cell?0:-1;
      for(const side of sides){
        const door=Number(tile.dataset['door'+side]||0);
        tile.classList.toggle('locked-'+side.toLowerCase(),Boolean(door&&!(keys&door)));
        tile.classList.toggle('open-door-'+side.toLowerCase(),Boolean(door&&(keys&door)));
      }
    });
    lantern.hidden=!maze.fog;
    lantern.disabled=!lanternReady||phase!=='playing';
    lantern.textContent=steps<lanternUntil?'랜턴 켜짐 · '+(lanternUntil-steps)+'회':'랜턴 켜기';
  }

  ui.directions(direction=>{
    const next={up:cell-maze.size,down:cell+maze.size,left:cell-1,right:cell+1}[direction];
    if(neighbors(cell,maze.size).includes(next))move(next);
  });
  start();
  ui.loop(now=>{
    const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    const objective=maze.requiredKeys
      ?labels.slice(0,maze.requiredKeys===3?2:1).map((label,i)=>label+((keys&(1<<i))?' ✓':' —')).join('  ')
      :steps+'회';
    ui.hud(['단계',stage+'/'+mazeSeasonStages],['챕터',mazeChapters[Math.floor((stage-1)/5)]],['남은 시간',seconds+'초'],
      [maze.requiredKeys?'열쇠':'이동',objective],['누적 시간',rankSeconds(elapsed+(phase==='playing'?Math.max(0,Math.min(now,deadline)-started):0))]);
    if(!seconds&&phase==='playing')finish('시간이 다 됐어요.');
  });
}
