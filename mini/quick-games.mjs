
const rand = (min,max) => min+Math.floor(Math.random()*(max-min+1));
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const now = () => performance.now();
const elapsed = start => now()-start;
const format = value => (value/1000).toFixed(2)+"초";
const rankTime = (ms,bonus=1000000) => Math.max(1,bonus-Math.round(ms));
const grade = (value,a,b) => value<=a?"S":value<=b?"A":"B";
const shuffle = items => {
  for(let i=items.length-1;i>0;i--){
    const j=rand(0,i);
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
};
function fixedClock(ui,duration,update,done){
  let start=now(), penalty=0, active=true;
  const remaining=()=>Math.max(0,duration-elapsed(start)-penalty);
  function check(){
    if(!active)return false;
    const left=remaining();
    update(left);
    if(left>0)return true;
    active=false;
    done();
    return false;
  }
  ui.loop(check);
  return {
    check,
    penalize(ms){penalty+=ms;check();}
  };
}
function grid(ui,columns){
  const target=ui.node("div","","quick-grid");
  target.style.setProperty("--columns",columns);
  ui.board.append(target);
  return target;
}
function numericForm(ui,label,submit){
  const form=ui.node("form","","quick-form");
  const input=ui.node("input");
  input.type="text";
  input.inputMode="numeric";
  input.autocomplete="off";
  input.setAttribute("aria-label",label);
  const button=ui.node("button","확인","mini-button");
  button.type="submit";
  form.append(input,button);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    submit(input.value.trim(),input);
  },{signal:ui.signal});
  ui.board.append(form);
  return input;
}
function upDown(ui){
  const started=now(), answer=rand(1,100);
  let low=1,high=100,attempts=0;
  const bounds=ui.node("p","1 – 100","quick-prompt");
  const history=ui.node("ol","","quick-history");
  ui.board.append(bounds);
  numericForm(ui,"1부터 100 사이 숫자",(value,input)=>{
    if(!/^\d{1,3}$/.test(value)||+value<low||+value>high){
      ui.message(low+"~"+high+" 사이의 숫자를 입력하세요.");
      return;
    }
    const guess=+value;
    attempts++;
    const time=elapsed(started);
    if(guess===answer){
      ui.end(11-attempts,"등급 "+grade(attempts,4,7)+" · "+attempts+"회 만에 성공 · "+format(time));
      return;
    }
    const hint=guess<answer?"UP ↑":"DOWN ↓";
    history.prepend(ui.node("li",guess+" · "+hint));
    if(attempts===10){ui.end(0,"10회 사용 · 정답 "+answer+" · "+format(time));return;}
    if(guess<answer)low=guess+1;
    else high=guess-1;
    bounds.textContent=low+" – "+high;
    ui.hud(["남은 시도",10-attempts]);
    ui.message(hint);
    input.value="";
  });
  ui.board.append(history);
  ui.hud(["남은 시도",10]);
}
function numberOrder(ui){
  const side=3+ui.difficulty,n=side*side;
  const tiles=grid(ui,side), started=now();
  let next=1, misses=0;
  const update=()=>ui.hud(["다음 숫자",next],["기록",format(elapsed(started)+misses*1000)],["오터치",misses]);
  for(const number of shuffle(Array.from({length:n},(_,i)=>i+1))){
    const tile=ui.node("button",String(number),"quick-tile");
    tile.onclick=()=>{
      if(number!==next){misses++;ui.message("오터치 +1초");update();return;}
      tile.disabled=true;
      next++;
      if(next>n){
        const raw=elapsed(started), total=raw+misses*1000;
        ui.end((ui.difficulty+1)*1000000-Math.min(999999,Math.round(total)),n+"개 완료 · "+format(total)+" (실제 "+format(raw)+") · 오터치 "+misses+"회");
      }
      update();
    };
    tiles.append(tile);
  }
  ui.loop(update);
}
function oddColor(ui){
  let points=0;
  const tiles=grid(ui,3);
  const timer=fixedClock(ui,30000,left=>ui.hud(["남은 시간",format(left)],["정답",points]),()=>ui.end(points,"정답 "+points+"개"));
  function next(){
    const side=Math.min(7,3+Math.floor(points/3)), hue=rand(0,359), odd=rand(0,side*side-1);
    const light=rand(38,56), difference=Math.max(3,15-points*.8);
    tiles.style.setProperty("--columns",side);
    tiles.replaceChildren();
    for(let i=0;i<side*side;i++){
      const tile=ui.node("button","","quick-tile");
      tile.setAttribute("aria-label",(i+1)+"번 색상");
      tile.style.backgroundColor="hsl("+hue+" 67% "+(light+(i===odd?difference:0))+"%)";
      tile.onclick=()=>{
        if(!timer.check())return;
        if(i!==odd){timer.penalize(2000);ui.message("오답 −2초");return;}
        points++;
        next();
      };
      tiles.append(tile);
    }
  }
  next();
}
function digitMemory(ui){
  const display=ui.node("p","","quick-prompt quick-digits");
  const keypad=grid(ui,3);
  keypad.before(display);
  let digits=3, answer="", typed="", cleared=0;
  function show(){
    answer=Array.from({length:digits},()=>rand(0,9)).join("");
    typed="";
    display.textContent=answer;
    keypad.hidden=true;
    ui.hud(["단계",digits-2],["자릿수",digits]);
    ui.later(Math.max(1600,3000-(digits-3)*250),()=>{
      display.textContent="—";
      keypad.hidden=false;
    });
  }
  const enter=()=>{
    if(typed.length!==digits){ui.message(digits+"자리를 입력하세요.");return;}
    if(typed!==answer){ui.end(cleared,"마지막 성공 "+cleared+"단계 · 정답 "+answer+" · 입력 "+typed);return;}
    cleared++;
    if(digits===8){ui.end(cleared,"8자리 성공 · "+cleared+"단계 완료");return;}
    digits++;
    show();
  };
  for(const key of [1,2,3,4,5,6,7,8,9,"지우기",0,"확인"]){
    const button=ui.node("button",String(key),"quick-tile");
    button.onclick=()=>{
      if(key==="확인"){enter();return;}
      typed=key==="지우기"?typed.slice(0,-1):(typed+key).slice(0,digits);
      display.textContent=typed||"—";
    };
    keypad.append(button);
  }
  show();
}
function dicePredict(ui){
  const face=ui.node("p","⚀","quick-prompt");
  ui.board.append(face);
  const picks=grid(ui,6);
  let rounds=0,correct=0,selected=0,rolling=false;
  const roll=ui.control("굴리기",()=>{
    if(!selected||rolling)return;
    rolling=true;roll.disabled=true;
    const prediction=selected, result=rand(1,6);
    for(let i=0;i<5;i++)ui.later(i*90,()=>{face.textContent="⚀⚁⚂⚃⚄⚅"[rand(0,5)];});
    ui.later(470,()=>{
      face.textContent="⚀⚁⚂⚃⚄⚅"[result-1];
      rounds++;
      if(prediction===result)correct++;
      ui.message("예측 "+prediction+" · 결과 "+result);
      rolling=false;selected=0;
      for(const button of picks.children)button.setAttribute("aria-pressed","false");
      update();
      if(rounds===10)ui.end(correct,"예측 성공 "+correct+"/10회 · 성공률 "+correct*10+"%");
    });
  });
  roll.disabled=true;
  for(let pick=1;pick<=6;pick++){
    const button=ui.node("button",String(pick),"quick-tile");
    button.setAttribute("aria-pressed","false");
    button.onclick=()=>{
      if(rolling)return;
      selected=pick;
      for(const item of picks.children)item.setAttribute("aria-pressed",String(item===button));
      roll.disabled=false;
    };
    picks.append(button);
  }
  function update(){ui.hud(["굴린 횟수",rounds+"/10"],["정답",correct]);}
  update();
}
function quickMath(ui){
  const question=ui.node("p","","quick-prompt");
  ui.board.append(question);
  const choices=grid(ui,2);
  let round=0, correct=0, responseTotal=0, answered=0, deadline, started;
  function next(){
    if(round===10){
      ui.end(correct,"정답 "+correct+"/10 · 정답률 "+correct*10+"% · 평균 응답 "+(answered?format(responseTotal/answered):"—"));
      return;
    }
    round++;
    const mode=rand(0,ui.difficulty===2?2:1), limit=ui.difficulty?35:9;
    let a=rand(1,mode===2?12:limit), b=rand(1,mode===2?9:limit);
    if(mode===1&&b>a)[a,b]=[b,a];
    const answer=mode===0?a+b:mode===1?a-b:a*b;
    question.textContent=a+" "+["+","−","×"][mode]+" "+b+" = ?";
    choices.replaceChildren();
    const offsets=shuffle([-5,-4,-3,-2,-1,1,2,3,4,5]).filter(n=>answer+n>=0).slice(0,3);
    started=now();deadline=started+3000;
    for(const value of shuffle([answer,...offsets.map(n=>answer+n)])){
      const button=ui.node("button",String(value),"quick-tile");
      button.onclick=()=>{
        if(!deadline)return;
        if(now()>=deadline){next();return;}
        answered++;responseTotal+=elapsed(started);
        if(value===answer)correct++;
        next();
      };
      choices.append(button);
    }
  }
  next();
  ui.loop(()=>{
    if(!deadline)return;
    if(now()>=deadline){deadline=0;next();}
    if(!ui.signal.aborted)ui.hud(["문제",round+"/10"],["남은 시간",format(Math.max(0,deadline-now()))],["정답",correct]);
  });
}
function blinkCount(ui){
  const scene=grid(ui,5);
  let round=0,answer=0,score=0;
  const input=numericForm(ui,"물체 개수",(value)=>{
    if(input.disabled||!/^\d{1,2}$/.test(value))return;
    if(+value===answer)score++;
    if(round===10){ui.end(score,"정답 "+score+"/10");return;}
    next();
  });
  function next(){
    round++;
    answer=rand(3+Math.floor(round/2),6+Math.floor(round/2));
    const occupied=new Set(shuffle(Array.from({length:20},(_,i)=>i)).slice(0,answer));
    scene.replaceChildren(...Array.from({length:20},(_,i)=>ui.node("span",occupied.has(i)?"✦":"","quick-blink-cell")));
    input.value="";input.disabled=true;
    ui.hud(["라운드",round+"/10"],["정답",score]);
    ui.later(Math.max(340,735-round*35),()=>{
      scene.replaceChildren();
      input.disabled=false;
    });
  }
  next();
}
function appleWeight(ui){
  const fruit=ui.node("p","🍎","quick-prompt");
  ui.board.append(fruit);
  const step=[100,50,25][ui.difficulty];
  const weight=100+rand(0,400/step)*step;
  fruit.style.fontSize=(42+Math.cbrt(weight/100)*35)+"px";
  ui.message("사과의 크기를 기억하세요.");
  ui.later(2000,()=>{
    fruit.textContent="";
    const picks=grid(ui,3);
    ui.message("사과는 몇 g이었나요?");
    for(let value=100;value<=500;value+=step){
      const button=ui.node("button",value+"g","quick-tile");
      button.onclick=()=>ui.end(Math.max(0,100-Math.round(Math.abs(value-weight)/4)),"실제 "+weight+"g · 선택 "+value+"g · 오차 "+Math.abs(value-weight)+"g");
      picks.append(button);
    }
  });
}


