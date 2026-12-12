const WIDTH=360, HEIGHT=365;
const GOAL_X=54, GOAL_Y=57, GOAL_W=252, GOAL_H=114;
const SPOT={x:180,y:312};
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const between=(random)=>2*random()-1;
export const attemptsPerStage=5;
export const goalsToAdvance=3;
export const penaltyStride=10000;

export function penaltyDifficulty(stage){
  return {
    aimTime:Math.max(4500,9500-(stage-1)*420),
    reaction:Math.max(72,270-(stage-1)*20),
    diveSpeed:Math.min(1.62,.74+(stage-1)*.088),
    reach:Math.min(.27,.14+(stage-1)*.013),
    reading:Math.min(.92,.24+(stage-1)*.074)
  };
}

export function penaltyScore(stage,goals){
  return stage*penaltyStride+Math.min(goals,penaltyStride-1);
}

export function resolvePenalty({x,y,power,curve,stage},random=Math.random){
  const tuning=penaltyDifficulty(stage);
  const flight=mix(760,365,power/100);
  const swerve=curve*.32;
  const accuracy=mix(.34,.12,tuning.reading);
  const targetX=clamp(x-swerve+swerve*tuning.reading+between(random)*accuracy,-.94,.94);
  const targetY=clamp(y+between(random)*accuracy*.83,.13,.89);
  const available=Math.max(0,(flight-tuning.reaction)/1000)*tuning.diveSpeed;
  const deltaX=targetX,deltaY=targetY-.42;
  const range=Math.hypot(deltaX,deltaY*.84);
  const fraction=range>0?Math.min(1,available/range):1;
  const keeperX=deltaX*fraction;
  const keeperY=.42+deltaY*fraction;
  const onTarget=Math.abs(x)<.95&&y>.06&&y<.94;
  const saved=onTarget&&Math.hypot(keeperX-x,(keeperY-y)*.84)<=tuning.reach;
  return {flight,swerve,keeperX,keeperY,reaction:tuning.reaction,result:!onTarget?"wide":saved?"saved":"goal"};
}

function goalPoint(x,y){
  return {x:GOAL_X+(x+1)*GOAL_W/2,y:GOAL_Y+(1-y)*GOAL_H};
}

export function pathPoint(target,swerve,t){
  return {
    x:mix(SPOT.x,target.x,t)-Math.sin(t*Math.PI)*swerve*GOAL_W*.72,
    y:mix(SPOT.y,target.y,t)-Math.sin(t*Math.PI)*36
  };
}

export function bendPenaltyPath(swerve,dragX,t){
  const scale=Math.sin(t*Math.PI)*GOAL_W*.72;
  return scale>0 ? clamp(swerve-dragX/scale,-.32,.32) : swerve;
}

function nearestPathStep(target,swerve,point){
  let nearest=null,distance=15;
  for(let i=4;i<=16;i++){
    const t=i/20, sample=pathPoint(target,swerve,t);
    const gap=Math.hypot(sample.x-point.x,sample.y-point.y);
    if(gap<distance){nearest=t;distance=gap;}
  }
  return nearest;
}

