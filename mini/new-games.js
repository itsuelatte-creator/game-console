import { packStageTime, rankSeconds } from '../js/ranking-time.mjs';

export const stopwatchTarget = 70000;
export const stopwatchLimit = 14000;
export const stopwatchMaximum = 70001;
export const stopwatchTicks = ms => Math.round(Math.max(0,Math.min(stopwatchLimit,ms))*10);
export const stopwatchScore = ticks => stopwatchMaximum-Math.abs(stopwatchTarget-ticks);
const seconds = milliseconds => (milliseconds/1000).toFixed(7)+'초';

export function sevenSeconds(ui){
  const timer=ui.node('div',seconds(0),'focus-clock');
  const button=ui.node('button','시작','mini-button primary focus-action');
  ui.board.className='mini-board stopwatch-board';
  const history=ui.node("ol","","stopwatch-history");
  history.setAttribute("aria-label","시도별 측정 시간");
  const target=ui.node('span','목표 7.0000000초','stopwatch-target');
  const face=ui.node('div','','stopwatch-face');
  const ornament=ui.node('span','⚙','stopwatch-gear');
  ornament.setAttribute('aria-hidden','true');
  face.append(ornament,target,timer,button,history);
  ui.board.append(face);
  const records=[];
  let started=null, best=Infinity, bestTicks=0, bestElapsed=0, attempts=0;
  const update=()=>ui.hud(['기회',attempts+' / 3'],['직전 기록',records.length?seconds(records.at(-1)):'—']);
  function stop(at){
    if(started===null)return;
    const elapsed=Math.min(stopwatchLimit,Math.max(0,at-started));
    const ticks=stopwatchTicks(elapsed), error=Math.abs(stopwatchTarget-ticks);
    started=null;attempts++;
    records.push(elapsed);
    history.append(ui.node('li',attempts+'회 · '+seconds(elapsed)));
    if(error<best){best=error;bestTicks=ticks;bestElapsed=elapsed;}
    timer.textContent=seconds(elapsed);button.textContent='다음 시도';
    ui.message((ticks>=stopwatchLimit*10?'시간 초과 · ':'')+'측정 시간 '+seconds(elapsed));
    update();
    if(attempts===3)ui.end(stopwatchScore(bestTicks),'최고 기록 '+seconds(bestElapsed)+' · '+records.map((value,index)=>(index+1)+'회 '+seconds(value)).join(' / '));
  }
  button.onclick=()=>{
    const now=performance.now();
    if(started!==null){stop(now);return;}
    started=now;timer.textContent=seconds(0);button.textContent='멈추기';
    ui.message('시간을 보며 7.0000000초에 맞춰 멈추세요.');
  };
  ui.loop(now=>{if(started===null)return;
    if(now-started>=stopwatchLimit)stop(now);
    else timer.textContent=seconds(now-started);});
  update();
}

export const drivingDifficulty = stage => ({
  interval:Math.max(760,1460-(stage-1)*85),
  travel:Math.max(1100,2350-(stage-1)*105)
});