const width=360,height=270;
const oscillate = cycle => 1-Math.abs((cycle%2)-1);
const precision = (error,range) => clamp(Math.round(100*(1-error/range)),0,100);
function court(ui,label){
  const canvas=ui.node("canvas","","quick-court");
  canvas.width=width;canvas.height=height;
  canvas.tabIndex=0;
  canvas.setAttribute("aria-label",label);
  ui.board.append(canvas);
  return {canvas,ctx:canvas.getContext("2d"),
    point(event){
      const r=canvas.getBoundingClientRect();
      return {x:clamp((event.clientX-r.left)*width/r.width,0,width),y:clamp((event.clientY-r.top)*height/r.height,0,height)};
    }
  };
}
function background(ctx,color="#151d3b"){
  ctx.fillStyle=color;ctx.fillRect(0,0,width,height);
}
function line(ctx,x,y,endX,endY,color,thickness=3){
  ctx.strokeStyle=color;ctx.lineWidth=thickness;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
}
function disk(ctx,x,y,r,color,outline=false){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  if(outline){ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();}
  else{ctx.fillStyle=color;ctx.fill();}
}
function caption(ctx,text,x,y,color="#f5edff",size=20){
  ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.textAlign="center";
  ctx.fillText(text,x,y);
}
const timingConfigs={
  "exact-half":{target:50,scale:100,digits:1,unit:"%",range:50},
  "pixel-match":{target:180,scale:360,digits:0,unit:"px",range:180},
  "coin-edge":{target:90,scale:180,digits:0,unit:"°",range:90},
  "rotating-arrow":{target:0,scale:360,digits:0,unit:"°",range:180},
  "circle-size":{target:75,scale:105,digits:0,unit:"px",range:75},
  "magnet-match":{target:180,scale:360,digits:0,unit:"px",range:180},
  "elevator-stop":{target:7,scale:9,digits:2,unit:"층",range:6,min:1},
  "thread-needle":{target:180,scale:360,digits:0,unit:"px",range:18}
};
function timing(ui,id){
  const config=timingConfigs[id], {canvas,ctx}=court(ui,"목표와 움직이는 표시");
  const started=now(), offset=Math.random()*2, speed=.82+ui.difficulty*.29;
  const angular=id==="rotating-arrow"||id==="coin-edge";
  const tolerance=[13,9,6][ui.difficulty];
  const current=()=>{
    const cycle=offset+elapsed(started)/1000*speed;
    return (angular?cycle%1:oscillate(cycle))*config.scale+(config.min??0);
  };
  function draw(value){
    background(ctx);
    if(id==="rotating-arrow"){
      const angle=value*Math.PI/180;
      disk(ctx,180,130,94,"#7894bd",true);
      line(ctx,180,130,180,37,"#ffda8a",3);
      line(ctx,180,130,180+Math.sin(angle)*81,130-Math.cos(angle)*81,"#69e8fa",8);
      const tipX=180+Math.sin(angle)*84, tipY=130-Math.cos(angle)*84;
      for (const wing of [-.55,.55]) {
        line(ctx,tipX,tipY,tipX-Math.sin(angle+wing)*19,tipY+Math.cos(angle+wing)*19,"#69e8fa",5);
      }
    }else if(id==="coin-edge"){
      const half=Math.max(3,64*Math.abs(Math.cos(value*Math.PI/180)));
      ctx.beginPath();ctx.ellipse(180,136,half,72,0,0,2*Math.PI);
      ctx.fillStyle=value<=90?"#ffc85d":"#d99746";ctx.fill();
      ctx.strokeStyle="#fff0ae";ctx.lineWidth=4;ctx.stroke();
      if(half>19)caption(ctx,value<90?"앞":"뒤",180,143,"#573a21");
    }else if(id==="circle-size"){
      disk(ctx,180,135,75,"#ffdb8b",true);
      disk(ctx,180,135,Math.max(1,value),"#5ae1f5",true);
    }else if(id==="elevator-stop"){
      for(let floor=1;floor<=10;floor++){
        const y=240-(floor-1)*22;
        line(ctx,115,y,248,y,floor===7?"#ffda8a":"#5d6f9c",floor===7?4:1);
        caption(ctx,String(floor),92,y+5);
      }
      ctx.fillStyle="#57c9e9";ctx.fillRect(167,229-(value-1)*22,46,22);
    }else{
      const x=id==="exact-half"?20+value*3.2:value;
      if(id==="magnet-match"){
        disk(ctx,180,134,[33,25,17][ui.difficulty],"#ffd681",true);
        caption(ctx,"🧲",180,155,"#fff",52);
        caption(ctx,"🧲",x,110,"#fff",43);
      }else if(id==="thread-needle"){
        line(ctx,180,56,180,221,"#c0cce7",8);
        disk(ctx,180,133,tolerance,"#090e23",true);
        line(ctx,x,159,x,133,"#71f2c2",4);
        disk(ctx,x,133,4,"#71f2c2");
      }else{
        line(ctx,20,134,340,134,"#42567e",15);
        line(ctx,180,69,180,196,"#ffdc88",Math.max(2,6-ui.difficulty*2));
        line(ctx,x,94,x,173,"#68e4fa",4);
        if(id==="exact-half"){
          caption(ctx,"0%",28,216);caption(ctx,"50%",180,216);caption(ctx,"100%",327,216);
        }
      }
    }
  }
  function stop(){
    if(ui.signal.aborted)return;
    const factor=10**config.digits;
    const position=Math.round(current()*factor)/factor;
    const shown=id==="rotating-arrow"?position%360:position;
    const distance=Math.abs(shown-config.target);
    const error=id==="rotating-arrow"?Math.min(distance,360-distance):distance;
    const score=id==="thread-needle"&&error>tolerance?0:precision(error,config.range);
    draw(shown);
    if(id==="coin-edge"&&!error)canvas.animate?.([{transform:"rotate(-5deg)"},{transform:"rotate(3deg)"},{transform:"rotate(0deg)"}],430);
    const result=id==="circle-size"?"일치율 "+(100*(1-error/config.target)).toFixed(1)+"%":
      "정지 "+shown.toFixed(config.digits)+config.unit+" · 오차 "+error.toFixed(config.digits)+config.unit;
    const title=!error?"PERFECT! · ":id==="thread-needle"?(score?"통과 · ":"실패 · "):"";
    finishAfter(ui,score,title+result,420,canvas);
  }
  const button=ui.control(id==="magnet-match"?"붙이기":"정지",stop);
  let stopped=false;
  const activate=()=>{if(stopped)return;stopped=true;button.disabled=true;stop();};
  button.onclick=activate;
  if(id==="coin-edge")canvas.onclick=activate;
  ui.loop(()=>{if(!stopped)draw(current());});
}
function finishAfter(ui,score,text,ms=0,canvas){
  ui.message(text);
  ui.later(ms,()=>ui.end(score,text,undefined,canvas?.toDataURL()));
}
function redDot(ui){
  const {canvas,ctx,point}=court(ui,"빨간 점을 누르세요");
  let hits=0,misses=0,reactionTotal=0,spawned=now(),target;
  const radius=[19,13,8][ui.difficulty];
  function next(){
    const former=target;
    do{target={x:rand(24,width-24),y:rand(24,height-24)};}
    while(former&&Math.hypot(target.x-former.x,target.y-former.y)<45);
    background(ctx);
    disk(ctx,target.x,target.y,radius,"#ff4868");
    spawned=now();
  }
  const timer=fixedClock(ui,10000,left=>ui.hud(["남은 시간",format(left)],["점수",hits-misses]),()=>
    ui.end(Math.max(0,hits-misses),"적중 "+hits+"회 · 감점 "+misses+"회 · 평균 반응 "+(hits?Math.round(reactionTotal/hits)+"ms":"—")));
  canvas.onclick=event=>{
    if(!timer.check())return;
    const p=point(event);
    if(Math.hypot(p.x-target.x,p.y-target.y)<=radius){hits++;reactionTotal+=elapsed(spawned);next();}
    else misses++;
  };
  next();
}
function fakeTouch(ui){
  const lane=ui.node("button","준비","quick-signal");
  ui.board.append(lane);
  const sequence=shuffle([true,true,true,true,true,false,false,false,false,false]);
  let index=-1,correct=0,wrong=0,active=false;
  const advance=()=>{
    index++;
    if(index===10){lane.disabled=true;ui.end(Math.max(0,correct-wrong),"정답 "+correct+"회 · 오답 "+wrong+"회");return;}
    active=true;
    lane.textContent=sequence[index]?"초록 · 터치":"빨강 · 대기";
    lane.dataset.signal=sequence[index]?"green":"red";
    ui.hud(["신호",index+1+"/10"],["점수",correct-wrong]);
    ui.later(850-ui.difficulty*180+rand(0,120),advance);
  };
  lane.onclick=()=>{
    if(!active)return;
    active=false;
    if(sequence[index])correct++;else wrong++;
    ui.hud(["신호",index+1+"/10"],["점수",correct-wrong]);
  };
  ui.later(430,advance);
}
function fuse(ui,id){
  const {ctx,canvas}=court(ui,"폭탄과 도화선");
  const visible=id==="cut-fuse", duration=visible?rand(4400,7600):rand(3000,10000), started=now();
  let done=false;
  function render(ms,blast=false){
    background(ctx,blast?"#76262b":"#171e38");
    caption(ctx,blast?"💥":"💣",302,166,"#fff",65);
    const front=visible?30+235*clamp(ms/duration,0,1):44+Math.sin(ms/470)*14;
    line(ctx,30,141,277,141,"#c39660",7);
    if(!blast)caption(ctx,"🔥",front,149,"#fff",30);
  }
  function end(success){
    if(done)return;
    done=true;button.disabled=true;
    const left=Math.max(0,duration-elapsed(started));
    const distance=235*left/duration;
    render(duration-left,!success);
    const detail=visible?"남은 도화선 "+distance.toFixed(1)+"px":"폭발까지 "+Math.round(left)+"ms";
    finishAfter(ui,success?Math.max(1,precision(left,duration)):0,success?detail:"폭발! · "+detail,480,canvas);
  }
  const button=ui.control(visible?"끊기":"정지",()=>end(elapsed(started)<duration));
  ui.loop(()=>{
    if(done)return;
    const ms=elapsed(started);
    if(ms>=duration)end(false);else render(ms);
  });
}
function trafficStart(ui){
  const {ctx,canvas}=court(ui,"경주 출발 신호등");
  const delay=rand(2000,5000), started=now();
  let greenAt=null, done=false;
  function draw(green){
    background(ctx);
    disk(ctx,180,125,73,"#30364d");
    disk(ctx,180,125,53,green?"#40f28d":"#ff4960");
    caption(ctx,green?"출발":"대기",180,224);
  }
  const button=ui.control("출발",()=>{
    if(done)return;
    done=true;button.disabled=true;
    if(greenAt===null){finishAfter(ui,0,"부정출발",260,canvas);return;}
    const ms=Math.round(elapsed(greenAt));
    finishAfter(ui,rankTime(ms),"반응 시간 "+ms+"ms · 등급 "+grade(ms,180,300),260,canvas);
  });
  draw(false);
  ui.loop(()=>{
    if(!done&&greenAt===null&&elapsed(started)>=delay){greenAt=now();draw(true);ui.message("출발!");}
  });
}
function iceBreak(ui){
  const {canvas,ctx}=court(ui,"얼음");
  const goal=rand(7,12)+ui.difficulty*4;
  let taps=0;
  function draw(){
    background(ctx);
    ctx.fillStyle=taps===goal?"#244c68":"#64c6ed";ctx.fillRect(89,50,182,167);
    for(let i=0;i<Math.min(taps,20);i++){
      const a=i*2.4;
      line(ctx,180,134,180+Math.cos(a)*(25+i*3),134+Math.sin(a)*(25+i*3),"#d7f8ff",2);
    }
    if(taps===goal)caption(ctx,"✦",180,155,"#e4feff",72);
  }
  const timer=fixedClock(ui,10000,left=>ui.hud(["남은 시간",format(left)],["타격",taps+"/"+goal]),()=>{
    ui.end(taps===goal?100:0,(taps===goal?"정확히 성공":taps<goal?"미완성":"초과")+" · "+taps+"/"+goal+"회");
  });
  const tap=()=>{
    if(!timer.check())return;
    taps++;
    draw();
    if(taps===goal)ui.message("얼음이 깨졌어요! 더 누르지 마세요.");
    if(taps>goal)ui.end(0,"목표 초과 · "+taps+"/"+goal+"회");
  };
  canvas.onclick=tap;
  ui.control("타격",tap);
  draw();
}


