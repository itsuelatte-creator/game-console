export function inflationScore(elapsed, duration) {
  return elapsed >= duration ? 0 : Math.max(0,Math.floor(elapsed / duration * 1000000));
}

export function santaBelly(ui) {
  const readout=ui.node("div","","belly-readout");
  const digits=ui.node("span","—.————%","belly-digits");
  digits.setAttribute("aria-hidden","true");
  const resultOutput=ui.node("output","","belly-result-output");
  readout.append(digits,resultOutput);
  const room=ui.node("div","","belly-room");
  room.setAttribute("aria-hidden","true");
  const canvas=ui.node("canvas");
  canvas.width=710;
  canvas.height=646;
  room.append(canvas);
  ui.board.append(readout,room);
  const art=typeof Image!=="undefined"?new Image():null;
  const ctx=canvas.getContext("2d");
  let distortion=0, lastShuffle=-Infinity;
  if(art){
    art.onload=()=>paintScene();
    art.src=new URL("../assets/santa-belly-room.png",import.meta.url).href;
  }
  let started=null, finished=false, alarm=false, owner=null;
  let sound, vibrationLevel=0;
  const duration=2800+Math.random()*900;
  const button=ui.control("꾹 눌러 부풀리기!",()=>{});
  ui.message("산타할아버지 배를 최대한 빵빵하게 키워보세요.");

  function paintScene(){
    if(!art?.naturalWidth)return;
    const {width,height}=canvas;
    ctx.drawImage(art,0,0,width,height);
    if(!distortion)return;
    // Stretch the torso while keeping the face and the surrounding room fixed.
    for(let y=321;y<603;y+=4){
      const swell=Math.sin((y-321)/282*Math.PI)*distortion*136;
      const left=187,right=523;
      ctx.drawImage(art,0,y,left,4,0,y,left-swell,4);
      ctx.drawImage(art,left,y,right-left,4,left-swell,y,right-left+2*swell,4);
      ctx.drawImage(art,right,y,width-right,4,right+swell,y,width-right-swell,4);
    }
    ctx.save();
    ctx.globalAlpha=Math.min(1,Math.max(0,(distortion-.18)/.65));
    ctx.strokeStyle="#613122";
    ctx.lineWidth=5;
    ctx.lineCap="round";
    for(const side of [-1,1]){
      const eye=351+side*41;
      ctx.beginPath();ctx.moveTo(eye-side*11,216-distortion*11);
      ctx.quadraticCurveTo(eye,204-distortion*5,eye+side*12,220);ctx.stroke();
      ctx.fillStyle="#fff6df";
      ctx.beginPath();ctx.ellipse(eye,244,11,11+distortion*3,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#4e2b21";
      ctx.beginPath();ctx.ellipse(eye+side*2,245,4,6,0,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle="#542320";
    ctx.beginPath();ctx.ellipse(352,295,12+distortion*3,5+distortion*9,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  function draw(units){
    distortion=units/1000000;
    paintScene();
  }

  function shuffleDigits(time){
    if(time-lastShuffle<40)return;
    lastShuffle=time;
    digits.textContent=(Math.floor(Math.random()*1000000)/10000).toFixed(4)+"%";
  }

  function mute() {
    if(sound) { void sound.context.close().catch(()=>{}); sound=undefined; }
  }
  function vibrate(pattern){globalThis.navigator?.vibrate?.(pattern);}
  function begin(id){
    if(finished||started!==null)return false;
    owner=id;
    started=performance.now();
    shuffleDigits(started);
    const Audio=globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if(Audio)try{
      const context=new Audio();
      sound={context};
      const wind=context.createOscillator(), gain=context.createGain();
      wind.type="triangle";
      wind.frequency.value=85;
      gain.gain.value=.014;
      wind.connect(gain).connect(context.destination);
      wind.start();
      Object.assign(sound,{wind,gain});
      void context.resume().catch(()=>{});
    }catch{mute();}
    return true;
  }
  function end(time){
    if(finished||started===null)return;
    const elapsed=time-started;
    const popped=elapsed>=duration;
    const score=inflationScore(elapsed,duration);
    finished=true;
    mute();
    button.disabled=true;
    room.dataset.popped=String(popped);
    const percentage=((popped?1000000:score)/10000).toFixed(4)+"%";
    draw(popped?1000000:score);
    digits.textContent=percentage;
    resultOutput.textContent=percentage;
    if(popped){
      vibrate(100);
      const sparks=ui.node("div","","belly-sparks");
      for(let i=0;i<8;i++){
        const spark=ui.node("span",i%2?"✦":"✧","belly-spark");
        spark.style.setProperty("--spark-angle",i*45+"deg");
        sparks.append(spark);
      }
      room.append(sparks);
      ui.later(110,()=>draw(0));
    }
    const result=popped?"펑! 100.0000%에 도달했어요.":"팽창률 "+(score/10000).toFixed(4)+"%";
    ui.message(result);
    ui.later(popped?650:480,()=>ui.end(score,result));
  }
  function cancel(){
    if(finished)return;
    started=owner=null;
    alarm=false;
    vibrationLevel=0;
    digits.textContent="—.————%";
    lastShuffle=-Infinity;
    draw(0);
    mute();
  }
  const options={signal:ui.signal};
  button.addEventListener("pointerdown",event=>{
    if(event.button!==0||!begin(event.pointerId))return;
    button.setPointerCapture(event.pointerId);
  },options);
  button.addEventListener("pointerup",event=>{if(owner===event.pointerId)end(performance.now());},options);
  for(const type of ["pointercancel","lostpointercapture"]) {
    button.addEventListener(type,event=>{if(owner===event.pointerId)cancel();},options);
  }
  button.addEventListener("keydown",event=>{
    if(event.key!==" "&&event.key!=="Enter")return;
    event.preventDefault();
    if(!event.repeat)begin(event.key);
  },options);
  button.addEventListener("keyup",event=>{if(owner===event.key)end(performance.now());},options);
  button.addEventListener("blur",cancel,options);
  ui.signal.addEventListener("abort",mute,{once:true});
  ui.loop(time=>{
    if(finished||started===null)return;
    const elapsed=Math.max(0,time-started);
    if(elapsed>=duration){end(time);return;}
    draw(inflationScore(elapsed,duration));
    shuffleDigits(time);
    if(sound){
      const ratio=elapsed/duration;
      sound.wind.frequency.value=85+ratio*160;
      sound.gain.gain.value=.014+ratio*.044;
    }
    const nextVibration=elapsed/duration>=.93?2:elapsed/duration>=.72?1:0;
    if(nextVibration>vibrationLevel){
      vibrationLevel=nextVibration;
      vibrate(vibrationLevel===1?12:24);
    }
    if(!alarm&&duration-elapsed<=100){
      alarm=true;
      vibrate([35,20,35]);
      if(sound){
        const {context}=sound;
        const heart=context.createOscillator(), volume=context.createGain(), at=context.currentTime;
        heart.frequency.value=55;
        volume.gain.setValueAtTime(.12,at);
        volume.gain.setValueAtTime(.01,at+.035);
        volume.gain.setValueAtTime(.16,at+.055);
        volume.gain.linearRampToValueAtTime(0,at+.1);
        heart.connect(volume).connect(context.destination);
        heart.start(at);
        heart.stop(at+.1);
      }
    }
  });
}

