export const kartRankingId="traffic-kart-100m";
export const kartScoreBase=10000000;
export const kartScore=ms=>Math.max(0,kartScoreBase-Math.round(ms*10));
export const kartTime=ms=>(ms/1000).toFixed(4)+"초";

export function advanceKart(speed,seconds,acceleration){
  const limit=acceleration>0?26:0;
  const moving=Math.min(seconds,Math.max(0,(limit-speed)/acceleration));
  return {distance:speed*moving+.5*acceleration*moving**2+limit*(seconds-moving),
    speed:Math.min(26,Math.max(0,speed+acceleration*seconds))};
}

const W=400,H=440;
function box(ctx,x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function polygon(ctx,points,fill){
  ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function ellipse(ctx,x,y,rx,ry,fill){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function title(ctx,word,x,y,size,fill="#eaf6ff"){
  ctx.fillStyle=fill;ctx.textAlign="center";ctx.font="bold "+size+"px system-ui";ctx.fillText(word,x,y);
}
function trackArt(ctx,distance,boost){
  ctx.setTransform(2,0,0,2,0,0);
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky?.addColorStop(0,"#102441");sky?.addColorStop(.55,"#365773");sky?.addColorStop(1,"#5a6872");
  box(ctx,0,0,W,H,sky??"#1c3655");
  const horizon=148;
  polygon(ctx,[[182,horizon],[218,horizon],[400,H],[0,H]],"#3c444d");
  for(const side of [-1,1]){
    const edge=200+side*18;
    polygon(ctx,[[edge,horizon],[edge+side*19,horizon],[200+side*220,H],[200+side*190,H]],"#a3afb4");
    polygon(ctx,[[edge+side*7,horizon],[200+side*200,87],[200+side*200,278],[edge+side*7,horizon+16]],"#252f3b");
    for(let i=0;i<5;i++){
      const x=200+side*(44+i*35),y=141-i*12;
      box(ctx,x-1,y,2,30+i*8,"#9db3c2");
      ellipse(ctx,x,y,10,5,"#a3ddff35");box(ctx,x-5,y-3,10,5,"#e4f7ff");
    }
  }
  const depth=meters=>1/(1+meters*.068);
  for(let marker=0;marker<=100;marker+=25){
    const ahead=marker-distance+5;
    if(ahead<0)continue;
    const p=depth(ahead),y=horizon+p*282, half=15+177*p;
    const thickness=Math.max(1,8*p);
    for(let i=0;i<12;i++)box(ctx,200-half+(i*half/6),y,half/6,thickness,i%2?"#edf1eb":"#222b37");
    title(ctx,marker+"M",200,y-4,Math.max(10,18*p));
  }
  for(let i=0;i<23;i++){
    const ahead=(i*6+144-distance)%144;
    const p=depth(ahead),y=horizon+p*282;
    box(ctx,200-p*2,y,Math.max(1,p*4),Math.max(1,p*p*21),"#f2f1df");
    const wall=28+168*p;
    for(const side of [-1,1])box(ctx,200+side*wall-4*p,y-p*25,8*p,17*p,i%3?"#b7d6e4":"#ca775e");
  }
  ellipse(ctx,200,375,70,13,"#152028a6");
  for(const x of [148,252]){
    ellipse(ctx,x,352,15,23,"#111923");
    ellipse(ctx,x-3,347,7,15,"#384651");
  }
  polygon(ctx,[[162,321],[238,321],[247,365],[228,377],[172,377],[153,365]],"#222d3d");
  polygon(ctx,[[176,317],[223,317],[228,363],[172,363]],"#a93439");
  polygon(ctx,[[193,319],[207,319],[211,363],[189,363]],"#f3b16d");
  ellipse(ctx,200,307,27,23,"#182636");
  ellipse(ctx,198,300,24,18,"#c34937");
  polygon(ctx,[[178,301],[220,301],[215,311],[183,311]],"#97c7df");
  box(ctx,153,330,94,7,"#899aa5");
  box(ctx,181,367,38,7,"#303c49");
  if(boost){
    for(const x of [177,223])polygon(ctx,[[x-6,373],[x+6,373],[x,410]],"#ffcf62");
    title(ctx,"PERFECT LAUNCH!",200,232,19,"#ffe18d");
  }
}

export function kartRace(ui){
  const scene=ui.node("div","","kart-scene");
  const canvas=ui.node("canvas","","kart-view");
  canvas.width=W*2;canvas.height=H*2;
  canvas.setAttribute("aria-label","카트 뒤에서 바라본 100m 트랙");
  const ctx=canvas.getContext("2d");
  const badge=ui.node("span","대기 중","kart-status");
  badge.setAttribute("role","status");
  const lights=ui.node("div","","kart-lights");
  lights.setAttribute("aria-label","출발 신호");
  for(const mark of ["빨강","주황","초록"]){
    const light=ui.node("span");
    light.setAttribute("aria-label",mark);
    lights.append(light);
  }
  scene.append(canvas,lights,badge);
  ui.board.append(scene);
  let locked=false,owner=null,finished=false,amberAt,greenAt,greenShown=false;
  let previous,distance=0,speed=0,fouls=0,launched=null,boostUntil=0,best=0,rank=null;
  const button=ui.control("액셀 (꾹 누르기)",()=>{});
  ui.personalRanking?.().then(record=>{
    if(!ui.signal.aborted){best=record.best;rank=record.rank;}
  }).catch(()=>{});
  function reset(now){
    locked=false;owner=null;distance=speed=0;previous=now;launched=null;boostUntil=0;
    greenShown=false;amberAt=now+1200;greenAt=amberAt+350+Math.random()*1050;
    lights.dataset.phase="red";badge.textContent="대기 중";scene.dataset.foul="false";
    button.disabled=false;
    ui.message("초록불이 켜지면 액셀을 누르세요.");
  }
  function update(time){
    if(locked||finished||!greenShown)return;
    while(previous<time){
      const end=owner!==null&&previous<boostUntil?Math.min(time,boostUntil):time;
      const dt=(end-previous)/1000;
      const acceleration=owner===null?-9:previous<boostUntil?16:10;
      const run=advanceKart(speed,dt,acceleration);
      if(distance+run.distance>=100){
        let low=0,high=dt;
        for(let i=0;i<24;i++){
          const mid=(low+high)/2;
          if(distance+advanceKart(speed,mid,acceleration).distance>=100)high=mid;else low=mid;
        }
        const finish=previous+high*1000;
        distance=100;finished=true;button.disabled=true;badge.textContent="완주";
        const total=finish-greenAt, reaction=launched-greenAt;
        ui.hud(["최고 기록",kartTime(Math.min(best?(kartScoreBase-best)/10:Infinity,total))],["현재 랭킹",rank===null?"—":rank+"위"],["반칙 횟수",fouls],["거리","100M"]);
        ui.end(kartScore(total),"총 "+kartTime(total)+" · 반응 "+kartTime(reaction)+" · 주행 "+kartTime(finish-launched));
        return;
      }
      distance+=run.distance;speed=run.speed;previous=end;
    }
  }
  function siren(){
    const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
    if(!Audio)return;
    try{
      const audio=new Audio(),oscillator=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime;
      oscillator.type="sawtooth";oscillator.frequency.setValueAtTime(560,at);oscillator.frequency.linearRampToValueAtTime(240,at+.24);
      gain.gain.setValueAtTime(.065,at);gain.gain.linearRampToValueAtTime(0,at+.25);
      oscillator.connect(gain).connect(audio.destination);oscillator.start();oscillator.stop(at+.26);
      oscillator.onended=()=>void audio.close().catch(()=>{});
      void audio.resume().catch(()=>{});
    }catch{}
  }
  function press(id){
    if(locked||finished||owner!==null)return;
    const time=performance.now();
    if(!greenShown){
      fouls++;locked=true;button.disabled=true;badge.textContent="반칙!";scene.dataset.foul="true";
      siren();ui.message("부정출발! 잠시 후 다시 시작합니다.");
      ui.later(750,()=>reset(performance.now()));
      return;
    }
    update(time);
    if(finished)return;
    owner=id;
    if(launched===null){
      launched=time;
      if(time-greenAt<=80){boostUntil=time+650;ui.message("퍼펙트 런치!");}
      else ui.message("100M 결승선까지 액셀을 유지하세요.");
    }
    badge.textContent="주행 중";
  }
  function release(id){
    if(owner!==id)return;
    update(performance.now());owner=null;
  }
  const options={signal:ui.signal};
  button.addEventListener("pointerdown",event=>{
    if(event.button!==0)return;
    press(event.pointerId);
    if(owner===event.pointerId)button.setPointerCapture(event.pointerId);
  },options);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(name,event=>release(event.pointerId),options);
  button.addEventListener("keydown",event=>{
    if(event.key!==" "&&event.key!=="Enter")return;
    event.preventDefault();if(!event.repeat)press(event.key);
  },options);
  button.addEventListener("keyup",event=>release(event.key),options);
  button.addEventListener("blur",()=>release(owner),options);
  reset(performance.now());
  ui.loop((time=performance.now())=>{
    if(finished)return;
    if(!locked&&!greenShown&&time>=greenAt){
      greenShown=true;greenAt=previous=time;badge.textContent="출발!";
    }
    lights.dataset.phase=greenShown?"green":!locked&&time>=amberAt?"amber":"red";
    update(time);
    if(finished)return;
    trackArt(ctx,distance,time<boostUntil);
    ui.hud(["최고 기록",best?kartTime((kartScoreBase-best)/10):"—"],["현재 랭킹",rank===null?"—":rank+"위"],
      ["반칙 횟수",fouls],["거리",Math.floor(distance)+"M"]);
  });
}