function pointerDrag(ui,canvas,point,allow,complete){
  let start;
  canvas.addEventListener("pointerdown",event=>{
    if(!event.isPrimary||event.button!==0||start)return;
    const first=point(event);
    if(!allow(first))return;
    start={...first,id:event.pointerId};
    canvas.setPointerCapture(event.pointerId);
  },{signal:ui.signal});
  canvas.addEventListener("pointerup",event=>{
    if(start?.id!==event.pointerId)return;
    const first=start;start=undefined;
    complete(first,point(event));
  },{signal:ui.signal});
  canvas.addEventListener("lostpointercapture",()=>{start=undefined;},{signal:ui.signal});
}
function lineLength(ui){
  const {canvas,ctx,point}=court(ui,"기억한 길이만큼 가로로 드래그하세요");
  const target=rand(58,254);
  let phase="show";
  background(ctx);
  line(ctx,(width-target)/2,133,(width+target)/2,133,"#8adffc",6);
  ui.later(2000,()=>{phase="draw";background(ctx);caption(ctx,"기억한 길이만큼 드래그",180,140);});
  pointerDrag(ui,canvas,point,()=>phase==="draw",(a,b)=>{
    const length=Math.round(Math.abs(b.x-a.x));
    if(length<4)return;
    phase="end";
    const error=Math.abs(length-target), percent=100*error/target;
    background(ctx);
    line(ctx,(width-target)/2,100,(width+target)/2,100,"#ffce78",6);
    line(ctx,(width-length)/2,168,(width+length)/2,168,"#8adffc",6);
    caption(ctx,"기준 "+target+"px",180,80);
    caption(ctx,"입력 "+length+"px",180,151);
    finishAfter(ui,precision(error,target),"기준 "+target+"px · 입력 "+length+"px · 오차 "+error+"px ("+percent.toFixed(1)+"%)",420,canvas);
  });
}
function holdButton(ui,button,onStart,onEnd,onCancel){
  let held=false;
  const begin=()=>{
    if(held||button.disabled)return;
    held=true;onStart();
  };
  const end=cancelled=>{
    if(!held)return;
    held=false;
    if(cancelled)onCancel();else onEnd();
  };
  button.addEventListener("pointerdown",event=>{
    if(!event.isPrimary||event.button!==0)return;
    button.setPointerCapture(event.pointerId);begin();
  },{signal:ui.signal});
  button.addEventListener("pointerup",event=>{if(event.isPrimary)end(false);},{signal:ui.signal});
  button.addEventListener("lostpointercapture",()=>end(true),{signal:ui.signal});
  button.addEventListener("pointercancel",()=>end(true),{signal:ui.signal});
  for(const type of ["keydown","keyup"]){
    button.addEventListener(type,event=>{
      if(![" ","Enter"].includes(event.key))return;
      event.preventDefault();
      if(type==="keydown"){if(!event.repeat)begin();}else end(false);
    },{signal:ui.signal});
  }
  button.addEventListener("blur",()=>end(true),{signal:ui.signal});
}
function balloon(ui){
  const {canvas,ctx}=court(ui,"풍선");
  const limit=rand(59,105);
  let began=null,done=false;
  const size=()=>22+(began===null?0:elapsed(began)*.036);
  function draw(radius){
    background(ctx,radius>70?"#472348":"#1d2246");
    if(done&&radius>=limit){caption(ctx,"💥",180,164,"#fff",95);return;}
    line(ctx,180,129+radius,165,246,"#efc1df");
    disk(ctx,180,124,radius,"#ff679e");
    disk(ctx,180-radius*.33,124-radius*.36,Math.max(3,radius*.12),"#ffd1e8");
  }
  function finish(popped){
    if(done)return;
    const radius=Math.min(limit,size());
    done=true;button.disabled=true;
    draw(radius);
    finishAfter(ui,popped?0:Math.round(radius),(popped?"풍선이 터졌어요":"부풀리기 성공")+" · 최종 반지름 "+radius.toFixed(1)+"px",430,canvas);
  }
  const button=ui.control("길게 눌러 부풀리기",()=>{});
  holdButton(ui,button,()=>{began=now();},()=>finish(size()>=limit),()=>{began=null;});
  ui.loop(()=>{if(!done){const radius=size();if(radius>=limit)finish(true);else draw(radius);}});
}
function movingCatch(ui,basketball){
  const {ctx,canvas}=court(ui,basketball?"농구공과 움직이는 골대":"계란과 움직이는 바구니");
  const started=now(), phase=Math.random()*2, flight=basketball?770:730;
  const targetAt=ms=>56+oscillate(phase+ms/660)*(width-112);
  let released=null,done=false;
  const button=ui.control(basketball?"슛":"계란 떨어뜨리기",()=>{
    if(released!==null)return;
    released=elapsed(started);button.disabled=true;
  });
  ui.loop(()=>{
    if(done)return;
    const ms=elapsed(started), taking=released!==null, t=taking?clamp((ms-released)/flight,0,1):0;
    const target=targetAt(t===1?released+flight:ms);
    background(ctx);
    const y=basketball?92:221;
    ctx.fillStyle="#f7c876";ctx.fillRect(target-27,y,54,7);
    line(ctx,target-25,y+5,target-15,y+28,"#d3e0f9",2);
    line(ctx,target+25,y+5,target+15,y+28,"#d3e0f9",2);
    line(ctx,target-15,y+28,target+15,y+28,"#d3e0f9",2);
    const ballY=basketball?218-126*t-103*Math.sin(Math.PI*t):43+178*t;
    caption(ctx,basketball?"🏀":"🥚",180,ballY,"#fff",33);
    if(t!==1)return;
    done=true;
    const difference=Math.abs(target-180), caught=difference<=20;
    const score=caught?100:basketball&&difference<=34?20:0;
    if(!basketball&&!caught)caption(ctx,"💥",180,235,"#fff",38);
    finishAfter(ui,score,caught?(basketball?"골인!":"성공!"):score?"림에 맞았어요":"실패",500,canvas);
  });
}
function hardBrake(ui){
  const {ctx,canvas}=court(ui,"자동차와 정지선");
  const started=now(), stopX=296, velocity=110, deceleration=160, startX=45;
  let brakeAt=null, done=false;
  const button=ui.control("브레이크",()=>{
    if(brakeAt!==null)return;
    brakeAt=elapsed(started)/1000;button.disabled=true;
  });
  ui.loop(()=>{
    if(done)return;
    const t=elapsed(started)/1000;
    const slowdown=brakeAt===null?0:Math.min(t-brakeAt,velocity/deceleration);
    const x=brakeAt===null?startX+velocity*t:startX+velocity*(brakeAt+slowdown)-deceleration*slowdown**2/2;
    background(ctx);
    line(ctx,0,169,360,169,"#7180a0",34);
    line(ctx,stopX,115,stopX,189,"#ffd98b",4);
    caption(ctx,"🚗",Math.min(x,345)-15,160,"#fff",40);
    if(x<=stopX&&(brakeAt===null||slowdown<velocity/deceleration))return;
    done=true;button.disabled=true;
    const distance=stopX-x;
    finishAfter(ui,distance<0?0:precision(distance,160),(distance<0?"정지선 초과 ":"정지선까지 ")+Math.abs(distance).toFixed(1)+"px",400,canvas);
  });
}
function launchDistance(ui,frog){
  const {ctx,canvas}=court(ui,frog?"개구리와 연잎":"돌멩이와 착지 목표");
  const start=38, target=frog?rand(195,232)+ui.difficulty*26:rand(170,296);
  const tolerance=frog?36-ui.difficulty*7:100;
  let began=null, flight=null, done=false;
  const power=()=>began===null?0:clamp(elapsed(began)/1600,0,1);
  const button=ui.control(frog?"길게 눌러 점프":"길게 눌러 힘 충전",()=>{});
  holdButton(ui,button,()=>{began=now();},()=>{
    const strength=power();
    flight={start:now(),strength,x:start+300*strength};button.disabled=true;
  },()=>{began=null;});
  ui.loop(()=>{
    if(done)return;
    const t=flight?clamp(elapsed(flight.start)/700,0,1):0;
    const x=flight?start+(flight.x-start)*t:start;
    background(ctx,frog?"#144653":"#23304d");
    line(ctx,0,214,360,214,frog?"#58c2b3":"#788ab1",4);
    ctx.fillStyle=frog?"#66bb61":"#f5bf76";ctx.fillRect(target-25,202,50,12);
    line(ctx,target,190,target,220,"#fff1ca",2);
    caption(ctx,frog?"🐸":"🪨",x,204-92*Math.sin(Math.PI*t),"#fff",33);
    const strength=flight?.strength??power();
    ui.hud(["충전",Math.round(strength*100)+"%"],["목표 거리",target-start+"px"]);
    if(!flight||t<1)return;
    done=true;
    const error=Math.abs(x-target), success=!frog||error<=tolerance;
    if(!success)caption(ctx,"💦",x,230,"#fff",35);
    finishAfter(ui,success?precision(error,tolerance):0,(success?"착지":"물에 빠졌어요")+" · 힘 "+Math.round(strength*100)+"% · 이동 "+(x-start).toFixed(1)+"px · 오차 "+error.toFixed(1)+"px",460,canvas);
  });
}
function coinToss(ui){
  const {canvas,ctx,point}=court(ui,"동전을 목표 원 쪽으로 드래그하세요");
  const origin={x:180,y:220}, goal={x:rand(66,294),y:rand(52,117)};
  const radius=[36,26,18][ui.difficulty];
  let flight, done=false;
  pointerDrag(ui,canvas,point,p=>!flight&&Math.hypot(p.x-origin.x,p.y-origin.y)<40,(a,b)=>{
    const dx=b.x-a.x,dy=b.y-a.y;
    if(Math.hypot(dx,dy)<12)return;
    flight={start:now(),x:clamp(origin.x+dx*1.25,4,width-4),y:clamp(origin.y+dy*1.25,4,height-4)};
  });
  ui.loop(()=>{
    if(done)return;
    const t=flight?clamp(elapsed(flight.start)/690,0,1):0;
    const x=flight?origin.x+(flight.x-origin.x)*t:origin.x;
    const y=flight?origin.y+(flight.y-origin.y)*t-57*Math.sin(Math.PI*t):origin.y;
    background(ctx);
    disk(ctx,goal.x,goal.y,radius,"#ffd67d",true);
    disk(ctx,goal.x,goal.y,3,"#ffd67d");
    caption(ctx,"🪙",x,y,"#fff",32);
    if(t<1)return;
    done=true;
    const error=Math.hypot(x-goal.x,y-goal.y);
    finishAfter(ui,error<=radius?Math.max(1,precision(error,radius)):0,(error<=radius?"성공":"실패")+" · 중심 오차 "+error.toFixed(1)+"px",450,canvas);
  });
}
function parachute(ui){
  const {canvas,ctx}=court(ui,"낙하산과 목표 착륙 지점");
  const target=rand(175,225), wind=(target>200?-1:1)*rand(23,36);
  const xStart=target-wind*.85, ground=221;
  let x=xStart,y=30,speed=68,opened=false,done=false,previous=now();
  function draw(){
    background(ctx,"#223b5f");
    line(ctx,0,ground,width,ground,"#5ab080",14);
    line(ctx,target-21,ground,target+21,ground,"#ffdd8c",7);
    caption(ctx,opened?"🪂":"●",x,y,"#fff",opened?36:22);
    ui.hud(["고도",Math.round(ground-y)+"px"],["낙하 속도",Math.round(speed)+"px/s"],["바람",wind>0?"→":"←"]);
  }
  const button=ui.control("낙하산 펼치기",()=>{opened=true;button.disabled=true;});
  ui.loop(()=>{
    if(done)return;
    const stamp=now(),dt=Math.min(.05,(stamp-previous)/1000);
    previous=stamp;
    speed=opened?Math.max(43,speed-dt*340):speed+dt*104;
    if(opened)x+=wind*dt;
    y=Math.min(ground,y+speed*dt);
    draw();
    if(y<ground)return;
    done=true;button.disabled=true;
    const error=Math.abs(x-target),success=speed<=70&&error<=22;
    finishAfter(ui,success?Math.max(1,precision(error,24)):0,(success?"착륙 성공":"착륙 실패")+" · 속도 "+Math.round(speed)+"px/s · 중심 오차 "+error.toFixed(1)+"px",470,canvas);
  });
}
const quickExecutors={
  "up-down":upDown,"number-order":numberOrder,"odd-color":oddColor,"digit-memory":digitMemory,
  "red-dot":redDot,"line-length":lineLength,"fake-touch":fakeTouch,"balloon-limit":balloon,
  "ice-break":iceBreak,"dice-predict":dicePredict,"hard-brake":hardBrake,"quick-math":quickMath,
  "blink-count":blinkCount,"parachute-landing":parachute,"coin-toss":coinToss,
  "apple-weight":appleWeight,"traffic-start":trafficStart,
  "stop-bomb":ui=>fuse(ui,"stop-bomb"),"cut-fuse":ui=>fuse(ui,"cut-fuse"),
  "one-shot-basketball":ui=>movingCatch(ui,true),"egg-drop":ui=>movingCatch(ui,false),
  "stone-flick":ui=>launchDistance(ui,false),"frog-jump":ui=>launchDistance(ui,true)
};
for(const id of Object.keys(timingConfigs))quickExecutors[id]=ui=>timing(ui,id);
export {quickExecutors};

