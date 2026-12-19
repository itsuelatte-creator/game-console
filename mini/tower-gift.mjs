const W=400,H=475,floorHeight=3.2;
const baseFloors=20, firstWallFloor=1-baseFloors, topFloor=100;
const gradeFor=floors=>floors===0?"PERFECT":floors<=2?"GREAT":floors<=5?"GOOD":"MISS";
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export const giftScoreBase=200000;
export function giftThrowResult(target,power){
  const height=firstWallFloor+(topFloor-firstWallFloor)*(power<=1?power**1.35:1+1.35*(power-1));
  const floor=Math.round(height);
  const centimeters=Math.round(Math.abs(target-height)*floorHeight*100);
  return {height,floor,centimeters,grade:gradeFor(Math.abs(target-floor)),score:Math.max(0,giftScoreBase-centimeters)};
}
const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function text(ctx,value,x,y,size,color="#fff3c8"){
  ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.textAlign="center";ctx.fillText(value,x,y);
}

function shape(ctx,points,color){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function oval(ctx,x,y,rx,ry,color){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
function paint(ctx,x,y,w,h,top,bottom){
  const gradient=ctx.createLinearGradient(x,y,x+w*.35,y+h);
  if(!gradient)return top;
  gradient.addColorStop(0,top);gradient.addColorStop(1,bottom);
  return gradient;
}
function giftArt(ctx,x,y,size){
  const s=size;
  shape(ctx,[[x-s*.5,y-s*.4],[x+s*.13,y-s*.5],[x+s*.5,y-s*.29],[x-s*.13,y-s*.17]],"#ff7854");
  shape(ctx,[[x-s*.5,y-s*.4],[x-s*.13,y-s*.17],[x-s*.13,y+s*.42],[x-s*.5,y+s*.19]],"#a92d38");
  shape(ctx,[[x-s*.13,y-s*.17],[x+s*.5,y-s*.29],[x+s*.5,y+s*.30],[x-s*.13,y+s*.42]],"#da4938");
  box(ctx,x+s*.13,y-s*.21,s*.13,s*.58,"#ffe398");
  oval(ctx,x-s*.12,y-s*.52,s*.19,s*.075,"#ffdc79");oval(ctx,x+s*.18,y-s*.54,s*.19,s*.075,"#ffc257");
}
function santaArt(ctx,power){
  ctx.save();ctx.translate(96,384);
  oval(ctx,0,31,50,7,"#1e355a55");
  oval(ctx,-19,28,18,9,"#4c2627");oval(ctx,22,28,18,9,"#4c2627");
  oval(ctx,0,4,34,26,paint(ctx,-35,-21,69,50,"#ff674d","#a41733"));
  oval(ctx,-17,21,12,7,"#fff1e0");oval(ctx,18,21,12,7,"#fff1e0");
  box(ctx,-29,6,58,7,"#432329");box(ctx,-7,4,14,11,"#f8ba57");box(ctx,-4,7,8,5,"#442739");
  ctx.save();ctx.translate(-24,-7);ctx.rotate(-.45-power*.65);
  oval(ctx,-12,-15,9,23,"#c72a38");oval(ctx,-12,-32,10,6,"#fff2db");oval(ctx,-12,-40,8,7,"#895244");
  giftArt(ctx,-12,-60,32);ctx.restore();
  oval(ctx,24,-15,10,22,"#c33145");
  oval(ctx,0,-32,24,21,"#fff1db");oval(ctx,0,-42,18,15,"#f0a878");
  oval(ctx,-6,-45,2,3,"#382635");oval(ctx,7,-45,2,3,"#382635");oval(ctx,0,-39,5,3,"#df825e");
  oval(ctx,-6,-35,8,3,"#fff5e9");oval(ctx,6,-35,8,3,"#fff5e9");
  shape(ctx,[[-21,-52],[-11,-73],[10,-69],[25,-49]],"#da3845");
  oval(ctx,0,-53,22,6,"#fff6e5");oval(ctx,20,-68,7,7,"#fff6e5");
  ctx.restore();
}
function towerFloor(ctx,y,floor,marked,time){
  shape(ctx,[[350,y-17],[375,y-9],[375,y+25],[350,y+17]],"#492f3d");
  box(ctx,229,y-17,121,34,paint(ctx,229,y-17,121,34,"#b57357","#794639"));
  for(let row=0;row<3;row++){
    box(ctx,229,y-16+row*9,121,1,"#653b3a66");
    for(let x=232+row%2*9;x<350;x+=19)box(ctx,x,y-16+row*9,1,8,"#673d3c77");
  }
  if(floor<1)return;
  shape(ctx,[[350,y+13],[375,y+21],[375,y+25],[350,y+17]],"#9e9299");
  box(ctx,226,y+12,125,5,"#eaf2ef");
  box(ctx,226,y+17,125,2,"#928997");
  shape(ctx,[[357,y-7],[368,y-3],[368,y+9],[357,y+6]],"#a8918d");
  shape(ctx,[[359,y-5],[366,y-2],[366,y+7],[359,y+4]],"#354d63");
  box(ctx,247,y-13,56,25,marked?"#fff1b5":"#c1b4a3");
  box(ctx,249,y-11,52,21,marked?paint(ctx,249,y-11,52,21,"#fff4ad","#eb8c36"):"#273e54");
  shape(ctx,[[250,y+8],[262,y-11],[274,y-11],[263,y+8]],marked?"#fff9dc79":"#82abb040");
  box(ctx,273,y-11,3,21,marked?"#a96738":"#b9b3a9");
  box(ctx,242,y+9,66,5,"#f6f4e7");
  for(let x=246;x<307;x+=7)box(ctx,x,y+3,1,7,"#54505e");
  box(ctx,244,y+2,64,1,"#514853");
  text(ctx,floor+"F",328,y+6,12,"#fff6e5");
  if(marked){
    ctx.save();ctx.shadowColor="#ffc65c";ctx.shadowBlur=14;
    ctx.strokeStyle="#fff09e";ctx.lineWidth=2+Math.sin(time/130)*.5;
    ctx.beginPath();ctx.arc(273,y,19,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<4;i++){
      const angle=i*Math.PI/2;
      ctx.beginPath();ctx.moveTo(273+Math.cos(angle)*14,y+Math.sin(angle)*14);
      ctx.lineTo(273+Math.cos(angle)*25,y+Math.sin(angle)*25);ctx.stroke();
    }
    ctx.restore();
    text(ctx,"🎀",237,y+5,15);
  }
}

export function towerGift(ui){
  const canvas=ui.node("canvas","","tower-gift-world");
  canvas.width=W*2;canvas.height=H*2;
  canvas.setAttribute("aria-label","선물을 던지는 산타와 크리스마스 아파트");
  ui.board.append(canvas);
  const ctx=canvas.getContext("2d");
  const gauge=ui.node("div","","tower-gift-gauge");
  const fill=ui.node("div");
  gauge.append(fill);gauge.setAttribute("aria-label","파워 게이지");
  ui.board.append(gauge);
  const resultBadge=ui.node("div","","tower-gift-error");
  resultBadge.hidden=true;
  resultBadge.setAttribute("role","status");
  ui.board.append(resultBadge);
  let target=1+Math.floor(Math.random()*topFloor);
  let throws=0,best=null,personal=null,charging=null,shot=null,owner=null,done=false,lastHud="";
  let tone;
  const chargeMs=2200;
  const powerAt=time=>Math.max(0,(time-charging)/chargeMs);
  const santaImage=typeof Image==="undefined"?null:new Image();
  if(santaImage)santaImage.src=new URL("../assets/tower-gift-santa.png",import.meta.url).href;
  const button=ui.control("꾹 눌러 파워 모으기!",()=>{});
  const prompt=()=>ui.message(target+"층 창문을 향해 파워를 모으고 손을 떼세요.");
  prompt();
  ui.personalBest?.().then(score=>{if(!ui.signal.aborted&&score>0)personal=giftScoreBase-score;}).catch(()=>{});

  function stopSound(){
    if(tone){void tone.audio.close().catch(()=>{});tone=undefined;}
  }
  function begin(id){
    if(done||charging!==null||shot)return false;
    owner=id;charging=performance.now();
    ui.message("손을 떼면 선물을 던집니다.");
    const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
    if(Audio)try{
      const audio=new Audio(), oscillator=audio.createOscillator(), volume=audio.createGain();
      tone={audio,oscillator,volume};
      oscillator.type="triangle";oscillator.frequency.value=92;volume.gain.value=.025;
      oscillator.connect(volume).connect(audio.destination);oscillator.start();
      void audio.resume().catch(()=>{});
    }catch{stopSound();}
    return true;
  }
  function release(id){
    if(charging===null||owner!==id)return;
    const time=performance.now(), power=powerAt(time);
    charging=owner=null;
    shot={...giftThrowResult(target,power),start:time,resolved:false};
    throws++;
    button.disabled=true;
  }
  function cancel(){
    if(charging===null)return;
    charging=owner=null;stopSound();prompt();
  }
  const options={signal:ui.signal};
  for(const surface of [button,canvas]){
    surface.addEventListener("pointerdown",event=>{
      if(event.button===0&&begin(event.pointerId))surface.setPointerCapture(event.pointerId);
    },options);
    surface.addEventListener("pointerup",event=>release(event.pointerId),options);
    for(const type of ["pointercancel","lostpointercapture"]){
      surface.addEventListener(type,event=>{if(owner===event.pointerId)cancel();},options);
    }
  }
  button.addEventListener("keydown",event=>{
    if(event.key!==" "&&event.key!=="Enter")return;
    event.preventDefault();if(!event.repeat)begin(event.key);
  },options);
  button.addEventListener("keyup",event=>release(event.key),options);
  button.addEventListener("blur",()=>{if(typeof owner==="string")cancel();},options);
  ui.signal.addEventListener("abort",stopSound,{once:true});

  function resolve(){
    shot.resolved=true;
    resultBadge.textContent="오차 "+(shot.centimeters/100).toFixed(2)+"m";
    resultBadge.hidden=false;
    stopSound();
    if(!best||shot.score>best.score)best=shot;
    const arrival=shot.floor<1?"벽 구간 도착":shot.floor+"층 도착";
    ui.message(shot.grade+" · "+arrival+" · 오차 "+(shot.centimeters/100).toFixed(2)+"m");
    if(shot.grade==="PERFECT")ui.pulse(900);
    ui.later(1100,()=>{
      if(throws===5){done=true;ui.end(best.score,"최소 오차 "+(best.centimeters/100).toFixed(2)+"m · "+best.grade);return;}
      shot=null;
      resultBadge.hidden=true;
      const next=1+Math.floor(Math.random()*(topFloor-1));
      target=next>=target?next+1:next;
      button.disabled=false;
      prompt();
    });
  }
  function draw(time,power,progress){
    const height=shot?firstWallFloor+(shot.height-firstWallFloor)*(1-(1-progress)**2):firstWallFloor;
    const camera=Math.max(0,height-firstWallFloor-7);
    const palette=camera<22?["#142a51","#5388ad"]:camera<56?["#131d4b","#39518c"]:["#111633","#2f747e"];
    ctx.setTransform(2,0,0,2,0,0);
    box(ctx,0,0,W,H,paint(ctx,0,0,W,H,palette[0],palette[1]));
    oval(ctx,69,73,24,24,"#fff1bb");
    oval(ctx,79,65,22,22,palette[0]);
    for(let i=0;i<42;i++){
      ctx.fillStyle=i%6?"#c8eaff":"#ffebad";
      ctx.fillRect((17+i*79)%W,(i*59+camera*3)%H,i%6?1.5:3,i%6?1.5:3);
    }
    if(camera>56){
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.moveTo(0,95+i*7);
        ctx.quadraticCurveTo(135,10+i*13,400,76+i*10);
        ctx.strokeStyle=i%2?"#68f4be52":"#9d87fd62";ctx.lineWidth=4;ctx.stroke();
      }
    }
    for(let i=0;i<26;i++){
      const x=(18+i*83+time*.016)%W,y=(i*67+time*(.018+i%3*.009))%H;
      oval(ctx,x,y,1+i%4*.6,1+i%4*.6,"#e4f4ff87");
    }
    const floorY=floor=>405-(floor-firstWallFloor-camera)*33;
    const targetY=floorY(target);
    const offscreen=targetY<63||targetY>H-36;
    const aimX=offscreen?202:273,aimY=clamp(targetY,75,H-40);
    if(!shot){
      const curveStart=360, curveEnd=aimY;
      ctx.save();
      ctx.strokeStyle="#ffe492";ctx.lineWidth=2;
      ctx.shadowColor="#ffc56c";ctx.shadowBlur=10;
      ctx.setLineDash([4,7]);
      ctx.beginPath();ctx.moveTo(103,curveStart);
      ctx.quadraticCurveTo(125,curveEnd+62,aimX,curveEnd);ctx.stroke();
      ctx.restore();
    }
    if(camera<1){
      box(ctx,0,415,W,60,"#e8f7ff");
      for(let i=0;i<4;i++){
        box(ctx,i*51,342-i%2*20,39,74+i%2*20,"#395573");
        box(ctx,i*51+11,361-i%2*20,10,15,"#ffd98a");
      }
    }
    for(let floor=Math.max(firstWallFloor,firstWallFloor+Math.floor(camera)-1);floor<=Math.min(topFloor,firstWallFloor+camera+14);floor++){
      const y=floorY(floor), marked=floor===target;
      towerFloor(ctx,y,floor,marked,time);
    }
    if(firstWallFloor+camera+14>=topFloor){
      const roof=floorY(topFloor)-17;
      shape(ctx,[[223,roof],[235,roof-8],[348,roof-8],[379,roof+3],[375,roof+9],[350,roof+4],[225,roof+5]],"#f6faf4");
    }
    if(offscreen){
      ctx.save();ctx.shadowColor="#ffcc76";ctx.shadowBlur=12;
      ctx.strokeStyle="#ffe198";ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(aimX,aimY,12,0,2*Math.PI);ctx.stroke();
      ctx.restore();
      ctx.fillStyle="#26364e";ctx.strokeStyle="#ffe198";
      ctx.beginPath();ctx.roundRect(aimX-62,aimY-48,124,25,7);ctx.fill();ctx.stroke();
      text(ctx,target+"층 (목표 "+(targetY<63?"↑":"↓")+")",aimX,aimY-31,14);
    }
    if(camera===0){
      const sway=Math.sin(time/115)*Math.min(power,1)*2;
      if(santaImage?.naturalWidth)ctx.drawImage(santaImage,24+sway,293,130,136);
      else santaArt(ctx,Math.min(power,1));
    }
    if(shot){
      const x=110+progress*163,y=floorY(height)-45*(1-progress);
      if(!shot.resolved||shot.grade!=="PERFECT")giftArt(ctx,x,shot.resolved&&shot.grade==="MISS"?y+22+Math.sin(time/60)*8:y+9,26);
      if(shot.resolved&&shot.grade==="PERFECT"){
        const radius=18+(time-shot.start-1450)*.09;
        for(let i=0;i<14;i++)text(ctx,"✦",x+Math.cos(i*.45)*radius,y+Math.sin(i*.45)*radius,13,i%2?"#ffe177":"#ffd2f5");
      }
    }
  }
  ui.loop((time=performance.now())=>{
    if(done)return;
    const power=charging===null?0:powerAt(time);
    fill.style.setProperty("--power",String(1-Math.exp(-power*1.2)));
    gauge.dataset.charging=String(charging!==null);
    const progress=shot?clamp((time-shot.start)/1450,0,1):0;
    if(tone){
      if(charging!==null)tone.oscillator.frequency.value=92+260*Math.min(2,power);
      else if(shot&&!shot.resolved){
        tone.oscillator.frequency.value=63;
        tone.volume.gain.value=progress>.66&&Math.abs(shot.height-target)<7?.025*(1+Math.sin(time/80)):0;
      }
    }
    if(progress===1&&!shot.resolved)resolve();
    const error=Math.min(best?.centimeters??Infinity,personal??Infinity);
    const key=[target,throws,error].join("/");
    if(key!==lastHud){
      ui.hud(["목표 층",target+"층"],["최소 오차",Number.isFinite(error)?(error/100).toFixed(2)+"m":"—"],["남은 선물",(5-throws)+" / 5"]);
      lastHud=key;
    }
    draw(time,power,progress);
  });
}