export function roadWave(previousSafe,stage,random=Math.random){
  const options=[0,1,2].filter(lane=>Math.abs(lane-previousSafe)<=1);
  const safe=options[Math.floor(random()*options.length)];
  const blocked=[0,1,2].filter(lane=>lane!==safe);
  const hazardCount=stage>=3&&random()<Math.min(.85,.3+stage*.045)?2:1;
  if(random()<.5)blocked.reverse();
  const hazards=blocked.slice(0,hazardCount).map(lane=>({lane,type:'barrier'}));
  const item=random();
  if(item<.24)hazards.push({lane:safe,type:item<.08?'shield':item<.16?'slow':'coin'});
  return {safe,hazards};
}
export function driving(ui){
  const road=ui.node('div','','driving-road');
  const car=ui.node('div','','drive-car');
  const landscape=ui.node('div','','drive-landscape');
  landscape.setAttribute('aria-hidden','true');
  for(const side of ['left','right']){
    const verge=ui.node('div','','drive-verge '+side);
    for(let i=0;i<5;i++){
      const tree=ui.node('span','','drive-tree');
      tree.style.setProperty('--tree-index',i);verge.append(tree);
    }
    landscape.append(verge);
  }
  car.setAttribute('aria-label','내 자동차');
  const markers=Array.from({length:12},(_,i)=>[-1,1].map(side=>{
    const mark=ui.node('span','','drive-lane-mark');
    road.append(mark);return {mark,i,side};
  })).flat();
  const roadWidth=y=>.23+.77*y;
  const laneX=(lane,y)=>50+(lane-1)*roadWidth(y)*100/3;
  const position=(element,lane,y)=>element.style.left=laneX(lane,y)+'%';
  road.append(car);ui.board.className='mini-board driving-board';ui.board.append(landscape);landscape.append(road);
  let lane=1,safe=1,health=3,shield=false,slow=0,coinPoints=0,distance=0,stage=1;
  let last,nextWave,active=[],ending=false;
  function steer(target){
    lane=Math.min(2,Math.max(0,target));
    car.style.setProperty('--lane',lane);position(car,lane,.79);
  }
  for(const [label,step] of [['왼쪽 차선',-1],['오른쪽 차선',1]]){
    const move=()=>steer(lane+step);
    const button=ui.control(label,event=>{if(!event.detail)move();});
    button.addEventListener('pointerdown',event=>{
      if(event.isPrimary&&event.button===0)move();
    },{signal:ui.signal});
  }
  ui.directions(direction=>{if(direction==='left'||direction==='right')steer(lane+(direction==='left'?-1:1));});
  road.onclick=event=>{
    const rect=road.getBoundingClientRect();
    const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
    const x=(event.clientX-rect.left)/rect.width;
    steer(Math.round(1+(x-.5)*3/roadWidth(y)));
  };
  function addWave(){
    const wave=roadWave(safe,stage);
    safe=wave.safe;
    for(const item of wave.hazards){
      const element=ui.node('div',({barrier:'▰',shield:'⬡',slow:'◷',coin:'●'})[item.type],'drive-object '+item.type);
      element.style.setProperty('--lane',item.lane);position(element,item.lane,0);road.append(element);
      active.push({...item,element,progress:0});
    }
  }
  function collect(type){
    if(type==='barrier'){
      if(shield){shield=false;ui.message('보호막이 충돌을 막았어요.');}
      else{
        health--;
        car.classList.remove('crashed');void car.offsetWidth;car.classList.add('crashed');
        ui.message('장애물과 충돌했어요.');
      }
    }else if(type==='shield'){shield=true;ui.message('보호막 · 충돌 한 번 방어');}
    else if(type==='slow'){slow=4000;ui.message('슬로우 · 4초 동안 감속');}
    else{coinPoints+=50;ui.message('코인 +50점');}
  }
  const meters=()=>Math.floor(distance/100);
  const totalScore=()=>meters()+coinPoints;
  function updateHud(){
    ui.hud(['단계',stage],['점수',totalScore().toLocaleString('ko-KR')+'점'],
      ['거리',meters()+'m'],['내구도',health+' / 3'],['아이템',shield?'보호막':slow>0?'슬로우':'—']);
  }
  steer(lane);updateHud();ui.message('차선을 바꿔 장애물을 피하세요.');
  ui.loop(now=>{
    if(ending)return;
    last??=now;nextWave??=now+800;
    const dt=Math.min(50,Math.max(0,now-last));last=now;
    const speed=(slow>0?.64:1)*Math.min(2.3,1+(stage-1)*.13);
    slow=Math.max(0,slow-dt);
    distance+=dt*speed;
    for(const {mark,i,side} of markers){
      const depth=((i/12+distance/11500)%1)**1.65;
      mark.style.top=depth*100+'%';
      mark.style.left=50+side*roadWidth(depth)*100/6+'%';
      mark.style.setProperty('--mark-scale',.25+depth);
    }
    landscape.style.setProperty("--scenery-scroll",(distance/11)%520);
    stage=1+Math.floor(distance/12000);
    const tuning=drivingDifficulty(stage);
    if(now>=nextWave){addWave();nextWave=now+tuning.interval/speed;}
    for(const obstacle of active){
      obstacle.progress+=dt*speed/tuning.travel;
      const depth=Math.max(0,Math.min(1,obstacle.progress))**1.35;
      obstacle.element.style.top=(depth*83-4)+'%';
      position(obstacle.element,obstacle.lane,depth*.79);
      obstacle.element.style.setProperty('--depth-scale',.28+depth*.72);
      if(obstacle.progress<1)continue;
      if(lane===obstacle.lane)collect(obstacle.type);
      obstacle.element.remove();
      if(health===0){
        ending=true;
        updateHud();
        ui.later(570,()=>ui.end(totalScore(),stage+'단계 · '+meters()+'m 주행'));
        return;
      }
    }
    active=active.filter(item=>item.progress<1);
    updateHud();
  });
}

export const gorillaLevels = Array.from({length:30},(_,index)=>{
  const columns=Math.min(12,index+3);
  const seconds=index<10?15-index:6-(index-9)*.15;
  return [columns**2,seconds];
});
export function gorillaRound(stage,random=Math.random){
  const [count,seconds]=gorillaLevels[stage-1];
  return {count,columns:Math.sqrt(count),seconds,target:Math.floor(random()*count)};
}
export function findGorilla(ui){
  let stage=1,cleared=0,total=0,started,deadline,locked=false,tiles;
  function finish(){
    ui.end(packStageTime(cleared,total),cleared+'단계 클리어 · '+rankSeconds(total));
  }
  function begin(){
    const round=gorillaRound(stage);
    ui.board.className='mini-board gorilla-board';
    ui.board.style.setProperty('--columns',round.columns);
    ui.board.replaceChildren();
    started=performance.now();deadline=started+round.seconds*1000;locked=false;
    tiles=Array.from({length:round.count},(_,index)=>{
      const tile=ui.node('button','','gorilla-tile');
      tile.setAttribute('aria-label','고릴라 '+(index+1));
      const face=ui.node('span','🦍',index===round.target?'':'gorilla-motion');
      face.setAttribute('aria-hidden','true');
      face.style.setProperty('--wave',(510+Math.random()*390)+'ms');
      face.style.setProperty('--offset',(-Math.random()*700)+'ms');
      tile.append(face);ui.board.append(tile);
      tile.onclick=()=>{
        const now=performance.now();
        if(locked||now>=deadline)return;
        if(index!==round.target){
          deadline-=1250;
          tile.classList.add('wrong');ui.later(280,()=>tile.classList.remove('wrong'));
          ui.message('움직였어요! 남은 시간 −1.25초');
          return;
        }
        locked=true;cleared=stage;total+=now-started;
        tile.classList.add('correct');ui.message('찾았어요!');
        if(stage===gorillaLevels.length){ui.later(450,finish);return;}
        ui.later(550,()=>{stage++;begin();});
      };
      return tile;
    });
    ui.message('움직이지 않는 한 마리를 찾으세요.');
  }
  begin();
  ui.loop(now=>{
    const left=Math.max(0,deadline-now);
    ui.hud(['단계',stage+' / '+gorillaLevels.length],['고릴라',tiles.length+'마리'],['남은 시간',(left/1000).toFixed(1)+'초']);
    if(!left&&!locked)finish();
  });
}
