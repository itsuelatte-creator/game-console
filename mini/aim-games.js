const archeryStageEnds = [3,6,10];
const archeryStages = archeryStageEnds.length;
const archeryArrows = archeryStageEnds.at(-1);
const archeryShotLimit = 10000;
export function arrowScore(x,y){
  const distance=Math.hypot(x,y);
  return distance>1 ? 0 : Math.max(1,10-Math.floor(distance*10));
}
export const streakBonus = streak => Math.max(0,streak-1)*2;

export function archery(ui){
  const target=ui.node('div','','archery-field');
  const lineX=ui.node('span','','archery-line x'),lineY=ui.node('span','','archery-line y');
  target.setAttribute('role','button');target.tabIndex=0;
  target.setAttribute('aria-label','과녁을 눌러 상하 조준을 고정하세요.');
  const scene=ui.node('span','','archery-scene'), disk=ui.node('span','','archery-disk');
  const bow=ui.node('span','','archery-bow'), reticle=ui.node('span','','archery-reticle');
  for(const feature of [scene,disk,bow,reticle])feature.setAttribute('aria-hidden','true');
  target.append(scene,disk,bow,lineX,lineY,reticle);
  const wall=ui.node('ol','','archery-shot-wall');
  wall.setAttribute('aria-label','화살별 명중 점수');
  const entries=Array.from({length:archeryArrows},(_,index)=>{
    const item=ui.node('li','','archery-shot');
    const score=ui.node('strong','—','archery-shot-score');
    item.append(ui.node('small',String(index+1)+'번'),score);
    wall.append(item);return score;
  });
  const countdown=ui.node('div','남은 시간 10초','archery-countdown');
  ui.board.className='mini-board archery-board';ui.board.append(countdown,target,wall);
  let start=performance.now(), phase='vertical', x=0,y=0,lastY=0, total=0, arrows=0, streak=0, best=0;
  let deadline=start+archeryShotLimit;
  const stage=()=>archeryStageEnds.findIndex(end=>arrows<end)+1||archeryStages;
  const tracks=now=>Math.sin((now-start)/1000*(2.75+(stage()-1)*.92))*1.24;
  const position=value=>50+value*40;
  function draw(){
    const horizontal=position(x)+'%',vertical=position(y)+'%';
    target.style.setProperty('--aim-x',horizontal);target.style.setProperty('--aim-y',vertical);
    lineX.style.left=horizontal;lineY.style.top=vertical;
  }
  function hud(){
    ui.hud(['단계',stage()+' / '+archeryStages],['화살',arrows+' / '+archeryArrows],['점수',total],['10점 연속',streak]);
  }
  function release(){
    if(phase==='impact')return;
    const now=performance.now();
    if(now>=deadline){settle(0,true);return;}
    if(phase==='vertical'){
      lastY=tracks(now);y=lastY;x=0;phase='horizontal';start=now;
      target.setAttribute('aria-label','과녁을 눌러 발사하세요.');ui.message('좌우 조준선을 맞추고 과녁을 다시 누르세요.');draw();
      return;
    }
    x=tracks(now);y=lastY;draw();
    settle(arrowScore(x,y));
  }
  function settle(points,expired=false){
    if(expired)updateClock(deadline);
    streak=points===10?streak+1:0;best=Math.max(best,streak);
    const bonus=streakBonus(streak);
    entries[arrows].textContent=points+"점";
    total+=points+bonus;arrows++;
    phase='impact';
    if(points){
      const mark=ui.node('span','','archery-mark visible');
      mark.style.left=position(x)+'%';mark.style.top=position(y)+'%';
      mark.setAttribute('aria-hidden','true');target.append(mark);
    }
    ui.pulse(points===10?660:390);
    const feedback=expired?'시간 초과 · 0점':points===0?'과녁 밖 · 0점':points+'점'+(bonus?' · 연속 보너스 +'+bonus:'');
    ui.message(feedback);hud();
    ui.later(520,()=>{
      if(arrows===archeryArrows){ui.end(total,'3단계 완료 · '+total+'점 · 최고 10점 연속 '+best+'회');return;}
      phase='vertical';start=performance.now();deadline=start+archeryShotLimit;x=0;y=0;
      updateClock(start);
      target.setAttribute('aria-label','과녁을 눌러 상하 조준을 고정하세요.');
      ui.message(archeryStageEnds.includes(arrows)?'다음 단계 · 조준선이 더 빨라졌어요.':'다음 화살의 상하 위치를 맞추세요.');
    });
  }
  target.onclick=release;
  target.onkeydown=event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)release();}
  };
  ui.message('먼저 상하 조준선을 가운데에 맞추세요.');
  function updateClock(now){
    const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    countdown.textContent='남은 시간 '+seconds+'초';
    countdown.dataset.urgent=String(seconds<=3);
  }
  hud();draw();
  ui.loop(now=>{
    if(phase==='impact')return;
    updateClock(now);
    if(now>=deadline){settle(0,true);return;}
    if(phase==='vertical')y=tracks(now);
    if(phase==='horizontal')x=tracks(now);
    if(phase!=='impact')draw();
  });
}