export function penaltyKick(ui){
  const canvas=ui.node("canvas","","penalty-canvas");
  canvas.width=WIDTH*2;canvas.height=HEIGHT*2;
  canvas.tabIndex=0;
  canvas.setAttribute("aria-label","골대에서 조준 위치를 선택하고 점선을 좌우로 끌어 공을 휘게 하세요. 키보드는 방향키로 조준하고 Shift와 좌우 방향키로 구질을 바꿀 수 있습니다.");
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);
  ui.board.className="mini-board penalty-board";
  ui.board.append(canvas);

  function slider(label,min,max,value){
    const wrapper=ui.node("label","","penalty-field");
    const readout=ui.node("output");
    const range=ui.node("input");
    range.type="range";range.min=min;range.max=max;range.value=value;
    const showValue=()=>{readout.textContent=range.value;};
    range.addEventListener("input",showValue,{signal:ui.signal});showValue();
    wrapper.append(ui.node("span",label),range,readout);
    return {wrapper,range};
  }
  function select(label,choices){
    const wrapper=ui.node("label","","penalty-field penalty-select");
    const input=ui.node("select");
    for(const [value,name] of choices)input.add(new Option(name,value));
    wrapper.append(ui.node("span",label),input);
    return {wrapper,input};
  }
  const power=slider("속도",0,100,68);
  const stance=select("키커 위치",[[-1,"공 왼쪽 뒤"],[1,"공 오른쪽 뒤"]]);
  const fields=[power,stance];
  const options=ui.node("section","","penalty-options");
  options.setAttribute("aria-label","슛 조절");
  options.append(...fields.map(field=>field.wrapper));
  ui.board.append(options);

  const aim={x:0,y:.48,swerve:0};
  let drag=null;
  let stage=1,shots=0,stageGoals=0,totalGoals=0,deadline,last,shot=null,feedbackUntil=0,gameOver=false;
  const kick=ui.control("슛!",()=>{
    const now=performance.now();
    if(gameOver||shot||feedbackUntil||deadline===undefined||now>=deadline)return;
    const input={x:aim.x,y:aim.y,power:Number(power.range.value),curve:aim.swerve/.32,stage};
    shot={started:now,target:goalPoint(aim.x,aim.y),...resolvePenalty(input)};
    drag=null;
    ui.message("키커가 달려갑니다!");
  });

  const canAim=()=>!shot&&!feedbackUntil&&!gameOver;
  function pointAt(event){
    const r=canvas.getBoundingClientRect();
    return {x:(event.clientX-r.left)*WIDTH/r.width,y:(event.clientY-r.top)*HEIGHT/r.height};
  }
  function selectTarget(point){
    aim.x=clamp((point.x-GOAL_X)*2/GOAL_W-1,-1,1);
    aim.y=clamp(1-(point.y-GOAL_Y)/GOAL_H,0,1);
  }
  canvas.addEventListener("pointerdown",event=>{
    if(!canAim()||!event.isPrimary||event.button!==0)return;
    const point=pointAt(event);
    const inside=point.x>=GOAL_X&&point.x<=GOAL_X+GOAL_W&&point.y>=GOAL_Y&&point.y<=GOAL_Y+GOAL_H;
    const step=nearestPathStep(goalPoint(aim.x,aim.y),aim.swerve,point);
    if(!inside&&step===null)return;
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:point.x,swerve:aim.swerve,step,inside,bent:false};
    if(inside&&step===null)selectTarget(point);
  },{signal:ui.signal});
  canvas.addEventListener("pointermove",event=>{
    if(!canAim()||drag?.id!==event.pointerId)return;
    const point=pointAt(event);
    if(drag.step===null)selectTarget(point);
    else if(drag.bent||Math.abs(point.x-drag.x)>=5){
      drag.bent=true;
      aim.swerve=bendPenaltyPath(drag.swerve,point.x-drag.x,drag.step);
    }
  },{signal:ui.signal});
  canvas.addEventListener("pointerup",event=>{
    if(canAim()&&drag?.id===event.pointerId&&drag.inside&&!drag.bent)selectTarget(pointAt(event));
  },{signal:ui.signal});
  for(const type of ["pointerup","pointercancel","lostpointercapture"]){
    canvas.addEventListener(type,event=>{if(drag?.id===event.pointerId)drag=null;},{signal:ui.signal});
  }
  canvas.addEventListener("keydown",event=>{
    if(!canAim()||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","0"].includes(event.key))return;
    event.preventDefault();
    if(event.key==="0")aim.swerve=0;
    else if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
      const direction=event.key==="ArrowLeft"?-1:1;
      if(event.shiftKey)aim.swerve=clamp(aim.swerve-direction*.05,-.32,.32);
      else aim.x=clamp(aim.x+direction*.08,-1,1);
    }else aim.y=clamp(aim.y+(event.key==="ArrowUp"?.08:-.08),0,1);
  },{signal:ui.signal});

  function registerAttempt(result,now){
    shots++;
    if(result==="goal"){stageGoals++;totalGoals++;}
    ui.message(({goal:"골!",saved:"골키퍼 선방!",wide:"골대를 벗어났어요.",timeout:"시간 초과"})[result]);
    feedbackUntil=now+800;
  }

  function person(x,y,scale,jersey,pose=0,lean=0){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle="#101c2f72";ctx.beginPath();ctx.ellipse(0,18,16,4,0,0,Math.PI*2);ctx.fill();
    ctx.rotate(lean);
    ctx.lineCap="round";ctx.lineWidth=7;ctx.strokeStyle="#f2b68f";
    ctx.beginPath();ctx.moveTo(-8,-20);ctx.lineTo(-17,-12-pose*5);ctx.moveTo(8,-20);ctx.lineTo(17,-13+pose*5);ctx.stroke();
    const shirt=ctx.createLinearGradient(-10,0,11,0);
    shirt.addColorStop(0,"#0e2149");shirt.addColorStop(.62,jersey);shirt.addColorStop(1,"#e4f6ff");
    ctx.fillStyle=shirt;ctx.beginPath();ctx.roundRect(-10,-26,20,22,5);ctx.fill();
    ctx.strokeStyle="#1a2440";ctx.beginPath();ctx.moveTo(-5,-6);ctx.lineTo(-8-pose*12,15);ctx.moveTo(5,-6);ctx.lineTo(8+pose*12,15-pose*9);ctx.stroke();
    const skin=ctx.createRadialGradient(-2,-37,1,0,-33,9);
    skin.addColorStop(0,"#ffe3bc");skin.addColorStop(1,"#a56650");
    ctx.fillStyle=skin;ctx.beginPath();ctx.arc(0,-33,8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#20243a";ctx.beginPath();ctx.arc(0,-35,7,Math.PI,2*Math.PI);ctx.fill();
    ctx.restore();
  }

  const stadium=ui.node("canvas");
  stadium.width=WIDTH*2;stadium.height=HEIGHT*2;
  const scene=stadium.getContext("2d");
  scene.scale(2,2);
  function paintStadium(){
    const sky=scene.createLinearGradient(0,0,0,185);
    sky.addColorStop(0,"#0d1735");sky.addColorStop(1,"#415780");
    scene.fillStyle=sky;scene.fillRect(0,0,WIDTH,HEIGHT);
    for(let i=0;i<34;i++){
      scene.globalAlpha=.25+(i%4)*.15;scene.fillStyle="#e4f6ff";
      scene.fillRect((i*91+43)%WIDTH,(i*17)%39,i%8===0?2:1,1);
    }
    scene.globalAlpha=1;
    for(let row=0;row<4;row++){
      const y=50+row*29;
      scene.strokeStyle=["#5b7794","#354864","#243a58","#1c334c"][row];
      scene.lineWidth=17;
      scene.beginPath();scene.ellipse(WIDTH/2,y,211,19,0,0,Math.PI);scene.stroke();
      for(let i=0;i<185;i++){
        const x=i*67%WIDTH;
        const tier=y+Math.sqrt(1-((x-180)/211)**2)*19;
        scene.fillStyle=["#d6ab7773","#b5dbf677","#776294a0","#080e2cf2"][i%4];
        scene.fillRect(x,tier+(i%11)-5,1.25,2);
      }
    }
    const grass=scene.createLinearGradient(0,151,0,HEIGHT);
    grass.addColorStop(0,"#3a6a4a");grass.addColorStop(.57,"#508044");grass.addColorStop(1,"#203e30");
    scene.fillStyle=grass;scene.fillRect(0,151,WIDTH,HEIGHT-151);
    for(let i=-3;i<=3;i+=2){
      scene.fillStyle="#c9e78826";scene.beginPath();
      scene.moveTo(180+i*21,151);scene.lineTo(180+(i+1)*21,151);
      scene.lineTo(180+(i+1)*88,HEIGHT);scene.lineTo(180+i*88,HEIGHT);scene.fill();
    }
    for(let i=0;i<1250;i++){
      scene.fillStyle=i%2?"#d8f3a41b":"#132b2352";
      scene.fillRect(i*73%WIDTH,152+i*57%(HEIGHT-152),i%3+1,1);
    }
    scene.lineWidth=2;scene.strokeStyle="#f4fff3ba";scene.beginPath();
    scene.moveTo(0,171);scene.lineTo(WIDTH,171);
    scene.moveTo(54,171);scene.lineTo(22,227);scene.lineTo(338,227);scene.lineTo(306,171);
    scene.moveTo(0,270);scene.lineTo(WIDTH,270);
    scene.stroke();
    scene.beginPath();scene.ellipse(180,266,63,19,0,.15,Math.PI-.15);scene.stroke();
    scene.fillStyle="#f0ffeeaa";scene.beginPath();scene.ellipse(180,239,6,2.4,0,0,Math.PI*2);scene.fill();

    scene.fillStyle="#14294252";scene.fillRect(GOAL_X,GOAL_Y,GOAL_W,GOAL_H);
    scene.lineWidth=.72;scene.strokeStyle="#e4efffb3";scene.beginPath();
    for(let offset=0;offset<=GOAL_W;offset+=8){
      scene.moveTo(GOAL_X+offset,GOAL_Y);
      scene.lineTo(GOAL_X+7+offset*(GOAL_W-14)/GOAL_W,GOAL_Y+GOAL_H-10);
    }
    for(let offset=0;offset<=GOAL_H;offset+=7){
      scene.moveTo(GOAL_X,GOAL_Y+offset);
      scene.lineTo(GOAL_X+GOAL_W,GOAL_Y+offset);
    }
    scene.stroke();
    scene.lineWidth=6;scene.strokeStyle="#9aafc9";scene.beginPath();
    scene.moveTo(GOAL_X+7,GOAL_Y+GOAL_H-9);scene.lineTo(GOAL_X+7,GOAL_Y+6);
    scene.lineTo(GOAL_X+GOAL_W-7,GOAL_Y+6);scene.lineTo(GOAL_X+GOAL_W-7,GOAL_Y+GOAL_H-9);scene.stroke();
    scene.lineWidth=4;scene.strokeStyle="#f5f7ff";scene.beginPath();
    scene.moveTo(GOAL_X,GOAL_Y+GOAL_H);scene.lineTo(GOAL_X,GOAL_Y);
    scene.lineTo(GOAL_X+GOAL_W,GOAL_Y);scene.lineTo(GOAL_X+GOAL_W,GOAL_Y+GOAL_H);scene.stroke();
    for(const x of [33,327]){
      const light=scene.createRadialGradient(x,32,4,x,32,62);
      light.addColorStop(0,"#c1edffa8");light.addColorStop(1,"#9be7ff00");
      scene.fillStyle=light;scene.fillRect(x-62,0,124,95);
      scene.save();scene.translate(x,32);scene.rotate(x<180?.24:-.24);
      for(let j=0;j<3;j++)for(let k=0;k<5;k++){
        scene.fillStyle="#eafaff";scene.beginPath();scene.arc((k-2)*6,(j-1)*6,1.9,0,Math.PI*2);scene.fill();
      }
      scene.restore();
    }
  }
  paintStadium();
  function render(now){
    ctx.drawImage(stadium,0,0,WIDTH,HEIGHT);
    const running=shot?clamp((now-shot.started)/390,0,1):0;
    const flightAge=shot?now-shot.started-390:0;
    const progress=shot?clamp(flightAge/shot.flight,0,1):0;
    const dive=shot?clamp((flightAge-shot.reaction)/(shot.flight-shot.reaction),0,1):0;
    const keeper=shot?goalPoint(shot.keeperX*dive,mix(.42,shot.keeperY,dive)):goalPoint(0,.42);
    person(keeper.x,keeper.y+13,1.05,"#ecae42",dive*.9,dive*Math.sign(shot?.keeperX??0)*1.22);

    const side=Number(stance.input.value);
    person(mix(SPOT.x+side*50,SPOT.x+side*12,running),mix(345,326,running),1.12,"#52d5f8",running<1?Math.sin(running*12)*.65:.75,side*running*.23);

    if(!shot&&!feedbackUntil){
      const target=goalPoint(aim.x,aim.y);
      const bend=aim.swerve;
      ctx.save();ctx.shadowColor="#67ffee";ctx.shadowBlur=8;
      ctx.setLineDash([4,5]);ctx.strokeStyle="#a3fff1a8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(SPOT.x,SPOT.y);
      for(let i=1;i<=18;i++){const point=pathPoint(target,bend,i/18);ctx.lineTo(point.x,point.y);}
      ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle="#9cffee";ctx.beginPath();ctx.arc(target.x,target.y,10,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(target.x-15,target.y);ctx.lineTo(target.x-6,target.y);
      ctx.moveTo(target.x+6,target.y);ctx.lineTo(target.x+15,target.y);
      ctx.moveTo(target.x,target.y-15);ctx.lineTo(target.x,target.y-6);
      ctx.moveTo(target.x,target.y+6);ctx.lineTo(target.x,target.y+15);ctx.stroke();
      const grip=pathPoint(target,bend,.46);
      ctx.beginPath();ctx.arc(grip.x,grip.y,5,0,Math.PI*2);ctx.fillStyle="#c8fff3";ctx.fill();
      ctx.restore();
    }

    let ball=shot?pathPoint(shot.target,shot.swerve,progress):SPOT;
    if(shot?.result==="saved"&&progress>0.96)ball={x:keeper.x,y:keeper.y};
    const radius=mix(10,4,progress);
    const shine=ctx.createRadialGradient(ball.x-radius*.35,ball.y-radius*.4,0,ball.x,ball.y,radius);
    shine.addColorStop(0,"#fff");shine.addColorStop(.7,"#d4e8f1");shine.addColorStop(1,"#6f8fa8");
    ctx.fillStyle=shine;ctx.beginPath();ctx.arc(ball.x,ball.y,radius,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(progress*15);ctx.fillStyle="#213350";ctx.fillRect(-radius*.26,-radius*.24,radius*.6,radius*.49);ctx.restore();
  }

  ui.message("골대를 눌러 조준하고, 점선을 좌우로 끌어 공을 휘게 하세요.");
  ui.loop(now=>{
    last=now;
    deadline??=last+penaltyDifficulty(stage).aimTime;
    if(!shot&&!feedbackUntil&&now>=deadline)registerAttempt("timeout",now);
    if(shot&&!feedbackUntil&&now>=shot.started+390+shot.flight)registerAttempt(shot.result,now);
    if(feedbackUntil&&now>=feedbackUntil){
      feedbackUntil=0;shot=null;
      if(shots===attemptsPerStage){
        if(stageGoals<goalsToAdvance){
          gameOver=true;
          ui.end(penaltyScore(stage,totalGoals),stage+"단계 도달 · 총 "+totalGoals+"골");
          return;
        }
        stage++;shots=0;stageGoals=0;ui.message("단계 통과! 골키퍼가 더 빨라졌어요.");
      }else ui.message("다음 슛을 조준하세요. 점선을 끌어 방향을 휠 수 있어요.");
      deadline=now+penaltyDifficulty(stage).aimTime;
    }
    const locked=Boolean(shot||feedbackUntil);
    if(kick.disabled!==locked){
      kick.disabled=locked;
      for(const field of fields)(field.range??field.input).disabled=locked;
    }
    ui.hud(["단계",stage],["슛",shots+"/"+attemptsPerStage],["단계 골",stageGoals+"/"+goalsToAdvance],["총 골",totalGoals],["제한시간",locked?"—":(Math.max(0,deadline-now)/1000).toFixed(1)+"초"]);
    render(now);
  });
}
