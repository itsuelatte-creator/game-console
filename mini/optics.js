import { laserDirections, traceLaser } from './models.mjs';

const layouts=[
  [[0,5],[3,5],[3,1]],
  [[0,6],[2,6],[2,2],[7,2]],
  [[0,6],[2,6],[2,2],[6,2],[6,7]],
  [[0,5],[2,5],[2,1],[6,1],[6,6]],
  [[0,7],[1,7],[1,1],[5,1],[5,5],[7,5]],
  [[0,6],[2,6],[2,1],[6,1],[6,4],[3,4],[3,7]],
  [[0,7],[1,7],[1,1],[6,1],[6,6],[3,6],[3,3]],
  [[0,6],[1,6],[1,1],[6,1],[6,7],[3,7],[3,3],[7,3]]
];
export const opticsStages=layouts.length;
const direction=(a,b)=>laserDirections.findIndex(([dx,dy])=>dx===Math.sign(b[0]-a[0])&&dy===Math.sign(b[1]-a[1]));
export function opticsLevel(stage){
  const path=layouts[stage-1], cells=new Set(), mirrors=[], filters=[], targets=[];
  for(let i=0;i<path.length-1;i++){
    const [x,y]=path[i], next=path[i+1],d=direction(path[i],next);
    const [dx,dy]=laserDirections[d], distance=Math.abs(next[0]-x)+Math.abs(next[1]-y);
    for(let j=0;j<=distance;j++)cells.add((x+j*dx)+','+(y+j*dy));
    if(i>0){
      const slash=[3,2,1,0][direction(path[i-1],path[i])]===d;
      mirrors.push({x,y,slash:!slash,answer:[x,y,slash]});
    }
    if(stage>=4&&i===1){filters.push({x:x+dx,y:y+dy,color:'mint'});}
    if(stage>=5&&i===2){targets.push({x:x+dx,y:y+dy,color:'mint'});}
    if(stage>=7&&i===3){filters.push({x:x+dx,y:y+dy,color:'rose'});}
  }
  if(stage>=3){
    const mirror=mirrors[0], alternative=[mirror.x,mirror.y-1];
    if(cells.has(alternative.join(',')))alternative[1]=Math.min(7,mirror.y+1);
    if(alternative[1]!==mirror.y&&!cells.has(alternative.join(','))){
      mirror.slots=[alternative,[mirror.x,mirror.y]];[mirror.x,mirror.y]=alternative;
    }
  }
  const [tx,ty]=path.at(-1);
  targets.push({x:tx,y:ty,color:stage>=7?'rose':stage>=4?'mint':undefined});
  const walls=[[1,0],[4,3],[7,6],[5,5]].slice(0,stage-1).filter(point=>!cells.has(point.join(','))&&mirrors.every(m=>!m.slots?.some(slot=>slot.toString()===point.toString())));
  return {size:8,source:{x:path[0][0],y:path[0][1],d:direction(path[0],path[1])},mirrors,targets,filters,walls};
}

export function optics(ui){
  let stage=1,score=0,level,tiles,beam,moves=0,locked=false;
  const rotate=ui.control('현재 판 초기화',()=>{
    if(locked)return;
    const penalty=moves+2;start();moves=penalty;paint();
    ui.message('초기 배치로 돌아왔어요. 조작 횟수에 2회가 추가됩니다.');
  });
  const exit=ui.control('기록 확정',()=>ui.end(score,Math.min(stage-1,opticsStages)+'단계 클리어 · '+score+'점'));
  function start(){
    level=opticsLevel(stage);locked=false;moves=0;rotate.disabled=false;exit.disabled=false;
    ui.board.className='mini-board laser-board';ui.board.style.setProperty('--columns',level.size);
    beam=document.createElementNS('http://www.w3.org/2000/svg','svg');
    beam.setAttribute('viewBox','0 0 8 8');beam.setAttribute('aria-hidden','true');beam.classList.add('laser-beam');
    tiles=Array.from({length:64},()=>ui.node('div','','laser-cell'));
    ui.board.replaceChildren(...tiles,beam);paint();
    ui.message(stage===1?'반사판을 눌러 방향을 바꿔 보세요. 빛이 목표에 닿으면 통과합니다.':
      stage===3?'빈 받침대를 누르면 이동식 반사판이 그 위치로 옮겨져요.':
      stage>=4?'필터를 통과한 빛을 같은 색 목표에 연결하세요.':'모든 목표에 빛을 연결하세요.');
  }
  function paint(){
    const focused=document.activeElement?.dataset?.opticsCell;
    const at=(x,y)=>tiles[y*level.size+x];
    for(const tile of tiles){tile.replaceChildren();tile.className='laser-cell';}
    const put=(x,y,text,cls)=>{const tile=at(x,y);tile.textContent=text;tile.classList.add(cls);};
    put(level.source.x,level.source.y,'◆','source');
    for(const [x,y] of level.walls)put(x,y,'■','absorber');
    for(const f of level.filters)put(f.x,f.y,'◈',f.color);
    const trace=traceLaser(level);
    level.targets.forEach((target,index)=>{
      put(target.x,target.y,trace.lit.has(index)?'✦':'◇',trace.lit.has(index)?'lit':'target');
      if(!trace.lit.has(index)&&target.color)at(target.x,target.y).classList.add(target.color);
    });
    function control(x,y,text,label,change){
      const btn=ui.node('button',text,'mirror');btn.dataset.opticsCell=x+','+y;
      btn.setAttribute('aria-label',label);
      btn.onclick=()=>{if(locked)return;change();moves++;ui.pulse(425);paint();};
      at(x,y).append(btn);
      if(focused===btn.dataset.opticsCell)btn.focus({preventScroll:true});
    }
    for(const mirror of level.mirrors){
      control(mirror.x,mirror.y,mirror.slash?'╱':'╲','반사판 회전',()=>{mirror.slash=!mirror.slash;});
      for(const [x,y] of mirror.slots??[]){
        at(x,y).classList.add('mirror-slot');
        if(x!==mirror.x||y!==mirror.y)control(x,y,'·','이 위치로 반사판 이동',()=>{mirror.x=x;mirror.y=y;});
      }
    }
    beam.replaceChildren();
    for(let i=1;i<trace.points.length;i++){
      const [a,b,color]=trace.points[i-1],[x,y]=trace.points[i];
      const line=document.createElementNS(beam.namespaceURI,'line');
      for(const [name,value] of Object.entries({x1:a+.5,y1:b+.5,x2:x+.5,y2:y+.5}))line.setAttribute(name,value);
      line.classList.add(color);beam.append(line);
    }
    ui.hud(['단계',stage+' / '+opticsStages],['목표',trace.lit.size+' / '+level.targets.length],['조작',moves],['점수',score]);
    if(!trace.won)return;
    locked=true;rotate.disabled=true;exit.disabled=true;
    score+=100+Math.max(0,60-moves*5);
    ui.message('모든 목표에 연결했어요!');ui.pulse(680);
    ui.later(650,()=>{
      if(stage===opticsStages){ui.end(score,stage+'단계 클리어 · '+score+'점');return;}
      stage++;start();
    });
  }
  start();
}