const width=360,height=476,radius=16,line=Math.sqrt(3)*radius, shooterY=448,danger=415;
const collisionRadius=radius*1.96;

export function bubbleGuide(angle, bubbles) {
  let x=width/2,y=shooterY,vx=Math.sin(angle);
  const vy=-Math.cos(angle), points=[{x,y}];
  while(y>radius){
    const wall=vx<0?radius:width-radius;
    const toCeiling=(radius-y)/vy;
    const toWall=vx===0?Infinity:(wall-x)/vx;
    const segment=Math.min(toWall,toCeiling);
    let closest=segment, blocked=false;
    for(const bubble of bubbles){
      const dx=bubble.x-x,dy=bubble.y-y;
      const projection=dx*vx+dy*vy;
      const discriminant=collisionRadius**2-(dx*dx+dy*dy-projection**2);
      if(discriminant<0)continue;
      const edge=Math.sqrt(discriminant);
      if(projection+edge<0)continue;
      const hit=Math.max(0,projection-edge);
      if(hit<=closest){closest=hit;blocked=true;}
    }
    x+=vx*closest;y+=vy*closest;
    points.push({x,y});
    if(blocked||toCeiling<=toWall)break;
    x=wall;vx=-vx;
  }
  return points;
}
const colors=['#ff7496','#75dbff','#ffd56c','#80ec9a','#bc92ff','#ff9b68'];
const glyphs=['●','◆','▲','■','✦','✚'];
const key=(row,col)=>row+':'+col;
const columns=row=>row%2?10:11;
const center=(row,col,offset)=>({x:radius+2+col*radius*2+(row%2?radius:0),y:offset+row*line});
const pick=(items,random=Math.random)=>items[Math.floor(random()*items.length)];

export function bubbleNeighbors(row,col){
  const skew=row%2?0:-1;
  return [[row,col-1],[row,col+1],[row-1,col+skew],[row-1,col+skew+1],[row+1,col+skew],[row+1,col+skew+1]];
}
function connected(board,origins,accept){
  const found=new Set(origins), queue=[...origins];
  for(let i=0;i<queue.length;i++){
    const bubble=board.get(queue[i]);
    for(const [row,col] of bubbleNeighbors(bubble.row,bubble.col)){
      const id=key(row,col),next=board.get(id);
      if(next&&!found.has(id)&&accept(next)){found.add(id);queue.push(id);}
    }
  }
  return found;
}

export function resolveBubbles(board,attached,top){
  const color=board.get(attached).color;
  const match=connected(board,[attached],next=>next.color===color);
  if(match.size<3)return {popped:0,dropped:0};
  for(const id of match)board.delete(id);
  const anchors=[...board].filter(([,bubble])=>bubble.row===top).map(([id])=>id);
  const supported=connected(board,anchors,()=>true);
  let dropped=0;
  for(const id of board.keys())if(!supported.has(id)){board.delete(id);dropped++;}
  return {popped:match.size,dropped};
}

