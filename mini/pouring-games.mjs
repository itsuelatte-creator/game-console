const FULL=1000000, TARGET_COCOA=999900, WIDTH=400, HEIGHT=390;
export const pourPercent=units=>(units/10000).toFixed(4)+"%";
export function pourResult(units,cocoa){
  if(units>=FULL)return {score:0,grade:cocoa?"넘쳤어요!":"침몰!"};
  if(!cocoa)return {score:units,grade:units>=990000?"신의 손!":units>=900000?"아슬아슬!":"따르기 성공"};
  const score=units>0?FULL-Math.abs(TARGET_COCOA-units):0;
  return {score,grade:units>=990000?"PERFECT":units>=950000?"GREAT":units>=850000?"GOOD":"조금만 더!"};
}
const miniCocoaError=score=>"목표 오차 "+pourPercent(FULL-score);
export const cocoaAmount=(base,elapsed,rate,marshmallow=0)=>
  Math.max(0,Math.floor(base+elapsed*rate)+marshmallow);

const fill=(ctx,color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function ellipse(ctx,x,y,rx,ry,color){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function stroke(ctx,color,width,line){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";line();ctx.stroke();
}
function caption(ctx,text,x,y,size){
  ctx.font="bold "+size+"px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff0c8";ctx.fillText(text,x,y);
}

function tavern(ctx){
  fill(ctx,"#513127",0,0,WIDTH,275);
  for(let y=18;y<266;y+=31)fill(ctx,"#624231",0,y,WIDTH,25);
  for(const x of [0,121,282,393])fill(ctx,"#362723",x,11,7,267);
  fill(ctx,"#302f36",269,89,100,112);
  fill(ctx,"#69544d",318,89,4,112);
  for(const [x,y] of [[55,56],[126,81],[204,62]]){
    stroke(ctx,"#2c2724",2,()=>{ctx.moveTo(x,0);ctx.lineTo(x,y);});
    ellipse(ctx,x,y,25,29,"#ffae4b32");
    ellipse(ctx,x,y,13,20,"#ffd28e");
    for(let i=-2;i<=2;i++)fill(ctx,"#ba7b484d",x-12,y+i*6,24,1);
  }
  for(const x of [30,330]){
    fill(ctx,"#a2613e",x-23,204,74,12);
    fill(ctx,"#513124",x+6,216,8,51);
    ellipse(ctx,x+43,250,18,7,"#be7044");
  }
}
function glassShade(ctx,x,y,width,colors){
  const gradient=ctx.createLinearGradient(x,y,x+width,y);
  if(!gradient)return colors[1];
  for(let i=0;i<colors.length;i++)gradient.addColorStop(i/(colors.length-1),colors[i]);
  return gradient;
}
function cocoaKitchen(ctx){
  fill(ctx,"#c59369",0,0,WIDTH,275);
  for(let y=32;y<275;y+=30)fill(ctx,"#ab7655",0,y,WIDTH,2);
  fill(ctx,"#6a432f",0,0,WIDTH,38);
  for(let i=0;i<6;i++)fill(ctx,"#8f5c3b",i*73,0,2,38);
  fill(ctx,"#6d4734",17,51,89,133);
  fill(ctx,"#ffedb4",23,57,77,121);
  fill(ctx,"#9c6946",59,57,5,121);
  fill(ctx,"#9c6946",23,110,77,5);
  fill(ctx,"#815033",306,101,94,9);
  fill(ctx,"#815033",306,158,94,8);
  for(const [x,y,color] of [[321,102,"#986254"],[350,102,"#e2ba72"],[378,103,"#916260"],[331,159,"#e5bd87"],[366,158,"#aa7961"]]){
    fill(ctx,color,x,y-27,14,25);fill(ctx,"#70503c",x-1,y-29,16,4);
  }
  fill(ctx,"#9a653f",0,275,WIDTH,115);
  for(let y=281;y<390;y+=22){fill(ctx,"#704328",0,y,WIDTH,2);fill(ctx,"#bb8152",0,y+2,WIDTH,1);}
  for(let i=0;i<11;i++)ellipse(ctx,(i*83)%WIDTH,288+i*9,17+i%3*9,1,"#77452c70");
}

function cocoaKettle(ctx,stream){
  ctx.save();ctx.translate(147,89);
  ctx.rotate(stream?.28:-.12);
  stroke(ctx,"#633923",6,()=>ctx.ellipse(-22,-28,24,18,0,Math.PI,2*Math.PI));
  stroke(ctx,"#ba8253",2,()=>ctx.ellipse(-22,-28,23,17,0,Math.PI,2*Math.PI));
  const copper=ctx.createLinearGradient(-62,-48,22,34);
  copper?.addColorStop(0,"#f4cc91");copper?.addColorStop(.40,"#bb7548");copper?.addColorStop(1,"#663324");
  ellipse(ctx,-20,-5,40,32,copper??"#a9633d");
  ellipse(ctx,-20,-29,25,7,"#a96b42");
  ellipse(ctx,-20,-36,7,4,"#633c28");
  stroke(ctx,"#78472e",14,()=>{ctx.moveTo(11,4);ctx.quadraticCurveTo(33,3,42,0);});
  stroke(ctx,"#d0915b",6,()=>{ctx.moveTo(11,1);ctx.quadraticCurveTo(33,-2,42,-3);});
  ctx.restore();
}

function drawScene(ctx,time,ratio,{cocoa,cup,stream,guide,burst,perfect,marshmallow}){
  ctx.setTransform(2,0,0,2,0,0);
  fill(ctx,cocoa?"#754730":"#25251f",0,0,WIDTH,HEIGHT);
  for(let i=0;i<14;i++){
    const x=(i*79+23)%WIDTH,y=(i*53+15)%202;
    ellipse(ctx,x,y,10+i%4*5,10+i%4*5,i%3?"#f7ad4650":"#f5df8370");
  }
  if(cocoa)cocoaKitchen(ctx);
  else { tavern(ctx);fill(ctx,"#98623d",0,275,WIDTH,115); }
  if(!cocoa)for(let y=280;y<390;y+=18) fill(ctx,"#62402e",0,y,WIDTH,1);
  const bodyWidth=cocoa?[140,103,164][cup]:147;
  const left=200-bodyWidth/2, right=200+bodyWidth/2, top=176, bottom=334;
  ellipse(ctx,"#351c18aa",201,342,105,13);
  stroke(ctx,cocoa?"#f0c071":"#d4e5e2aa",13,()=>ctx.ellipse(right-2,246,32,44,0,-Math.PI/2,Math.PI/2));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left,top,bodyWidth,bottom-top,19);
  ctx.clip();
  fill(ctx,cocoa?"#deaf72":"#b9d6cb44",left,top,bodyWidth,bottom-top);
  const liquidY=cocoa?bottom-148*Math.min(1,ratio):213;
  fill(ctx,cocoa?"#68341f":glassShade(ctx,left,liquidY,bodyWidth,["#956022","#e8a83a","#ffcf65","#a26a2b"]),left,liquidY,bodyWidth,bottom-liquidY-8);
  fill(ctx,cocoa?"#d19060":"#f9c75b90",left+8,liquidY,13,bottom-liquidY-10);
  if(!cocoa){
    for(let i=0;i<26;i++)ellipse(ctx,left+9+i*19%(bodyWidth-18),324-(i*21+time*.07)%105,1+i%3*.55,1+i%3*.55,"#fff2bba4");
    for(let i=0;i<12;i++)ellipse(ctx,left+i*12,216+Math.sin(i+time/320)*2,10,6,"#fff1d7");
  }
  ctx.restore();
  if(cocoa){
    for(let i=0;i<7;i++)ellipse(ctx,left+15+i*(bodyWidth-30)/6,249,3,3,"#fff4d4");
    for(let i=0;i<3;i++){
      ctx.fillStyle="#ef9984";ctx.font="bold 23px system-ui";ctx.textAlign="center";
      ctx.fillText("♥",200+(i-1)*27,278);
    }
    for(let i=0;i<7;i++)ellipse(ctx,left+15+i*(bodyWidth-30)/6,297,3,3,"#fff4d4");
  }
  stroke(ctx,cocoa?"#ffe1a6":"#e8f8ee99",3,()=>ctx.roundRect(left,top,bodyWidth,bottom-top,19));
  if(cocoa&&ratio>0){
    ellipse(ctx,"#a35f39",200,liquidY,bodyWidth/2-8,ratio>.95?9:5);
    if(marshmallow)for(const x of [170,203,225])ellipse(ctx,x,liquidY-3,7,4,"#fff2dc");
    for(let i=0;i<5;i++){
      const drift=(i/5+time/1700)%1;
      ellipse(ctx,200+(i-2)*14+Math.sin(time/310+i)*6,liquidY-7-drift*57,9+drift*11,4+drift*6,"rgba(255,244,218,"+((1-drift)*.24)+")");
    }
    if(ratio>=.8&&!burst&&!perfect)ellipse(ctx,201,208,101,60,"#fff4df65");
  }
  let pourY=liquidY;
  if(!cocoa){
    ellipse(ctx,200,bottom-9,65,8,"#fcfae275");
    fill(ctx,glassShade(ctx,left,top,bodyWidth,["#eef8ff60","#ffffff00","#ffffff00","#f2f9ef60"]),left,top+13,bodyWidth,bottom-top-27);
    ctx.save();
    ctx.translate(200+Math.sin(time/85)*ratio*2,180+Math.min(ratio,1.17)*36);
    ctx.rotate(Math.sin(time/130)*ratio*.1);
    fill(ctx,glassShade(ctx,-36,0,72,["#eef8ed9c","#ffffff22","#d8f2ee88"]),-36,0,72,78);
    ellipse(ctx,0,2,36,7,"#dceee876");
    const inside=Math.min(1,ratio)*68;
    fill(ctx,"#d7f3ee90",-31,73-inside,62,inside);
    stroke(ctx,"#fff9dd",3,()=>ctx.roundRect(-36,0,72,78,9));
    ctx.restore();
    pourY=188+ratio*35;
    if(guide)stroke(ctx,ratio>.9?"#ff7460":"#fff0a5",2,()=>{ctx.moveTo(right+8,213);ctx.lineTo(right+35,213);});
  }
  if(cocoa)caption(ctx,burst?"🧻":perfect?"💛":"🎅",332,243,46);
  if(cocoa)cocoaKettle(ctx,stream);
  else{
  ctx.save();ctx.translate(265,87);ctx.rotate(stream?-.58:-.16);
  ctx.beginPath();ctx.roundRect(-8,-21,cocoa?97:110,46,12);ctx.fillStyle=cocoa?"#ecd3a9":glassShade(ctx,-8,-21,110,["#275239","#79af54","#28543a"]);ctx.fill();
  fill(ctx,cocoa?"#f9e4bf":"#9bc385",-31,-9,33,17);
  ctx.restore();
  }
  if(stream){
    stroke(ctx,cocoa?"#b57542":"#e6fff8bc",5,()=>{ctx.moveTo(cocoa?186:237,99);ctx.quadraticCurveTo(205,124,200,pourY);});
    const spread=5+(time/20)%16;
    stroke(ctx,"#fff0c1a0",1.5,()=>ctx.ellipse(200,pourY,spread,spread*.25,0,0,Math.PI*2));
  }
  if(burst||perfect){
    const age=(time%900)/900;
    for(let i=0;i<14;i++){
      const angle=i*Math.PI/7, radius=24+age*70;
      if(perfect)caption(ctx,"♥",200+Math.cos(angle)*radius,210+Math.sin(angle)*radius,14);
      else ellipse(ctx,200+Math.cos(angle)*radius,213+Math.sin(angle)*radius*.6,3,2,cocoa?"#d78a52":"#fce2a4");
    }
    if(burst)caption(ctx,cocoa?"넘쳤어요!":"퐁당!",200,132,27);
  }
}

export function pouringGame(ui,cocoa){
  const canvas=ui.node("canvas","","pouring-scene");
  canvas.width=WIDTH*2;canvas.height=HEIGHT*2;
  canvas.setAttribute("aria-label",cocoa?"핫초코 컵과 주전자":"맥주잔 위에 떠 있는 소주잔");
  ui.board.append(canvas);
  const ctx=canvas.getContext("2d");
  let amount=0, base=0, started=null, flightUntil=0, owner, tone;
  let turn=1, local=false, guide=true, attempt=1, best=0, bestAmount=0, personal=0, rank=null;
  let ending=false, sceneState="", rate=320, marshmallow=0, active=false, lastHud="", heartbeat=0;
  const maxAttempts=cocoa?5:1;
  const button=ui.control("꾹 눌러서 따르기",()=>{});
  const guideButton=!cocoa&&ui.control("경고선 숨기기",()=>{
    guide=!guide;guideButton.textContent=guide?"경고선 숨기기":"경고선 보이기";
    guideButton.setAttribute("aria-pressed",String(!guide));
  });
  const modeButton=!cocoa&&ui.control("2인 번갈아 하기",()=>{
    if(active)return;
    local=!local;
    modeButton.textContent=local?"싱글 기록 경쟁":"2인 번갈아 하기";
    modeButton.setAttribute("aria-pressed",String(local));
    ui.message(local?"1번 플레이어부터 번갈아 따르세요.":"가라앉기 직전에 손을 떼세요.");
  });
  ui.personalRanking?.().then(record=>{if(!ui.signal.aborted){personal=record.best;rank=record.rank;}}).catch(()=>{});
  ui.message(cocoa?"손을 뗀 뒤에도 떨어지는 양까지 감안하세요.":"가라앉기 직전에 손을 떼세요.");

  function stopSound(){
    if(tone){void tone.audio.close().catch(()=>{});tone=undefined;}
  }
  function begin(id){
    if(started!==null||flightUntil||ending)return false;
    active=true;
    if(modeButton)modeButton.disabled=true;
    base=amount;owner=id;started=performance.now();
    rate=(260+Math.random()*105)*(cocoa?[1,1.22,.84][(attempt-1)%3]*(1+(attempt-1)*.045):1);
    heartbeat=0;
    const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
    if(Audio)try{
      const audio=new Audio();
      const oscillator=audio.createOscillator(),gain=audio.createGain();
      tone={audio,oscillator,gain};oscillator.type="triangle";oscillator.frequency.value=110;gain.gain.value=.035;
      oscillator.connect(gain).connect(audio.destination);oscillator.start();
      void audio.resume().catch(()=>{});
    }catch{stopSound();}
    return true;
  }
  function current(time){
    const travel=cocoa?145:0;
    const elapsed=Math.max(0,time-started-travel);
    marshmallow=cocoa&&attempt%2===0&&elapsed*rate>660000?14500:0;
    return cocoaAmount(base,elapsed,rate,marshmallow);
  }
  function finish(){
    if(ending)return;
    started=null;flightUntil=0;owner=null;stopSound();
    const {score,grade}=pourResult(amount,cocoa);
    if(local&&score>0){
      turn=turn===1?2:1;
      ui.message(turn+"번 플레이어 차례");
      return;
    }
    ending=true;button.disabled=true;
    if(score>best){best=score;bestAmount=amount;}
    sceneState=score===0&&amount>=FULL?"burst":grade==="PERFECT"?"perfect":"";
    if(sceneState==="burst")globalThis.navigator?.vibrate?.(110);
    const feedback=sceneState==="burst"?(local?turn+"번 플레이어 침몰!":grade+" · 이번 시도 0점"):
      grade+" · "+pourPercent(amount);
    ui.message(feedback);
    if(sceneState==="perfect")ui.pulse(850);
    ui.later(850,()=>{
      if(local||attempt>=maxAttempts){ui.end(local?0:best,cocoa&&best>0?"최고 수위 "+pourPercent(bestAmount)+" · "+miniCocoaError(best):feedback);return;}
      attempt++;amount=0;ending=false;marshmallow=0;sceneState="";button.disabled=false;
      ui.message("다음 컵에 핫초코를 따라 보세요.");
    });
  }
  function release(id){
    if(started===null||owner!==id||flightUntil)return;
    const time=performance.now();
    amount=current(time);
    owner=null;
    if(cocoa){flightUntil=time+145;button.disabled=true;}
    else finish();
  }
  function cancel(){
    if(started===null||flightUntil)return;
    amount=base;started=null;owner=null;marshmallow=0;stopSound();
  }
  const options={signal:ui.signal};
  button.addEventListener("pointerdown",event=>{
    if(event.button===0&&begin(event.pointerId))button.setPointerCapture(event.pointerId);
  },options);
  button.addEventListener("pointerup",event=>release(event.pointerId),options);
  for(const type of ["pointercancel","lostpointercapture"])button.addEventListener(type,event=>{
    if(owner===event.pointerId)cancel();
  },options);
  button.addEventListener("keydown",event=>{
    if(event.key!==" "&&event.key!=="Enter")return;
    event.preventDefault();if(!event.repeat)begin(event.key);
  },options);
  button.addEventListener("keyup",event=>release(event.key),options);
  button.addEventListener("blur",()=>{if(typeof owner==="string")cancel();},options);
  ui.signal.addEventListener("abort",stopSound,{once:true});
  ui.loop((time=performance.now())=>{
    if(started!==null){
      amount=current(flightUntil?Math.min(time,flightUntil):time);
      if(amount>=FULL||flightUntil&&time>=flightUntil)finish();
    }
    const ratio=Math.min(1.17,amount/FULL);
    if(tone){
      tone.oscillator.frequency.value=ratio>.9&&Math.sin(time/90)>0?64:110+280*ratio;
      if(ratio>.9&&time-heartbeat>380){heartbeat=time;globalThis.navigator?.vibrate?.(18);}
    }
    const record=Math.max(personal,best);
    const nowText=cocoa&&ratio>=.8&&!ending?"김 서림":pourPercent(Math.min(FULL,amount));
    const bestText=record?cocoa?((FULL-record)/10000).toFixed(4)+"% 오차":pourPercent(record):"—";
    const hud=[nowText,bestText,rank,attempt,local,turn].join("/");
    if(hud!==lastHud){
      ui.hud(["현재 수위",nowText],[cocoa?"최소 오차":"최고 기록",bestText],["전국 랭킹",local||rank===null?"—":rank+"위"],
        [local?"차례":"시도",local?turn+"번":attempt+" / "+maxAttempts]);
      lastHud=hud;
    }
    drawScene(ctx,time,ratio,{cocoa,cup:(attempt-1)%3,stream:started!==null,guide,burst:sceneState==="burst",perfect:sceneState==="perfect",marshmallow});
  });
}

