import { santaBackdrop, santaCottage, santaSleigh, arcadeCabinet } from "./season-scene-art.js";

const W=360, H=420;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const wave=(time,phase,speed)=>Math.sin(time*speed+phase);
export const santaStageGoal=3;
export const santaScoreStride=10000;
export const santaScore=(stage,deliveries)=>stage*santaScoreStride+Math.min(deliveries,santaScoreStride-1);
export const santaTuning=stage=>({
  seconds:Math.max(20,34-(stage-1)*2),
  roofSpeed:Math.min(138,44+stage*8),
  mouth:Math.max(27,61-stage*3),
  sledSpeed:Math.min(162,85+stage*5)
});
export const santaFits=(santa,chimney,mouth)=>Math.abs(santa-chimney)<=mouth/2-8;
export const basketTuning=stage=>({
  target:stage===1?6:8+(stage-1)*3,
  seconds:stage===1?30:25,
  drift:stage===1?0:Math.min(72,17+stage*9),
  aimSpeed:stage===1?.59:1,
  toleranceX:stage===1?34:20,
  toleranceY:stage===1?24:17
});
export const basketBonus=elapsed=>elapsed>=7 && elapsed%10>=7;
export function basketHit(x,y,hoop,stage=2){
  const {toleranceX,toleranceY}=basketTuning(stage);
  return Math.abs(x-hoop)<=toleranceX&&Math.abs(y-133)<=toleranceY;
}

function setup(ui,type) {
  const canvas=ui.node("canvas","","season-arcade-canvas");
  canvas.width=W*2;canvas.height=H*2;
  canvas.setAttribute("aria-label",type==="santa"?"썰매와 굴뚝이 움직이는 게임판":"농구공과 골대, 움직이는 조준선을 표시하는 게임판");
  ui.board.className="mini-board season-arcade "+type;
  ui.board.append(canvas);
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);
  return {canvas,ctx};
}

function loadArt(filename){
  const art=new Image();
  art.src=new URL("../assets/"+filename,import.meta.url).href;
  return art;
}

function drawArt(ctx,art,x,y,width,height){
  if(!art.naturalWidth)return false;
  ctx.drawImage(art,x,y,width,height);
  return true;
}

function neonLine(ctx,x1,y1,x2,y2,color) {
  ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}

