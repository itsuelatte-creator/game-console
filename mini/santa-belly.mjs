export function inflationScore(elapsed, duration) {
  return elapsed >= duration ? 0 : Math.max(0,Math.floor(elapsed / duration * 1000000));
}

export function santaBelly(ui) {
  const gauge=ui.node("output","0.0000%","belly-readout");
  const room=ui.node("div","","belly-room");
  room.setAttribute("aria-hidden","true");
  const santa=ui.node("div","","belly-santa");
  const head=ui.node("div","🎅","belly-head");
  const belly=ui.node("div","","belly-coat");
  const buttons=ui.node("span","●","belly-buttons");
  belly.append(buttons);
  santa.append(belly,head);
  room.append(ui.node("span","🎄","belly-tree"),ui.node("span","🔥","belly-fire"),santa);
  const meter=ui.node("progress","","belly-meter");
  meter.max=1000000;
  meter.value=0;
  meter.setAttribute("aria-label","팽창률");
  ui.board.append(gauge,room,meter);
  let hidden=false, started=null, finished=false, alarm=false, owner=null;
  let sound, vibrationLevel=0;
  const duration=2800+Math.random()*900;
  const button=ui.control("꾹 눌러 부풀리기!",()=>{});
  const hide=ui.control("게이지 가리기",()=>{
    if(started!==null||finished)return;
    hidden=!hidden;
    hide.textContent=hidden?"게이지 보이기":"게이지 가리기";
    hide.setAttribute("aria-pressed",String(hidden));
    draw(0);
  });
  hide.setAttribute("aria-pressed","false");
  ui.message("100%가 되기 직전에 손을 떼세요.");

  function draw(units){
    const ratio=units/1000000;
    gauge.textContent=hidden&&!finished?"— — — —":(units/10000).toFixed(4)+"%";
    meter.hidden=hidden&&!finished;
    meter.value=units;
    room.style.setProperty("--belly-scale",String(0.85+ratio*.72));
    room.style.setProperty("--belly-heat",String(ratio*.42));
    room.dataset.strain=ratio>.86?"high":"low";
  }

  function mute() {
    if(sound) { void sound.context.close().catch(()=>{}); sound=undefined; }
  }
  function vibrate(pattern){globalThis.navigator?.vibrate?.(pattern);}
  function begin(id){
    if(finished||started!==null)return false;
    owner=id;
    started=performance.now();
    hide.disabled=true;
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
    button.disabled=hide.disabled=true;
    room.dataset.popped=String(popped);
    draw(popped?1000000:score);
    if(popped)vibrate(100);
    const result=popped?"펑! 100.0000%에 도달했어요.":"팽창률 "+(score/10000).toFixed(4)+"%";
    ui.message(result);
    ui.later(480,()=>ui.end(score,result));
  }
  function cancel(){
    if(finished)return;
    started=owner=null;
    alarm=false;
    vibrationLevel=0;
    hide.disabled=false;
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

