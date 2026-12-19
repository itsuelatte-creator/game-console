import { pouringGame } from "./pouring-games.mjs?v=copper";
import { towerGift } from "./tower-gift.mjs?v=target-sky";
import { santaBelly } from "./santa-belly.mjs?v=expression";
import { drawEggBarn } from "./egg-barn.mjs";
import { findSanta } from "./find-santa.mjs?v=ten-seconds";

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
  const range=ui.node("div","","up-down-range");
  const bounds=ui.node("p","1 ~ 100","quick-prompt");
  range.append(ui.node("span","정답 범위"),bounds);
  ui.board.append(range);
  const records=ui.node("section","","up-down-records");
  const history=ui.node("ol","","quick-history");
  const empty=ui.node("p","아직 시도 기록이 없어요.","up-down-empty");
  records.append(ui.node("h3","시도 기록"),empty,history);
  const status=ui.board.parentElement?.querySelector(".up-down-feedback");
  if(status)delete status.dataset.direction;
  const guessInput=numericForm(ui,"1부터 100 사이 숫자",(value,input)=>{
    if(!/^\d{1,3}$/.test(value)||+value<low||+value>high){
      if(status)delete status.dataset.direction;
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
    const direction=guess<answer?"up":"down";
    const row=ui.node("li");
    const badge=ui.node("span",hint,"up-down-badge");
    badge.dataset.direction=direction;
    row.append(ui.node("span",attempts+".","up-down-attempt"),ui.node("strong",String(guess)),badge);
    history.prepend(row);
    history.scrollTop=0;
    empty.hidden=true;
    if(attempts===10){ui.end(0,"10회 사용 · 정답 "+answer+" · "+format(time));return;}
    if(guess<answer)low=guess+1;
    else high=guess-1;
    bounds.textContent=low+" ~ "+high;
    ui.hud(["남은 시도",10-attempts]);
    if(status)status.dataset.direction=direction;
    ui.message(hint);
    input.value="";
  });
  guessInput.placeholder="숫자를 입력하세요";
  guessInput.maxLength=3;
  ui.board.append(records);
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
export function makeQuickMathQuestion(difficulty, round, operator) {
  const count = difficulty === 2 ? (round >= 6 ? 4 : 3) : difficulty === 1 && round >= 6 ? 3 : 2;
  const limit = difficulty === 0 ? 7 : 9;
  let answer = rand(1, limit);
  let expression = String(answer);
  for (let i = 1; i < count; i++) {
    const mode = i === 1 ? operator : rand(0, 1);
    let term = rand(2, limit);
    if (mode === 0) answer += term;
    if (mode === 1) {
      if (term > answer) {
        expression = term + " − " + (i === 1 ? expression : "(" + expression + ")");
        answer = term - answer;
        continue;
      }
      answer -= term;
    }
    if (mode === 2) answer *= term;
    if (mode === 3) {
      expression = answer * term + " ÷ " + term;
      continue;
    }
    expression = (i === 1 ? expression : "(" + expression + ")") + " " + ["+", "−", "×"][mode] + " " + term;
  }
  return {expression, answer, count};
}

function quickMath(ui){
  const question=ui.node("p","","quick-prompt");
  ui.board.append(question);
  const choices=grid(ui,2);
  let operators=[];
  let round=0, correct=0, responseTotal=0, answered=0, deadline, started;
  function next(){
    if(round===10){
      deadline=0;
      ui.end(correct,"정답 "+correct+"/10 · 정답률 "+correct*10+"% · 평균 응답 "+(answered?format(responseTotal/answered):"—"));
      return;
    }
    round++;
    if (!operators.length) operators=shuffle([0,1,2,3]);
    const {expression,answer}=makeQuickMathQuestion(ui.difficulty,round,operators.pop());
    question.textContent=expression+" = ?";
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
  const sky=ui.node("section","","blink-sky");
  const prompt=ui.node("h3","별을 잘 보세요!","blink-prompt");
  sky.append(prompt);
  ui.board.append(sky);
  const scene=grid({...ui,board:sky},5);
  let round=0,answer=0,score=0;
  const input=numericForm(ui,"별 개수",(value)=>{
    if(input.disabled||!/^\d{1,2}$/.test(value))return;
    if(+value===answer)score++;
    if(round===10){ui.end(score,"정답 "+score+"/10");return;}
    next();
  });
  function next(){
    round++;
    answer=rand(3+Math.floor(round/2),6+Math.floor(round/2));
    const occupied=new Set(shuffle(Array.from({length:20},(_,i)=>i)).slice(0,answer));
    prompt.textContent="별을 잘 보세요!";
    scene.replaceChildren(...Array.from({length:20},(_,i)=>ui.node("span",occupied.has(i)?"★":"","quick-blink-cell")));
    input.value="";input.disabled=true;
    ui.hud(["라운드",round+"/10"],["정답",score]);
    ui.later(Math.max(340,735-round*35),()=>{
      scene.replaceChildren();
      prompt.textContent="방금 반짝인 별은 몇 개였을까요?";
      input.disabled=false;
    });
  }
  input.placeholder="별의 개수를 입력하세요";
  input.maxLength=2;
  next();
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
  "rotating-arrow":{target:0,scale:360,digits:0,unit:"°",range:180},
};
function timing(ui,id){
  const config=timingConfigs[id], {canvas,ctx}=court(ui,"목표와 움직이는 표시");
  const started=now(), offset=Math.random()*2, speed=.82+ui.difficulty*.29;
  const angular=id==="rotating-arrow"||id==="coin-edge";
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
    const score=precision(error,config.range);
    draw(shown);
    if(id==="coin-edge"&&!error)canvas.animate?.([{transform:"rotate(-5deg)"},{transform:"rotate(3deg)"},{transform:"rotate(0deg)"}],430);
    const result=id==="circle-size"?"일치율 "+(100*(1-error/config.target)).toFixed(1)+"%":
      "정지 "+shown.toFixed(config.digits)+config.unit+" · 오차 "+error.toFixed(config.digits)+config.unit;
    const title=!error?"PERFECT! · ":"";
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
function eggDrop(ui){
  const {ctx,canvas}=court(ui,"계란과 움직이는 바구니");
  const started=now(), phase=Math.random()*2, flight=730;
  const targetAt=ms=>56+oscillate(phase+ms/660)*(width-112);
  let released=null,done=false;
  const button=ui.control("계란 떨어뜨리기",()=>{
    if(released!==null)return;
    released=elapsed(started);button.disabled=true;
  });
  ui.hud(["점수",0],["남은 계란",1]);
  ui.message("타이밍을 맞춰 바구니에 계란을 넣으세요.");
  ui.loop(()=>{
    if(done)return;
    const ms=elapsed(started), taking=released!==null, t=taking?clamp((ms-released)/flight,0,1):0;
    const target=targetAt(t===1?released+flight:ms);
    const ballY=43+178*t;
    const caught=Math.abs(target-180)<=20;
    drawEggBarn(ctx,target,ballY,taking,t===1?caught:undefined);
    if(t!==1)return;
    if(caught)caption(ctx,"+100",180,181,"#fff0a9",21);
    done=true;
    const score=caught?100:0;
    ui.hud(["점수",score],["남은 계란",0]);
    finishAfter(ui,score,caught?"성공!":"실패",500,canvas);
  });
}
const quickExecutors={
  "titanic-pour":ui=>pouringGame(ui,false),
  "santa-cocoa":ui=>pouringGame(ui,true),
  "tower-gift":towerGift,
  "santa-belly": santaBelly,
  "find-santa": findSanta,
  "up-down":upDown,"number-order":numberOrder,"odd-color":oddColor,"digit-memory":digitMemory,
  "red-dot":redDot,"balloon-limit":balloon,
  "quick-math":quickMath,
  "blink-count":blinkCount,
  "traffic-start":trafficStart,
  "egg-drop":ui=>eggDrop(ui),
};
for(const id of Object.keys(timingConfigs))quickExecutors[id]=ui=>timing(ui,id);
export {quickExecutors};

