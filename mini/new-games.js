import { packStageTime, rankSeconds } from '../js/ranking-time.mjs';

export const stopwatchTarget = 70000;
export const stopwatchLimit = 14000;
export const stopwatchMaximum = 70001;
export const stopwatchTicks = ms => Math.round(Math.max(0,Math.min(stopwatchLimit,ms))*10);
export const stopwatchScore = ticks => stopwatchMaximum-Math.abs(stopwatchTarget-ticks);
const seconds = ticks => (ticks/10000).toFixed(4)+'초';

export function sevenSeconds(ui){
  const timer=ui.node('div',seconds(0),'focus-clock');
  const button=ui.node('button','시작','mini-button primary focus-action');
  ui.board.className='mini-board stopwatch-board';
  const history=ui.node("ol","","stopwatch-history");
  history.setAttribute("aria-label","시도별 측정 시간");
  ui.board.append(timer,button,history);
  const records=[];
  let started=null, best=Infinity, bestTicks=0, attempts=0;
  const update=()=>ui.hud(['기회',attempts+' / 3'],['직전 기록',records.length?seconds(records.at(-1)):'—']);
  function stop(at){
    if(started===null)return;
    const ticks=stopwatchTicks(at-started), error=Math.abs(stopwatchTarget-ticks);
    started=null;attempts++;
    records.push(ticks);
    history.append(ui.node('li',attempts+'회 · '+seconds(ticks)));
    if(error<best){best=error;bestTicks=ticks;}
    timer.textContent=seconds(ticks);button.textContent='다음 시도';
    ui.message((ticks>=stopwatchLimit*10?'시간 초과 · ':'')+'측정 시간 '+seconds(ticks));
    update();
    if(attempts===3)ui.end(stopwatchScore(bestTicks),'최고 기록 '+seconds(bestTicks)+' · '+records.map((value,index)=>(index+1)+'회 '+seconds(value)).join(' / '));
  }
  button.onclick=()=>{
    const now=performance.now();
    if(started!==null){stop(now);return;}
    started=now;timer.textContent=seconds(0);button.textContent='멈추기';
    ui.message('7초라고 느껴지는 순간 멈추세요.');
  };
  ui.loop(now=>{if(started===null)return;
    if(now-started>=stopwatchLimit)stop(now);
    else timer.textContent=seconds(stopwatchTicks(now-started));});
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
  road.append(car);ui.board.className='mini-board driving-board';ui.board.append(landscape);landscape.append(road);
  let lane=1,safe=1,health=3,shield=false,slow=0,score=0,distance=0,stage=1;
  let last,nextWave,active=[],ending=false;
  function steer(target){
    lane=Math.min(2,Math.max(0,target));
    car.style.setProperty('--lane',lane);
  }
  ui.control('왼쪽 차선',()=>steer(lane-1));ui.control('오른쪽 차선',()=>steer(lane+1));
  ui.directions(direction=>{if(direction==='left'||direction==='right')steer(lane+(direction==='left'?-1:1));});
  road.onclick=event=>{
    const rect=road.getBoundingClientRect();
    steer(Math.floor((event.clientX-rect.left)/rect.width*3));
  };
  function addWave(){
    const wave=roadWave(safe,stage);
    safe=wave.safe;
    for(const item of wave.hazards){
      const element=ui.node('div',({barrier:'▰',shield:'⬡',slow:'◷',coin:'●'})[item.type],'drive-object '+item.type);
      element.style.setProperty('--lane',item.lane);road.append(element);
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
    else{score+=50;ui.message('코인 +50점');}
  }
  steer(lane);ui.message('차선을 바꿔 장애물을 피하세요.');
  ui.loop(now=>{
    if(ending)return;
    last??=now;nextWave??=now+800;
    const dt=Math.min(50,Math.max(0,now-last));last=now;
    const speed=(slow>0?.64:1)*Math.min(2.3,1+(stage-1)*.13);
    slow=Math.max(0,slow-dt);
    distance+=dt*speed;
    road.style.setProperty("--road-scroll",(distance/14)%44+"px");
    landscape.style.setProperty("--scenery-scroll",(distance/11)%520);
    stage=1+Math.floor(distance/12000);
    const tuning=drivingDifficulty(stage);
    if(now>=nextWave){addWave();nextWave=now+tuning.interval/speed;}
    for(const obstacle of active){
      obstacle.progress+=dt*speed/tuning.travel;
      obstacle.element.style.top=(obstacle.progress*83-4)+'%';
      if(obstacle.progress<1)continue;
      if(lane===obstacle.lane)collect(obstacle.type);
      obstacle.element.remove();
      if(health===0){
        ending=true;
        ui.hud(['단계',stage],['거리',Math.floor(distance/100)+'m'],['내구도','0 / 3']);
        ui.later(570,()=>ui.end(Math.floor(distance/100)+score,stage+'단계 · '+Math.floor(distance/100)+'m 주행'));
        return;
      }
    }
    active=active.filter(item=>item.progress<1);
    ui.hud(['단계',stage],['거리',Math.floor(distance/100)+'m'],['내구도',health+' / 3'],['아이템',shield?'보호막':slow>0?'슬로우':'—']);
  });
}

export const gorillaLevels = [[9,15],[12,14],[16,13],[20,12],[24,11],[25,10],[30,9],[36,8],[42,7],[48,6]];
export function gorillaRound(stage,random=Math.random){
  const [count,seconds]=gorillaLevels[stage-1];
  return {count,seconds,target:Math.floor(random()*count)};
}
export function findGorilla(ui){
  let stage=1,cleared=0,total=0,started,deadline,locked=false,tiles;
  function finish(){
    ui.end(packStageTime(cleared,total),cleared+'단계 클리어 · '+rankSeconds(total));
  }
  function begin(){
    const round=gorillaRound(stage);
    ui.board.className='mini-board gorilla-board';
    let rows=Math.floor(Math.sqrt(round.count));
    while(round.count%rows!==0)rows--;
    ui.board.style.setProperty('--columns',round.count/rows);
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
