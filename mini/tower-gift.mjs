const W=400,H=475,floorHeight=3.2;
const gradeFor=floors=>floors===0?"PERFECT":floors<=2?"GREAT":floors<=5?"GOOD":"MISS";
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export const giftScoreBase=200000;
export function giftThrowResult(target,power){
  const height=1+99*power**1.35;
  const floor=clamp(Math.round(height),1,100);
  const centimeters=Math.round(Math.abs(target-height)*floorHeight*100);
  return {height,floor,centimeters,grade:gradeFor(Math.abs(target-floor)),score:giftScoreBase-centimeters};
}
const box=(ctx,x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
function text(ctx,value,x,y,size,color="#fff3c8"){
  ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.textAlign="center";ctx.fillText(value,x,y);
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
  let target=1+Math.floor(Math.random()*100);
  let throws=0,best=null,personal=null,rank=null,charging=null,shot=null,owner=null,done=false,lastHud="";
  let tone;
  const chargeMs=2200;
  const powerAt=time=>clamp((time-charging)/chargeMs,0,1);
  const button=ui.control("꾹 눌러 파워 모으기!",()=>{});
  const prompt=()=>ui.message(target+"층 창문을 향해 파워를 모으고 손을 떼세요.");
  prompt();
  ui.personalRanking?.().then(info=>{
    if(!ui.signal.aborted){personal=info.best>0?giftScoreBase-info.best:null;rank=info.rank;}
  }).catch(()=>{});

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
    stopSound();
    if(!best||shot.score>best.score)best=shot;
    ui.message(shot.grade+" · "+shot.floor+"층 도착 · 오차 "+(shot.centimeters/100).toFixed(2)+"m");
    if(shot.grade==="PERFECT")ui.pulse(900);
    ui.later(1100,()=>{
      if(throws===5){done=true;ui.end(best.score,"최소 오차 "+(best.centimeters/100).toFixed(2)+"m · "+best.grade);return;}
      shot=null;
      const next=1+Math.floor(Math.random()*99);
      target=next>=target?next+1:next;
      button.disabled=false;
      prompt();
    });
  }
  function draw(time,power,progress){
    const height=shot?1+(shot.height-1)*(1-(1-progress)**2):1;
    const camera=clamp(height-8,0,91);
    const palette=camera<22?["#142a51","#5388ad"]:camera<56?["#131d4b","#39518c"]:["#111633","#2f747e"];
    ctx.setTransform(2,0,0,2,0,0);
    box(ctx,0,0,W,H,palette[0]);
    box(ctx,0,270,W,H-270,palette[1]);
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
    const floorY=floor=>405-(floor-1-camera)*33;
    if(camera<1){
      box(ctx,0,415,W,60,"#e8f7ff");
      for(let i=0;i<4;i++){
        box(ctx,i*51,342-i%2*20,39,74+i%2*20,"#395573");
        box(ctx,i*51+11,361-i%2*20,10,15,"#ffd98a");
      }
    }
    for(let floor=Math.max(1,Math.floor(camera)-1);floor<=Math.min(100,camera+14);floor++){
      const y=floorY(floor), marked=floor===target;
      box(ctx,230,y-16,135,34,"#755d68");
      box(ctx,350,y-16,23,34,"#524651");
      box(ctx,233,y+13,139,4,"#c6d9eb");
      box(ctx,250,y-10,51,21,marked?"#ffcf55":"#293754");
      box(ctx,270,y-10,3,21,marked?"#fff7b8":"#476181");
      if(marked){
        ctx.strokeStyle="#fff0a0";ctx.lineWidth=2+Math.sin(time/110);
        ctx.strokeRect(247,y-13,57,27);
        text(ctx,"🎀",239,y+8,16);
        text(ctx,target+"층",328,y+6,15);
      }else text(ctx,floor+"F",328,y+5,12,"#e8efff");
    }
    if(camera===0){
      ctx.save();ctx.translate(96,397);ctx.rotate(power*.53);
      text(ctx,"🎅",0,0,60);
      text(ctx,"🎁",-36,-36-power*33,30);
      ctx.restore();
    }
    if(shot){
      const x=110+progress*163,y=floorY(height);
      if(!shot.resolved||shot.grade!=="PERFECT")text(ctx,"🎁",x,shot.resolved&&shot.grade==="MISS"?y+22+Math.sin(time/60)*8:y+9,26);
      if(shot.resolved&&shot.grade==="PERFECT"){
        const radius=18+(time-shot.start-1450)*.09;
        for(let i=0;i<14;i++)text(ctx,"✦",x+Math.cos(i*.45)*radius,y+Math.sin(i*.45)*radius,13,i%2?"#ffe177":"#ffd2f5");
      }
    }
  }
  ui.loop((time=performance.now())=>{
    if(done)return;
    const power=charging===null?0:powerAt(time);
    fill.style.setProperty("--power",String(power));
    const progress=shot?clamp((time-shot.start)/1450,0,1):0;
    if(tone){
      if(charging!==null)tone.oscillator.frequency.value=92+260*power;
      else if(shot&&!shot.resolved){
        tone.oscillator.frequency.value=63;
        tone.volume.gain.value=progress>.66&&Math.abs(shot.height-target)<7?.025*(1+Math.sin(time/80)):0;
      }
    }
    if(progress===1&&!shot.resolved)resolve();
    const error=Math.min(best?.centimeters??Infinity,personal??Infinity);
    const key=[target,throws,error,rank].join("/");
    if(key!==lastHud){
      ui.hud(["목표 층",target+"층"],["현재 랭킹",rank===null?"—":rank+"위"],["최소 오차",Number.isFinite(error)?(error/100).toFixed(2)+"m":"—"],["남은 선물",(5-throws)+" / 5"]);
      lastHud=key;
    }
    draw(time,power,progress);
  });
}

