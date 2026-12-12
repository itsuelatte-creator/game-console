const W=360, H=420;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const wave=(time,phase,speed)=>Math.sin(time*speed+phase);
export const santaTuning=stage=>({roofSpeed:Math.min(138,44+stage*8),mouth:Math.max(27,61-stage*3),sledSpeed:Math.min(162,85+stage*5)});
export const santaFits=(santa,chimney,mouth)=>Math.abs(santa-chimney)<=mouth/2-8;
export const basketTuning=stage=>({target:8+(stage-1)*3,seconds:25,drift:stage===1?0:Math.min(72,17+stage*9)});
export const basketBonus=elapsed=>elapsed>=7 && elapsed%10>=7;
export const basketHit=(x,y,hoop)=>Math.abs(x-hoop)<=20&&Math.abs(y-133)<=17;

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

function neonLine(ctx,x1,y1,x2,y2,color) {
  ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}

export function santaDrop(ui) {
  const {canvas,ctx}=setup(ui,"santa");
  const santa=new Image();
  santa.src="../js/christmas-santa.svg";
  let stage=1,cleared=0,lives=3,sled=18,roof=324,last,fall=null,readyAt=0,finished=false;
  let feedback="";
  const drop=()=>{
    if(finished||fall||(!last||last<readyAt))return;
    fall={x:sled,y:96,vy:0};
    ui.message("굴뚝을 향해 내려가는 중…");
  };
  const button=ui.control("산타 내려보내기",drop);
  canvas.addEventListener("click",drop,{signal:ui.signal});
  function draw(now) {
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,"#0c1736");sky.addColorStop(.68,"#372450");sky.addColorStop(1,"#596789");
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    for(let i=0;i<50;i++){
      ctx.fillStyle=i%5?"#eef8ff98":"#fff0b6";
      ctx.beginPath();ctx.arc((i*97)%W,(i*59+now*.025)%H,i%5?1.1:1.8,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle="#e4eef9";ctx.fillRect(0,352,W,68);
    const mouth=santaTuning(stage).mouth;
    ctx.fillStyle="#462639";ctx.fillRect(roof-72,296,144,77);
    ctx.fillStyle="#ede9f3";ctx.beginPath();ctx.moveTo(roof-87,298);ctx.lineTo(roof,241);ctx.lineTo(roof+87,298);ctx.closePath();ctx.fill();
    ctx.fillStyle="#914e55";ctx.fillRect(roof-mouth/2-4,249,mouth+8,44);
    ctx.fillStyle="#120e27";ctx.fillRect(roof-mouth/2,247,mouth,9);
    ctx.strokeStyle="#88fff5";ctx.strokeRect(roof-mouth/2,247,mouth,9);
    ctx.fillStyle="#ffcf78";ctx.fillRect(roof-48,320,25,23);ctx.fillRect(roof+23,320,25,23);
    ctx.fillStyle="#351d45";ctx.fillRect(roof-10,327,20,46);
    ctx.setLineDash([4,5]);neonLine(ctx,fall?.x??sled,111,fall?.x??sled,247,"#bafaff80");ctx.setLineDash([]);
    ctx.fillStyle="#d83253";ctx.beginPath();ctx.roundRect(sled-30,89,61,21,8);ctx.fill();
    neonLine(ctx,sled+31,98,sled+48,89,"#ffde97");
    ctx.font="31px system-ui";ctx.fillText("🦌",sled+42,104);
    const sx=fall?.x??sled,sy=fall?.y??91;
    if(santa.complete&&santa.naturalWidth)ctx.drawImage(santa,sx-15,sy-37,30,40);
    else ctx.fillText("🎅",sx-15,sy);
    ctx.font="16px system-ui";ctx.fillText("🎁",sx+8,sy);
    if(feedback){
      ctx.font="bold 20px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff0b4";ctx.fillText(feedback,180,180);ctx.textAlign="start";
    }
  }
  ui.message("썰매가 굴뚝에 닿을 위치를 예상하고 산타를 내려보내세요.");
  ui.loop(now=>{
    const dt=last===undefined?0:Math.min(.04,(now-last)/1000);last=now;
    const {roofSpeed,mouth,sledSpeed}=santaTuning(stage);
    sled+=sledSpeed*dt;if(sled>W+18)sled=-18;
    roof-=roofSpeed*dt;if(roof<-85)roof=W+85;
    if(fall){
      fall.vy+=650*dt;
      fall.y+=fall.vy*dt;
      if(fall.y>=247){
        const hit=santaFits(fall.x,roof,mouth);
        if(hit){cleared=stage++;feedback="선물 배달 성공!";}
        else{lives--;feedback="굴뚝을 놓쳤어요!";}
        fall=null;
        readyAt=now+710;
        if(lives===0){finished=true;ui.later(650,()=>ui.end(cleared,cleared+"단계 클리어"));}
        ui.message(hit?"다음 굴뚝은 더 빠르게 움직여요.":"다음 굴뚝을 노려보세요.");
      }
    }
    if(now>=readyAt)feedback="";
    button.disabled=finished||Boolean(fall)||now<readyAt;
    ui.hud(["단계",stage],["배달 성공",cleared],["남은 기회",lives]);
    draw(now);
  });
}

export function arcadeBasketball(ui) {
  const {canvas,ctx}=setup(ui,"basketball");
  let stage=1,total=0,round=0,started,last,phase="vertical",chosenY=0,shot=null,lastShot="",feedbackUntil=0,finished=false;
  const hoopAt=now=>180+basketTuning(stage).drift*wave((now-started)/1000,.3,1.45+stage*.13);
  const aimY=now=>133+61*wave((now-started)/1000,.95,3.1+stage*.18);
  const aimX=now=>180+125*wave((now-started)/1000,.7,3.5+stage*.16);
  const action=()=>{
    if(finished||shot||!last||last-started>=basketTuning(stage).seconds*1000)return;
    if(phase==="vertical"){chosenY=aimY(last);phase="horizontal";ui.message("좌우 타이밍을 맞춰 슛을 던지세요.");}
    else {
      shot={x:aimX(last),y:chosenY,start:last,points:basketBonus((last-started)/1000)?3:2};
      ui.message("슛!");
    }
  };
  const button=ui.control("상하 조준 고정",action);
  canvas.addEventListener("click",action,{signal:ui.signal});
  function draw(now,bonus){
    const wall=ctx.createLinearGradient(0,0,0,H);
    wall.addColorStop(0,bonus?"#4a2549":"#18254e");wall.addColorStop(1,"#261834");
    ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
    for(let y=25;y<H;y+=26)neonLine(ctx,0,y,W,y,"#b8a4ff22");
    ctx.fillStyle="#5f3464";ctx.fillRect(0,335,W,85);
    ctx.strokeStyle="#f4b5bd55";ctx.beginPath();ctx.ellipse(180,379,145,54,0,Math.PI,2*Math.PI);ctx.stroke();
    const hoop=hoopAt(now);
    ctx.fillStyle=bonus?"#f8d58e":"#e9f0ff";ctx.fillRect(hoop-58,76,116,55);
    ctx.strokeStyle="#a64a69";ctx.strokeRect(hoop-20,96,40,29);
    for(let i=-4;i<=4;i++)neonLine(ctx,hoop+i*7,134,hoop+i*4,168,"#f2e9ffa7");
    neonLine(ctx,hoop-16,168,hoop+16,168,"#f2e9ffa7");
    ctx.strokeStyle=bonus?"#fff09c":"#ff9478";ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(hoop,133,27,8,0,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;
    if(!shot){
      const y=phase==="vertical"?aimY(now):chosenY;
      ctx.setLineDash([5,5]);neonLine(ctx,22,y,338,y,"#92ecff");
      if(phase==="horizontal"){const x=aimX(now);neonLine(ctx,x,58,x,292,"#ffccef");}
      ctx.setLineDash([]);
    }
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
      const score=basketHit(shot.x,shot.y,hoopAt(now))?shot.points:0;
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
    ui.hud(["단계",stage],["누적 점수",total+"점"],["단계 목표",round+" / "+basketTuning(stage).target],["남은 시간",Math.max(0,Math.ceil(25-(now-started)/1000))+"초"]);
    draw(now,bonus);
  });
}