export function santaDrop(ui) {
  const {canvas,ctx}=setup(ui,"santa");
  const santa=new Image();
  santa.src="../js/christmas-santa.svg";
  const village=loadArt("santa-winter-village.jpg");
  const cottage=loadArt("santa-cottage-illustrated.png");
  const sleigh=loadArt("santa-sleigh-illustrated.png");
  let stage=1,stageDeliveries=0,deliveries=0,sled=18,roof=324,last,deadline,fall=null,readyAt=0,finished=false;
  let feedback="";
  const drop=()=>{
    const now=performance.now();
    if(finished||fall||deadline===undefined||now>=deadline||now<readyAt)return;
    fall={x:sled,y:96,vy:0};
    ui.message("굴뚝을 향해 내려가는 중…");
  };
  const button=ui.control("산타 내려보내기",drop);
  canvas.addEventListener("click",drop,{signal:ui.signal});
  function draw(now) {
    if(drawArt(ctx,village,0,0,W,H)){
      ctx.fillStyle="#f8fbffb0";
      for(let i=0;i<32;i++){
        const x=(17+i*89+Math.sin(now/1400+i)*8)%W;
        const y=(i*47+now*(.019+(i%4)*.008))%H;
        ctx.beginPath();ctx.arc(x,y,.7+(i%3)*.43,0,Math.PI*2);ctx.fill();
      }
    }else santaBackdrop(ctx,W,H,now);
    const mouth=santaTuning(stage).mouth;
    // The chimney artwork has its opening at 50% x and 11% y.
    if(drawArt(ctx,cottage,roof-100,230.5,200,150)){
      ctx.save();
      ctx.strokeStyle="#89fff0";
      ctx.shadowColor="#69ffe8";ctx.shadowBlur=10;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(roof,247,(mouth-16)/2,4,0,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }else santaCottage(ctx,roof,mouth);
    ctx.lineWidth=1.5;
    ctx.setLineDash([5,5]);neonLine(ctx,fall?.x??sled,114,fall?.x??sled,247,"#fff0ad");
    ctx.setLineDash([]);
    const bob=Math.sin(now/165)*1.8;
    if(!drawArt(ctx,sleigh,sled-45,51+bob,140,70))santaSleigh(ctx,sled,now);
    const sx=fall?.x??sled,sy=fall?.y??(93+bob);
    if(santa.complete&&santa.naturalWidth)ctx.drawImage(santa,sx-15,sy-37,30,40);
    else ctx.fillText("🎅",sx-15,sy);
    ctx.font="16px system-ui";ctx.fillText("🎁",sx+8,sy);
    if(feedback){
      ctx.font="bold 20px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff0b4";ctx.fillText(feedback,180,180);ctx.textAlign="start";
    }
  }
  ui.message("제한 시간 안에 굴뚝에 세 번 들어가면 다음 단계로 넘어가요.");
  ui.loop(now=>{
    if(finished)return;
    const dt=last===undefined?0:Math.min(.04,(now-last)/1000);last=now;
    const {seconds,roofSpeed,mouth,sledSpeed}=santaTuning(stage);
    if(deadline===undefined&&now>=readyAt)deadline=now+seconds*1000;
    if(deadline!==undefined&&now>=deadline){
      finished=true;
      ui.end(deliveries?santaScore(stage,deliveries):0,stage+"단계 도달 · 굴뚝 성공 "+deliveries+"회");
      return;
    }
    sled+=sledSpeed*dt;if(sled>W+18)sled=-18;
    roof-=roofSpeed*dt;if(roof<-85)roof=W+85;
    if(fall){
      fall.vy+=650*dt;
      fall.y+=fall.vy*dt;
      if(fall.y>=247){
        const hit=santaFits(fall.x,roof,mouth);
        fall=null;
        readyAt=now+560;
        if(hit){
          stageDeliveries++;deliveries++;
          feedback="선물 배달 성공!";
          if(stageDeliveries===santaStageGoal){
            stage++;stageDeliveries=0;
            deadline=undefined;
            readyAt=now+850;
            feedback="단계 통과!";
            ui.message("다음 단계는 굴뚝이 더 빠르고 시간이 짧아요.");
          }else ui.message("다음 굴뚝을 노려보세요.");
        }else{
          feedback="굴뚝을 놓쳤어요!";
          ui.message("남은 시간 안에 다시 도전하세요.");
        }
      }
    }
    if(now>=readyAt)feedback="";
    const timeLeft=deadline===undefined?seconds:Math.max(0,(deadline-now)/1000);
    button.disabled=Boolean(fall)||deadline===undefined||now<readyAt||timeLeft===0;
    ui.board.parentElement?.classList.toggle("santa-urgent",timeLeft<=5);
    ui.hud(["단계",stage],["단계 목표",stageDeliveries+" / "+santaStageGoal],["총 배달",deliveries+"회"],["남은 시간",Math.ceil(timeLeft)+"초"]);
    draw(now);

  });
}

export function arcadeBasketball(ui) {
  const {canvas,ctx}=setup(ui,"basketball");
  const cabinet=loadArt("basketball-cabinet-illustrated.jpg");
  let stage=1,total=0,round=0,started,last,phase="vertical",chosenY=0,shot=null,lastShot="",feedbackUntil=0,finished=false;
  const hoopAt=now=>180+basketTuning(stage).drift*wave((now-started)/1000,.3,1.45+stage*.13);
  const aimY=now=>133+61*wave((now-started)/1000,.95,(3.1+stage*.18)*basketTuning(stage).aimSpeed);
  const aimX=now=>180+125*wave((now-started)/1000,.7,(3.5+stage*.16)*basketTuning(stage).aimSpeed);
  const action=()=>{
    if(finished||shot||!last||last-started>=basketTuning(stage).seconds*1000)return;
    if(phase==="vertical"){chosenY=aimY(last);phase="horizontal";ui.message("좌우 타이밍을 맞춰 슛을 던지세요.");}
    else {
      shot={x:aimX(last),y:chosenY,start:last,points:basketBonus((last-started)/1000)?3:2};
      ui.message("슛!");
    }
  };
  const aimPanel=ui.node("aside","","basket-aim-panel");
  const aimTitle=ui.node("strong","상하 조준","basket-aim-title");
  const aimGrid=ui.node("div","","basket-aim-grid");
  aimGrid.setAttribute("aria-hidden","true");
  aimGrid.append(ui.node("i","","basket-aim-target"),ui.node("i","","basket-aim-y"),ui.node("i","","basket-aim-x"));
  aimPanel.append(aimTitle,aimGrid);
  ui.board.append(aimPanel);
  function drawAim(now){
    const {toleranceX,toleranceY}=basketTuning(stage);
    const y=shot?.y??(phase==="vertical"?aimY(now):chosenY);
    const x=shot?.x??aimX(now);
    const title=shot?"슛 발사":phase==="vertical"?"상하 조준":"좌우 조준";
    if(aimTitle.textContent!==title)aimTitle.textContent=title;
    aimPanel.dataset.axis=shot?"shot":phase;
    const asX=value=>((value-180)/270+.5)*100+"%";
    const asY=value=>((value-133)/156+.5)*100+"%";
    aimGrid.style.setProperty("--target-x",asX(hoopAt(now)));
    aimGrid.style.setProperty("--aim-x",asX(x));
    aimGrid.style.setProperty("--aim-y",asY(y));
    aimGrid.style.setProperty("--tolerance-x",toleranceX/135*100+"%");
    aimGrid.style.setProperty("--tolerance-y",toleranceY/78*100+"%");
  }
  const button=ui.control("상하 조준 고정",action);
  canvas.addEventListener("click",action,{signal:ui.signal});
  function draw(now,bonus){
    if(drawArt(ctx,cabinet,0,0,W,H)){
      if(bonus){
        const light=ctx.createRadialGradient(180,89,12,180,89,185);
        light.addColorStop(0,"#ffc55c54");light.addColorStop(1,"#ffbb4a00");
        ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
      }
    }else arcadeCabinet(ctx,W,H,bonus);
    const hoop=hoopAt(now);
    const glass=ctx.createLinearGradient(hoop-49,79,hoop+49,131);
    glass.addColorStop(0,bonus?"#583326":"#31466d");
    glass.addColorStop(.55,"#7282b25e");glass.addColorStop(1,"#222843bf");
    ctx.fillStyle=glass;ctx.strokeStyle=bonus?"#ffe6a3":"#e4f4ff";
    ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(hoop-49,79,98,52,4);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#ff947ccc";ctx.strokeRect(hoop-20,96,40,29);
    ctx.lineWidth=1;
    for(let i=-4;i<=4;i++){
      neonLine(ctx,hoop+i*6,134,hoop+i*3-5,165,"#f2e9ffb7");
      neonLine(ctx,hoop+i*6,134,hoop+i*3+5,165,"#f2e9ffb7");
    }
    neonLine(ctx,hoop-16,168,hoop+16,168,"#f2e9ffa7");
    ctx.strokeStyle=bonus?"#fff09c":"#ff9478";ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(hoop,133,27,8,0,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;
    const t=shot?clamp((now-shot.start)/660,0,1):0;
    const x=shot?lerp(180,shot.x,t):180;
    const y=shot?lerp(363,shot.y,t)-Math.sin(t*Math.PI)*103:363;
    const r=lerp(22,10,t);
    const ball=ctx.createRadialGradient(x-r*.4,y-r*.4,2,x,y,r);
    ball.addColorStop(0,"#ffe492");ball.addColorStop(.55,"#ef893e");ball.addColorStop(1,"#933132");
    ctx.fillStyle=ball;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#633039";ctx.beginPath();ctx.ellipse(x,y,r*.44,r,0,0,Math.PI*2);ctx.stroke();
    if(bonus||now<feedbackUntil){
      ctx.font="bold 22px system-ui";ctx.textAlign="center";ctx.fillStyle="#ffe895";
      ctx.fillText(now<feedbackUntil?lastShot:"★ 3점 슛 타임 ★",180,49);ctx.textAlign="start";
    }
  }
  ui.message("상하 조준을 먼저 고정하세요.");
  ui.loop(now=>{
    started??=now;last=now;
    const tuning=basketTuning(stage), elapsed=(now-started)/1000;
    const bonus=basketBonus(elapsed)&&elapsed<tuning.seconds;
    if(shot&&now-shot.start>=660){
      const score=basketHit(shot.x,shot.y,hoopAt(now),stage)?shot.points:0;
      total+=score;round+=score;
      lastShot=score===3?"3점 슛! +3":score===2?"골인! +2":"아깝게 빗나갔어요";
      feedbackUntil=now+800;shot=null;phase="vertical";
      ui.message("상하 조준을 먼저 고정하세요.");
    }
    if(elapsed>=tuning.seconds&&!shot&&!finished){
      if(round<tuning.target){finished=true;ui.end(total,stage+"단계 · "+total+"점");return;}
      stage++;round=0;started=now;phase="vertical";
      lastShot="단계 통과!";feedbackUntil=now+850;
    }
    button.disabled=Boolean(shot)||finished;
    button.textContent=phase==="vertical"?"상하 조준 고정":"좌우 맞춰 슛";
    ui.board.parentElement.classList.toggle("basketball-bonus",bonus);
    const secondsLeft=Math.max(0,Math.ceil(basketTuning(stage).seconds-(now-started)/1000));
    ui.board.parentElement.classList.toggle("basketball-urgent",secondsLeft<=5);
    ui.hud(["단계",stage],["누적 점수",total+"점"],["단계 목표",round+" / "+basketTuning(stage).target],["남은 시간",secondsLeft+"초"]);
    drawAim(now);
    draw(now,bonus);
  });
}