export function colorBubbles(ui){
  const canvas=ui.node('canvas','','bubble-canvas');
  canvas.width=width;canvas.height=height;canvas.tabIndex=0;
  canvas.setAttribute('aria-label','컬러구슬 게임판. 상단을 누르거나 스페이스바로 발사하세요.');
  const frame=ui.node('div','','bubble-frame');
  const aimLabel=ui.node('label','좌우 조준','bubble-aim-control');
  const aimBar=ui.node('input');
  aimBar.type='range';
  aimBar.min='-118';
  aimBar.max='118';
  aimBar.value='0';
  aimLabel.append(aimBar);
  frame.append(canvas,aimLabel);
  ui.board.className='mini-board bubble-board';ui.board.append(frame);
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Canvas unavailable');
  const board=new Map();
  let bursts=[];
  let top=0,offset=radius+4,stage=1,pops=0,score=0,combo=0,aim=0,current,next,projectile,last,press=null;
  const palette=()=>colors.slice(0,Math.min(6,4+Math.floor((stage-1)/2))).map((_,index)=>index);
  const randomColor=()=>pick(board.size?[...new Set([...board.values()].map(b=>b.color))]:palette());
  function row(rowIndex,fill){
    const available=palette();
    const gap=Math.floor(Math.random()*columns(rowIndex));
    for(let col=0;col<columns(rowIndex);col++){
      if(fill<1&&(col===gap||Math.random()>fill))continue;
      board.set(key(rowIndex,col),{row:rowIndex,col,color:pick(available)});
    }
  }
  function refill(){
    top=0;offset=radius+4;
    for(let rowIndex=0;rowIndex<Math.min(6,3+stage);rowIndex++)row(rowIndex,rowIndex===0?1:Math.min(.95,.73+stage*.04));
  }
  refill();current=randomColor();next=randomColor();
  function setAim(value){
    aim=Math.max(-118,Math.min(118,value))/100;
    aimBar.value=String(Math.round(aim*100));
  }
  aimBar.addEventListener('input',()=>setAim(aimBar.valueAsNumber),{signal:ui.signal});
  function isFireArea(event){
    const rect=canvas.getBoundingClientRect();
    return event.clientY>=rect.top && (event.clientY-rect.top)*height/rect.height<danger;
  }
  function fire(){
    if(projectile)return;
    projectile={x:width/2,y:shooterY,vx:Math.sin(aim),vy:-Math.cos(aim),color:current};
    ui.pulse(410);
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||!isFireArea(event))return;
    press={id:event.pointerId,x:event.clientX,y:event.clientY};
  },{signal:ui.signal});
  canvas.addEventListener('pointerup',event=>{
    if(press?.id!==event.pointerId)return;
    const tap=Math.hypot(event.clientX-press.x,event.clientY-press.y)<=12;
    press=null;
    if(tap&&isFireArea(event))fire();
  },{signal:ui.signal});
  for(const type of ['pointercancel','pointerleave']){
    canvas.addEventListener(type,()=>{press=null;},{signal:ui.signal});
  }
  canvas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight',' ','Enter'].includes(event.key))return;
    event.preventDefault();
    if(event.key===' '||event.key==='Enter')fire();
    else setAim(Math.round(aim*100)+(event.key==='ArrowLeft'?-8:8));
  },{signal:ui.signal});

  function advance(ball,step){
    ball.x+=ball.vx*step;ball.y+=ball.vy*step;
    const wall=width-radius;
    if(ball.x<radius){ball.x=2*radius-ball.x;ball.vx=Math.abs(ball.vx);}
    if(ball.x>wall){ball.x=2*wall-ball.x;ball.vx=-Math.abs(ball.vx);}
    for(const bubble of board.values()){
      const point=center(bubble.row,bubble.col,offset);
      if(Math.hypot(point.x-ball.x,point.y-ball.y)<collisionRadius)return bubble;
    }
    return ball.y<=center(top,0,offset).y?true:null;
  }
  function finish(){
    ui.end(score,stage+'단계 · '+score+'점');
  }
  function attach(hit){
    const options=hit===true ? Array.from({length:columns(top)},(_,col)=>[top,col]):bubbleNeighbors(hit.row,hit.col);
    const available=options.filter(([row,col])=>row>=top&&col>=0&&col<columns(row)&&!board.has(key(row,col)));
    if(!available.length){finish();return false;}
    let closest=Infinity,slot;
    for(const [row,col] of available){
      const point=center(row,col,offset);
      const d=Math.hypot(point.x-projectile.x,point.y-projectile.y);
      if(d<closest){closest=d;slot={row,col};}
    }
    const id=key(slot.row,slot.col);
    board.set(id,{...slot,color:projectile.color});
    projectile=null;
    const before=new Map(board);
    const {popped,dropped}=resolveBubbles(board,id,top);
    if(popped){
      for(const [key,bubble] of before){
        if(board.has(key))continue;
        bursts.push({...center(bubble.row,bubble.col,offset),color:bubble.color,until:performance.now()+420});
      }
    }
    combo=popped?combo+1:0;
    score+=popped*10+dropped*20+Math.max(0,combo-1)*15;
    pops+=popped+dropped;
    stage=1+Math.floor(pops/24);
    if(popped){ui.message(popped+'개 제거'+(dropped?' · '+dropped+'개 낙하':'')+(combo>1?' · '+combo+'연속':''));ui.pulse(530);}
    if(!board.size){score+=100;ui.message('보드 클리어 · +100점');refill();}
    current=[...board.values()].some(b=>b.color===next)?next:randomColor();next=randomColor();
    return true;
  }
  function ball(x,y,color){
    const shine=ctx.createRadialGradient(x-5,y-7,1,x,y,radius+2);
    shine.addColorStop(0,'#fff');shine.addColorStop(.3,colors[color]);shine.addColorStop(1,'#172039');
    ctx.fillStyle=shine;ctx.beginPath();ctx.arc(x,y,radius-1,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fff9';ctx.lineWidth=1.5;ctx.stroke();
    ctx.save();ctx.shadowColor=colors[color];ctx.shadowBlur=7;
    ctx.strokeStyle='#e7ffff';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=1.25;ctx.strokeText(glyphs[color],x,y+1);ctx.restore();
  }
  function draw(now){
    const background=ctx.createLinearGradient(0,0,width,height);
    background.addColorStop(0,'#131f38');background.addColorStop(1,'#1d1742');
    ctx.fillStyle=background;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#8da9ef24';ctx.lineWidth=1;ctx.beginPath();
    for(let x=0;x<width;x+=29){ctx.moveTo(x,0);ctx.lineTo(x,height);}
    for(let y=0;y<height;y+=29){ctx.moveTo(0,y);ctx.lineTo(width,y);}
    ctx.stroke();
    ctx.save();ctx.translate(width/2,shooterY);ctx.rotate(aim);
    const barrel=ctx.createLinearGradient(-13,0,13,0);
    barrel.addColorStop(0,'#60443a');barrel.addColorStop(.36,'#cabc92');barrel.addColorStop(.6,'#637da4');barrel.addColorStop(1,'#3e2945');
    ctx.fillStyle=barrel;ctx.beginPath();ctx.roundRect(-11,-32,22,35,5);ctx.fill();
    ctx.fillStyle='#f3c67a';ctx.fillRect(-12,-29,24,3);ctx.restore();
    ctx.fillStyle='#9b6d55';ctx.beginPath();ctx.roundRect(width/2-24,shooterY+9,48,15,6);ctx.fill();
    ctx.strokeStyle='#e8bc83';ctx.stroke();
    ctx.setLineDash([6,5]);ctx.strokeStyle='#ff8298';ctx.beginPath();ctx.moveTo(0,danger);ctx.lineTo(width,danger);ctx.stroke();ctx.setLineDash([]);
    for(const bubble of board.values()){
      const point=center(bubble.row,bubble.col,offset);
      ball(point.x,point.y,bubble.color);
    }
    if(projectile){
      ctx.save();ctx.globalAlpha=.38;ctx.shadowColor=colors[projectile.color];ctx.shadowBlur=12;
      ctx.strokeStyle=colors[projectile.color];ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(projectile.x,projectile.y);ctx.lineTo(projectile.x-projectile.vx*30,projectile.y-projectile.vy*30);ctx.stroke();ctx.restore();
      ball(projectile.x,projectile.y,projectile.color);
    }
    else{
      const obstacles=Array.from(board.values(),({row,col})=>center(row,col,offset));
      const [start,...path]=bubbleGuide(aim,obstacles);
      ctx.save();
      ctx.strokeStyle='#ffe3a0';ctx.lineWidth=2;ctx.lineCap='round';ctx.setLineDash([5,7]);
      ctx.beginPath();ctx.moveTo(start.x,start.y);
      for(const point of path)ctx.lineTo(point.x,point.y);
      ctx.stroke();ctx.restore();
      ball(width/2,shooterY,current);
    }
    ctx.strokeStyle='#a4b7e9';ctx.lineWidth=2;ctx.beginPath();ctx.arc(width-24,shooterY,19,0,Math.PI*2);ctx.stroke();
    ball(width-24,shooterY,next);
    bursts=bursts.filter(effect=>effect.until>now);
    for(const effect of bursts){
      const progress=1-(effect.until-now)/420;
      ctx.save();ctx.globalAlpha=1-progress;ctx.fillStyle=colors[effect.color];
      for(let i=0;i<7;i++){
        const angle=i*Math.PI*2/7, radius=6+progress*28;
        ctx.beginPath();ctx.arc(effect.x+Math.cos(angle)*radius,effect.y+Math.sin(angle)*radius,3*(1-progress)+1,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  }
  ui.message('하단 막대로 조준하고, 점선 위를 눌러 발사하세요.');
  ui.loop(now=>{
    last??=now;
    const dt=Math.min(40,Math.max(0,now-last));last=now;
    offset+=dt/1000*Math.min(8,2+stage*.48);
    if(center(top,0,offset).y>=radius+line+4){top--;row(top,1);}
    if(projectile){
      let remaining=dt*.55;
      while(remaining>0&&projectile){
        const step=Math.min(4,remaining);remaining-=step;
        const hit=advance(projectile,step);
        if(hit&&!attach(hit))return;
      }
    }
    if([...board.values()].some(b=>center(b.row,b.col,offset).y+radius>=danger)){finish();return;}
    draw(now);
    ui.hud(['단계',stage],['점수',score],['제거',pops],['연속',combo]);
  });
}
