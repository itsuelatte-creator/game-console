import { rankMilliseconds, rankSeconds } from "../js/ranking-time.mjs";
import { randInt, duelResult, reactionGrade, reactionAverage, clamp } from "./models.mjs";
import { inverseReaction, packedScore } from "./catalog.mjs?v=timed-stage";

export function targetGame(ui){
  let stage=1,score=0,roundScore=0,combo=0,best=0,bulls=0,feverEnd=0,deadline=0,targets=[],lastSpawn=0;
  const plane=ui.node("div","","target-plane");plane.tabIndex=0;
  plane.setAttribute("aria-label","조준 영역. 방향키로 이동하고 스페이스로 발사");
  const cursor=ui.node("span","","target-cursor");cursor.hidden=true;
  const rings=ui.node("span","","target-impact");rings.hidden=true;
  plane.append(cursor,rings);ui.board.append(plane);
  let aimX=.5,aimY=.5;
  function wave(now) {
    const count=stage>=4?2:1;
    targets.forEach(t=>t.element.remove());
    targets=Array.from({length:count},(_,index)=>{
      const element=ui.node("div","",index?"target-dot fake":"target-dot");
      plane.append(element);
      return {element,index,t0:now,seed:Math.random()*6.28,x:.5,y:.5,r:26,shield:false};
    });
    lastSpawn=now;
    positionTargets(now);
  }
  const goal=()=>90+stage*45;
  function begin(now){
    deadline=now+15000;roundScore=0;wave(now);ui.message("라운드 "+stage+" · 목표 "+goal()+"점");
  }
  function positionTargets(now){
    const w=plane.clientWidth,h=plane.clientHeight;
    for(const t of targets){
      const age=(now-t.t0)/1000, speed=1.04+stage*.16, base=Math.max(19,36-stage*1.2);
      t.r=base*(1+.14*Math.sin(age*3+t.seed));t.x=.5+Math.sin(age*speed+t.seed)*.36;
      t.y=.5+Math.cos(age*(t.index ? .96 : .7)*speed+t.seed)*.27;
      t.shield=!t.index&&stage>=3&&Math.floor(age*2.1)%6===3;
      t.element.classList.toggle("shield",t.shield);
      t.element.style.setProperty("--radius",t.r+"px");t.element.style.left=t.x*w+"px";t.element.style.top=t.y*h+"px";
    }
  }
  function draw(now){
    positionTargets(now);
    const remaining=Math.max(0,deadline-now);
    ui.hud(["라운드",stage],["점수",score],["콤보",combo],["시간",(remaining/1000).toFixed(1)+"초"]);
    if(!remaining){ui.end(packedScore("sweet-target",score,best),"최고 콤보 "+best+" · 라운드 "+stage);return;}
    plane.classList.toggle("fever",now<feverEnd);
    if(now-lastSpawn>(now<feverEnd?1150:2700))wave(now);
  }
  function fire(x,y){
    const now=performance.now();if(now>=deadline)return;
    const offsets=t=>Math.hypot(t.x*plane.clientWidth-x,t.y*plane.clientHeight-y);
    const match=[...targets].reverse().find(t=>offsets(t)<=t.r+7);
    rings.hidden=false;rings.style.left=x+"px";rings.style.top=y+"px";
    rings.classList.remove("pulse");void rings.offsetWidth;rings.classList.add("pulse");
    if(!match||match.index||match.shield){combo=0;bulls=0;ui.message(match?.shield?"실드에 막혔어요":match?.index?"가짜 과녁!":"빗나감");ui.pulse(145);return;}
    const bull=offsets(match)<=match.r*.28+3;
    combo++;best=Math.max(best,combo);bulls=bull?bulls+1:0;
    if(bull)deadline+=450;
    if(bulls===3){feverEnd=now+4200;bulls=0;}
    const gain=Math.round((bull?34:15)*(1+Math.min(combo-1,14)*.15)*(now<feverEnd?2:1));
    score+=gain;roundScore+=gain;
    ui.pulse(bull?660:495);
    ui.message((now<feverEnd?"피버 · ":"")+(bull?"불스아이":"명중")+" +"+gain+" · "+roundScore+"/"+goal());
    if(roundScore>=goal()){stage++;begin(now);}else wave(now);
  }
  plane.addEventListener("pointerdown",event=>{
    if(!event.isPrimary||event.button!==0)return;
    event.preventDefault();const box=plane.getBoundingClientRect();fire(event.clientX-box.left-plane.clientLeft,event.clientY-box.top-plane.clientTop);
  });
  plane.addEventListener("keydown",event=>{
    const delta={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[event.key];
    if(delta){
      event.preventDefault();aimX=clamp(aimX+delta[0],.02,.98);aimY=clamp(aimY+delta[1],.02,.98);
      cursor.hidden=false;cursor.style.left=aimX*100+"%";cursor.style.top=aimY*100+"%";
    } else if(event.code==="Space"&&!event.repeat){event.preventDefault();fire(aimX*plane.clientWidth,aimY*plane.clientHeight);}
  });
  begin(performance.now());plane.focus();ui.loop(draw);
}

export function reaction(ui){
  let results=[],phase="waiting",goAt=0,goStarted=0,warnings=0;
  const pad=ui.node("button","기다리세요","reaction-pad waiting");ui.board.append(pad);
  const history=ui.node("p");ui.board.append(history);
  function next(){
    phase="waiting";goAt=performance.now()+1500+Math.random()*3500;
    pad.className="reaction-pad waiting";pad.textContent="민트색이 될 때까지 기다리세요";
    ui.hud(["유효 시도",results.length+"/5"],["부정 출발",warnings]);
  }
  const tap=()=>{
    const now=performance.now();
    if(phase==="waiting"){
      warnings++;phase="pause";pad.className="reaction-pad bad";pad.textContent="부정 출발 · 다시 대기";
      ui.later(900,next);return;
    }
    if(phase!=="go")return;
    const elapsed=Math.round(now-goStarted);
    if(elapsed>=5000){phase="pause";pad.className="reaction-pad bad";pad.textContent="시간 초과 · 다시 대기";ui.later(850,next);return;}
    if(elapsed<50){phase="pause";warnings++;pad.className="reaction-pad bad";pad.textContent="신호와 거의 동시에 눌렀어요. 다시 시도하세요.";ui.later(900,next);return;}
    phase="pause";
    results.push(elapsed);history.textContent=results.map(value=>value+" ms").join(" · ");
    pad.className="reaction-pad";pad.textContent=elapsed+" ms";ui.pulse(650);
    ui.hud(["유효 시도",results.length+"/5"],["부정 출발",warnings]);
    const average=reactionAverage(results);
    if(average!==null) {
      ui.later(400,()=>ui.end(inverseReaction-rankMilliseconds(average),"평균 "+rankSeconds(average)+" · "+reactionGrade(average)+" · 개별 "+results.join(", ")+" ms"));
    }else ui.later(700,next);
  };
  pad.addEventListener("pointerdown",event=>{if(event.isPrimary&&event.button===0){event.preventDefault();tap();}});
  pad.addEventListener("click",event=>{if(event.detail===0)tap();});
  next();pad.focus();
  // Use two animation frames: update the visual signal, then timestamp after its first paint.
  ui.loop(()=>{
    if(phase==="waiting"&&performance.now()>=goAt){
      phase="arming";pad.className="reaction-pad go";pad.textContent="지금!";
    } else if(phase==="arming") {
      phase="go";goStarted=performance.now();navigator.vibrate?.(15);
    } else if(phase==="go"&&performance.now()-goStarted>=5000) {
      phase="pause";pad.className="reaction-pad bad";pad.textContent="5초가 지나 시도를 다시 시작해요";ui.later(850,next);
    }
  });
}

export function rps(ui){
  const symbols=["✊","✋","✌️"],names=["바위","보","가위"];
  let wins=0,draws=0,shield=0,hints=0,busy=false,deadline=0,maxTime=0,opponent;
  const duel=ui.node("div","✦","duel-display");duel.setAttribute("aria-live","polite");
  const timer=ui.node("progress");timer.setAttribute("aria-label","선택까지 남은 시간");
  const choices=ui.node("div","","rps-choices");
  ui.board.append(duel,timer,choices);
  const hint=ui.control("딜러 힌트",()=>{
    if(busy||!hints)return;
    hints--;
    const excluded=(opponent+1+randInt(2))%3;
    ui.message("딜러는 "+names[excluded]+"를 내지 않아요.");hud();
    hint.disabled=true;
  });
  const buttons=[2,0,1].map(id=>{
    const name=names[id];
    const button=ui.node("button","","rps-choice");
    button.append(ui.node("span",symbols[id]),ui.node("b",name));button.onclick=()=>pick(id);
    choices.append(button);return button;
  });
  function hud(){ui.hud(["연승",wins],["보호막",shield],["힌트",hints]);}
  function begin() {
    busy=false;opponent=randInt(3);maxTime=Math.max(850,3000-draws*400);deadline=performance.now()+maxTime;
    timer.max=maxTime;timer.value=maxTime;
    duel.textContent="✦";duel.classList.remove("clash");
    ui.board.style.setProperty("--arousal",String(Math.min(wins,12)/12));
    for(const b of buttons)b.disabled=false;
    hint.disabled=!hints;hud();
  }
  function lose(reason){ui.end(wins,wins+"연승 · "+reason);}
  function pick(id) {
    if(busy)return;
    if(performance.now()>=deadline){lose("시간 초과");return;}
    busy=true;buttons.forEach(b=>{b.disabled=true;});hint.disabled=true;
    duel.textContent=symbols[id]+"  ×  "+symbols[opponent];duel.classList.add("clash");
    const outcome=duelResult(id,opponent);
    if(outcome===1){
      wins++;draws=0;ui.message("승리 · "+wins+"연승");ui.pulse(670);
      if(wins===3||wins===10){shield++;ui.message("승리 · 보호막 획득");}
      if(wins===5){hints++;ui.message("승리 · 딜러 힌트 획득");}
      hud();ui.later(550,begin);
    } else if(outcome===0){
      draws++;ui.message("무승부 · 재대결 시간이 줄어요");ui.pulse(360);ui.later(600,begin);
    } else if(shield){
      shield--;draws=0;ui.message("보호막으로 패배를 막았어요");hud();ui.later(650,begin);
    } else {
      ui.message("패배");ui.pulse(160);ui.later(650,()=>lose("패배"));
    }
  }
  begin();ui.loop(now=>{
    if(busy)return;
    timer.value=Math.max(0,deadline-now);
    if(now>=deadline)lose("시간 초과");
  });
}



