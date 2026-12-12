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

function pathPoint(target,swerve,t){
  return {
    x:mix(SPOT.x,target.x,t)-Math.sin(t*Math.PI)*swerve*GOAL_W*.72,
    y:mix(SPOT.y,target.y,t)-Math.sin(t*Math.PI)*36
  };
}

export function penaltyKick(ui){
  const canvas=ui.node("canvas","","penalty-canvas");
  canvas.width=WIDTH*2;canvas.height=HEIGHT*2;
  canvas.setAttribute("aria-label","골대와 조준점, 키커와 골키퍼. 골대를 터치하거나 방향 슬라이더로 조준하세요.");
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
    return {wrapper,range,showValue};
  }
  function select(label,choices){
    const wrapper=ui.node("label","","penalty-field penalty-select");
    const input=ui.node("select");
    for(const [value,name] of choices)input.add(new Option(name,value));
    wrapper.append(ui.node("span",label),input);
    return {wrapper,input};
  }
  const horizontal=slider("좌우",-100,100,0);
  const vertical=slider("높이",0,100,48);
  const power=slider("속도",0,100,68);
  const curve=select("구질",[[0,"직진볼"],[-1,"왼쪽으로 휘는 볼"],[1,"오른쪽으로 휘는 볼"]]);
  const stance=select("키커 위치",[[-1,"공 왼쪽 뒤"],[1,"공 오른쪽 뒤"]]);
  const fields=[horizontal,vertical,power,curve,stance];
  const options=ui.node("section","","penalty-options");
  options.setAttribute("aria-label","슛 조절");
  options.append(...fields.map(field=>field.wrapper));
  ui.board.append(options);

  let stage=1,shots=0,stageGoals=0,totalGoals=0,deadline,last,shot=null,feedbackUntil=0,gameOver=false;
  const kick=ui.control("슛!",()=>{
    const now=performance.now();
    if(gameOver||shot||feedbackUntil||deadline===undefined||now>=deadline)return;
    const direction={x:Number(horizontal.range.value)/100,y:Number(vertical.range.value)/100};
    const input={...direction,power:Number(power.range.value),curve:Number(curve.input.value),stage};
    shot={started:now,target:goalPoint(direction.x,direction.y),...resolvePenalty(input)};
    ui.message("키커가 달려갑니다!");
  });

  function adjust(clientX,clientY){
    const bounds=canvas.getBoundingClientRect();
    const x=(clientX-bounds.left)*WIDTH/bounds.width,y=(clientY-bounds.top)*HEIGHT/bounds.height;
    horizontal.range.value=Math.round(clamp(((x-GOAL_X)/GOAL_W*2-1)*100,-100,100));
    vertical.range.value=Math.round(clamp((1-(y-GOAL_Y)/GOAL_H)*100,0,100));
    horizontal.showValue();vertical.showValue();
  }
  canvas.addEventListener("pointerdown",event=>{
    if(shot||feedbackUntil||gameOver||!event.isPrimary||event.button!==0)return;
    canvas.setPointerCapture(event.pointerId);
    adjust(event.clientX,event.clientY);
  },{signal:ui.signal});
  canvas.addEventListener("pointermove",event=>{
    if(!shot&&!feedbackUntil&&canvas.hasPointerCapture(event.pointerId))adjust(event.clientX,event.clientY);
  },{signal:ui.signal});

  function registerAttempt(result,now){
    shots++;
    if(result==="goal"){stageGoals++;totalGoals++;}
    ui.message(({goal:"골!",saved:"골키퍼 선방!",wide:"골대를 벗어났어요.",timeout:"시간 초과"})[result]);
    feedbackUntil=now+800;
  }

  function person(x,y,scale,jersey,pose=0,lean=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(lean);ctx.scale(scale,scale);
    ctx.lineCap="round";ctx.lineWidth=7;ctx.strokeStyle="#f2b68f";
    ctx.beginPath();ctx.moveTo(-8,-20);ctx.lineTo(-17,-12-pose*5);ctx.moveTo(8,-20);ctx.lineTo(17,-13+pose*5);ctx.stroke();
    const shirt=ctx.createLinearGradient(-10,0,11,0);
    shirt.addColorStop(0,"#0e2149");shirt.addColorStop(.62,jersey);shirt.addColorStop(1,"#e4f6ff");
    ctx.fillStyle=shirt;ctx.beginPath();ctx.roundRect(-10,-26,20,22,5);ctx.fill();
    ctx.strokeStyle="#1a2440";ctx.beginPath();ctx.moveTo(-5,-6);ctx.lineTo(-8-pose*12,15);ctx.moveTo(5,-6);ctx.lineTo(8+pose*12,15-pose*9);ctx.stroke();
    ctx.fillStyle="#e9a681";ctx.beginPath();ctx.arc(0,-33,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#20243a";ctx.beginPath();ctx.arc(0,-35,7,Math.PI,2*Math.PI);ctx.fill();
    ctx.restore();
  }

  const grass=Array.from({length:9},(_,i)=>i%2?"#235653":"#1c474c");
  function render(now){
    const sky=ctx.createLinearGradient(0,0,0,HEIGHT);
    sky.addColorStop(0,"#111934");sky.addColorStop(.46,"#445880");sky.addColorStop(.47,"#215759");sky.addColorStop(1,"#193c38");
    ctx.fillStyle=sky;ctx.fillRect(0,0,WIDTH,HEIGHT);
    for(let i=0;i<70;i++){
      ctx.fillStyle=i%5?"#a7a8cf8a":"#ffe4aa";
      ctx.fillRect(i*31%WIDTH,8+i*19%44,2,2);
    }
    for(let i=0;i<grass.length;i++){
      const y=171+i*22;
      ctx.fillStyle=grass[i];ctx.fillRect(0,y,WIDTH,22);
    }
    ctx.lineWidth=1.5;ctx.strokeStyle="#cbf6d89c";ctx.beginPath();ctx.moveTo(54,171);ctx.lineTo(19,252);ctx.lineTo(341,252);ctx.lineTo(306,171);ctx.stroke();
    ctx.beginPath();ctx.ellipse(180,277,60,19,0,0,Math.PI*2);ctx.stroke();

    ctx.fillStyle="#151d38c9";ctx.fillRect(GOAL_X,GOAL_Y,GOAL_W,GOAL_H);
    ctx.lineWidth=.65;ctx.strokeStyle="#c6dcff90";ctx.beginPath();
    for(let x=GOAL_X;x<=GOAL_X+GOAL_W;x+=14){ctx.moveTo(x,GOAL_Y);ctx.lineTo(x,GOAL_Y+GOAL_H);}
    for(let y=GOAL_Y;y<=GOAL_Y+GOAL_H;y+=12){ctx.moveTo(GOAL_X,y);ctx.lineTo(GOAL_X+GOAL_W,y);}
    ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle="#f5f7ff";ctx.beginPath();ctx.moveTo(GOAL_X,GOAL_Y+GOAL_H);ctx.lineTo(GOAL_X,GOAL_Y);ctx.lineTo(GOAL_X+GOAL_W,GOAL_Y);ctx.lineTo(GOAL_X+GOAL_W,GOAL_Y+GOAL_H);ctx.stroke();

    const running=shot?clamp((now-shot.started)/390,0,1):0;
    const flightAge=shot?now-shot.started-390:0;
    const progress=shot?clamp(flightAge/shot.flight,0,1):0;
    const dive=shot?clamp((flightAge-shot.reaction)/(shot.flight-shot.reaction),0,1):0;
    const keeper=shot?goalPoint(shot.keeperX*dive,mix(.42,shot.keeperY,dive)):goalPoint(0,.42);
    person(keeper.x,keeper.y+13,1.05,"#ecae42",dive*.9,dive*Math.sign(shot?.keeperX??0)*1.22);

    const side=Number(stance.input.value);
    person(mix(SPOT.x+side*50,SPOT.x+side*12,running),mix(345,326,running),1.12,"#52d5f8",running<1?Math.sin(running*12)*.65:.75,side*running*.23);

    if(!shot&&!feedbackUntil){
      const target=goalPoint(Number(horizontal.range.value)/100,Number(vertical.range.value)/100);
      const bend=Number(curve.input.value)*.32;
      ctx.setLineDash([4,5]);ctx.strokeStyle="#a3fff1a8";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(SPOT.x,SPOT.y);
      for(let i=1;i<=18;i++){const point=pathPoint(target,bend,i/18);ctx.lineTo(point.x,point.y);}
      ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle="#9cffee";ctx.beginPath();ctx.arc(target.x,target.y,10,0,Math.PI*2);ctx.stroke();
    }

    let ball=shot?pathPoint(shot.target,shot.swerve,progress):SPOT;
    if(shot?.result==="saved"&&progress>0.96)ball={x:keeper.x,y:keeper.y};
    const radius=mix(10,4,progress);
    const shine=ctx.createRadialGradient(ball.x-radius*.35,ball.y-radius*.4,0,ball.x,ball.y,radius);
    shine.addColorStop(0,"#fff");shine.addColorStop(.7,"#d4e8f1");shine.addColorStop(1,"#6f8fa8");
    ctx.fillStyle=shine;ctx.beginPath();ctx.arc(ball.x,ball.y,radius,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(progress*15);ctx.fillStyle="#213350";ctx.fillRect(-radius*.26,-radius*.24,radius*.6,radius*.49);ctx.restore();
  }

  ui.message("골대를 터치해 조준하거나 아래 슬라이더를 사용하세요.");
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
      }else ui.message("다음 슛을 조준하세요.");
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
