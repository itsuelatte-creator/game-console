import { displayGameTitle, gameVisibilityFields } from "../js/public-game-visibility.js";
import { advanceKart, kartScore, kartTime } from "../mini/kart-race.mjs";
import { cocoaAmount, pourPercent, pourResult } from "../mini/pouring-games.mjs";
import { giftThrowResult } from "../mini/tower-gift.mjs";
import { inflationScore } from "../mini/santa-belly.mjs";

import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { quickGameIds, quickGames } from "../mini/quick-game-catalog.mjs";
import { santaSearchStage } from "../mini/find-santa.mjs";
import { makeQuickMathQuestion, quickExecutors } from "../mini/quick-games.mjs";
import { miniScoreText } from "../mini/catalog.mjs";
import { shareGames } from "../challenge/share-model.mjs";
import { isGameVisible } from "../js/game-visibility-policy.mjs";

function makeUI(difficulty=0) {
  const listeners=new Map();
  const ticks=[], timers=[], results=[], controls=[];
  const ctx=new Proxy({}, {get(target,key) {
    if(key in target)return target[key];
    return ()=>{};
  }});
  class Element {
    children=[];
    style={setProperty(){}};
    dataset={};
    constructor(tag,text="",className=""){Object.assign(this,{tag,textContent:text,className});}
    append(...items){this.children.push(...items);}
    prepend(item){this.children.unshift(item);}
    before(){}
    replaceChildren(...items){this.children=items;}
    setAttribute(name,value){this[name]=value;}
    getContext(){return ctx;}
    getBoundingClientRect(){return {left:0,top:0,width:420,height:500};}
    setPointerCapture(){}
    toDataURL(){return "data:image/png;base64,AA==";}
    addEventListener(name,fn){listeners.set(this.tag+":"+name,fn);}
  }
  const controller=new AbortController();
  const ui={
    difficulty, signal:controller.signal, board:new Element("board"),
    node(...args){return new Element(...args);},
    control(label,action){const button=new Element("button",label);button.onclick=action;controls.push(button);return button;},
    hud(){},message(){},
    loop(callback){ticks.push(callback);},
    later(ms,callback){timers.push({ms,callback});},
    end(score,text){results.push({score,text});controller.abort();}
  };
  return {ui,listeners,ticks,timers,results,controls};
}

test("all 16 titles have a route, runner, ranking and challenge registration",()=>{
  assert.equal(quickGameIds.length,16);
  assert.deepEqual(Object.keys(quickExecutors).sort(),[...quickGameIds].sort());
  const home=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const rankings=readFileSync(new URL("../rankings/index.html",import.meta.url),"utf8");
  const rules=readFileSync(new URL("../firestore.rules",import.meta.url),"utf8");
  for(const id of quickGameIds){
    const page=readFileSync(new URL("../"+id+"/index.html",import.meta.url),"utf8");
    assert.ok(page.includes('data-game="'+id+'"'));
    assert.ok(home.includes('href="./'+id+'/"'));
    assert.ok(rankings.includes('"'+id+'"'));
    assert.ok(rules.includes("'"+id+"'"));
    assert.equal(shareGames[id],quickGames[id].name);
    assert.equal(isGameVisible(id,new Map()),false);
    for (const difficulty of [0,1,2]) {
      const {ui,ticks}=makeUI(difficulty);
      quickExecutors[id](ui);
      for(const tick of ticks)tick();
      assert.ok(ui.board.children.length,id);
    }
  }
});
test("number order adds one second for the wrong tap and records board size",()=>{
  const {ui,results}=makeUI(2);
  quickExecutors["number-order"](ui);
  const buttons=ui.board.children[0].children;
  const button=number=>buttons.find(item=>+item.textContent===number);
  button(2).onclick();
  assert.equal(button(2).disabled,undefined);
  for(let value=1;value<=25;value++)button(value).onclick();
  assert.match(results[0].text,/오터치 1회/);
  assert.ok(results[0].score<=2999000);
  assert.match(miniScoreText("number-order",results[0].score),/^25개/);
});
test("a red-light start restarts the countdown without recording a loss",()=>{
  const {ui,listeners,timers,results,controls}=makeUI();
  quickExecutors["traffic-start"](ui);
  listeners.get("button:pointerdown")({button:0,pointerId:1});
  assert.equal(controls[0].disabled,true);
  assert.equal(results.length,0);
  timers.shift().callback();
  assert.equal(controls[0].disabled,false);
});
test("zero-prefixed answers can clear all six digit-memory stages",()=>{
  const original=Math.random;
  Math.random=()=>0;
  try{
    const {ui,timers,results}=makeUI();
    quickExecutors["digit-memory"](ui);
    const keypad=ui.board.children[0];
    const zero=keypad.children.find(button=>button.textContent==="0");
    const confirm=keypad.children.find(button=>button.textContent==="확인");
    for(let digits=3;digits<=8;digits++){
      timers.shift().callback();
      for(let i=0;i<digits;i++)zero.onclick();
      confirm.onclick();
    }
    assert.equal(results[0].score,6);
  }finally{Math.random=original;}
});


test("Santa search keeps one target and increases crowd size and speed", () => {
  const early = santaSearchStage(1, () => 0);
  const late = santaSearchStage(10, () => 0);
  assert.equal(early.crowd.filter(santa => santa.target).length, 1);
  assert.equal(late.crowd.filter(santa => santa.target).length, 1);
  assert.ok(late.crowd.length > early.crowd.length);
  assert.ok(late.crowd[0].speed > early.crowd[0].speed);
  assert.equal(early.seconds,10);
  assert.equal(late.seconds,10);
  assert.equal(new Set([1,3,5,7,9].map(n => santaSearchStage(n).theme[0])).size, 5);
});

test("Santa search distinguishes a drag from a target tap and saves clears on timeout", () => {
  const original = Math.random;
  Math.random = () => 0;
  try {
    const {ui, listeners, ticks, results} = makeUI();
    quickExecutors["find-santa"](ui);
    const event = (x,y) => ({pointerId:1, pointerType:"touch", clientX:x, clientY:y});
    const dispatch = (name,x,y) => listeners.get("canvas:" + name)(event(x,y));
    const target = santaSearchStage(1, () => 0).crowd.find(santa => santa.target);
    const time = performance.now();
    ticks[0](time);
    dispatch("pointerdown", target.x, target.y);
    dispatch("pointermove", target.x+30, target.y);
    dispatch("pointerup", target.x, target.y);
    dispatch("pointerdown", target.x, target.y);
    dispatch("pointerup", target.x, target.y);
    ticks[0](performance.now() + 11000);
    assert.equal(results[0].score, 1);
  } finally {
    Math.random = original;
  }
});

test("quick math includes integer division and increases the number of operands", () => {
  for (let mode=0; mode<4; mode++) {
    for (const [difficulty,round,count] of [[0,10,2],[1,1,2],[1,6,3],[2,1,3],[2,6,4]]) {
      for (let repetition=0; repetition<30; repetition++) {
        const question=makeQuickMathQuestion(difficulty,round,mode);
        const {expression,answer}=question;
        const tokens=expression.match(/\d+/g);
        assert.equal(tokens.length,count,expression);
        assert.ok(expression.includes(["+","−","×","÷"][mode]),expression);
        assert.ok(Number.isInteger(answer) && answer>=0,expression);
        if (mode===3) {
          const [, dividend, divisor]=expression.match(/(\d+) ÷ (\d+)/);
          assert.equal(Number(dividend)%Number(divisor),0,expression);
        }
      }
    }
  }
});

test("up down updates the possible range and newest directional record", () => {
  const original=Math.random;
  Math.random=()=>0.49;
  try {
    const {ui,listeners,results}=makeUI();
    quickExecutors["up-down"](ui);
    const [range,form,records]=ui.board.children;
    const input=form.children[0];
    const submit=value=>{
      input.value=String(value);
      listeners.get("form:submit")({preventDefault(){}});
    };
    submit(20);
    submit(70);
    assert.equal(range.children[1].textContent,"21 ~ 69");
    const history=records.children[2];
    assert.equal(history.children[0].children[2].textContent,"DOWN ↓");
    assert.equal(history.children[1].children[2].textContent,"UP ↑");
    submit(80);
    assert.equal(history.children.length,2);
    submit(50);
    assert.equal(results[0].score,8);
  } finally {
    Math.random=original;
  }
});

test("Santa belly preserves four decimal places and scores a burst as zero",()=>{
  assert.equal(inflationScore(2999.999,3000),999999);
  assert.equal(inflationScore(3000,3000),0);
  assert.equal(inflationScore(3001,3000),0);
  assert.equal(miniScoreText("santa-belly",999824),"99.9824%");
});

test("Santa belly shuffles decorative digits and reveals the measured value only after release",()=>{
  const original=Math.random;
  try {
    Math.random=()=>.25;
    const {ui,listeners,ticks,timers,results}=makeUI();
    quickExecutors["santa-belly"](ui);
    const [digits,output]=ui.board.children[0].children;
    assert.equal(output.textContent,"");
    listeners.get("button:keydown")({key:" ",preventDefault(){}});
    assert.equal(digits.textContent,"25.0000%");
    Math.random=()=>.75;
    ticks[0](performance.now()+80);
    assert.equal(digits.textContent,"75.0000%");
    assert.equal(output.textContent,"");
    listeners.get("button:keyup")({key:" "});
    timers.shift().callback();
    assert.equal(output.textContent,miniScoreText("santa-belly",results[0].score));
    assert.equal(digits.textContent,output.textContent);
  } finally {
    Math.random=original;
  }
});

test("Santa belly uses one control and renders a burst before ending at zero",()=>{
  const {ui,listeners,ticks,timers,results,controls}=makeUI();
  quickExecutors["santa-belly"](ui);
  assert.deepEqual(controls.map(button=>button.textContent),["꾹 눌러 부풀리기!"]);
  listeners.get("button:keydown")({key:" ",preventDefault(){}});
  ticks[0](performance.now()+4000);
  const room=ui.board.children[1];
  assert.equal(room.dataset.popped,"true");
  assert.equal(room.children[1].children.length,8);
  assert.equal(ui.board.children[0].children[1].textContent,"100.0000%");
  for(const timer of timers)timer.callback();
  assert.equal(results[0].score,0);
});

test("tower gifts score exact floor centers highest and distinguish centimeter error",()=>{
  const power=Math.pow((74+19)/119,1/1.35);
  const perfect=giftThrowResult(74,power);
  const near=giftThrowResult(74,power-.0003);
  const wrong=giftThrowResult(74,.3);
  assert.equal(perfect.floor,74);
  assert.equal(perfect.centimeters,0);
  assert.equal(perfect.grade,"PERFECT");
  assert.ok(near.centimeters>0 && near.score<perfect.score && near.score>wrong.score);
  assert.equal(giftThrowResult(1,0).floor,-19);
  assert.equal(giftThrowResult(1,Math.pow(20/119,1/1.35)).centimeters,0);
  assert.equal(giftThrowResult(100,1).centimeters,0);
  assert.ok(giftThrowResult(100,1.2).floor>100);
  assert.equal(giftThrowResult(100,100).score,0);
});

test("pour games use exact precision, reject overfill and count cocoa in flight",()=>{
  assert.equal(pourPercent(999412),"99.9412%");
  assert.equal(pourResult(999412,false).score,999412);
  assert.equal(pourResult(1000000,false).score,0);
  assert.equal(pourResult(1000000,true).score,0);
  assert.ok(pourResult(999900,true).score>pourResult(999950,true).score);
  assert.ok(pourResult(999950,true).score>pourResult(999800,true).score);
  assert.equal(cocoaAmount(0,3000,320,14500),974500);
});

test("kart acceleration is time-based and scoring keeps four decimal places",()=>{
  const first=advanceKart(0,2,10);
  assert.equal(first.distance,20);
  assert.equal(first.speed,20);
  const second=advanceKart(first.speed,2,10);
  const full=advanceKart(0,4,10);
  assert.ok(Math.abs(first.distance+second.distance-full.distance)<1e-9);
  assert.equal(advanceKart(10,2,-9).speed,0);
  assert.equal(kartTime(6230.2),"6.2302초");
  assert.ok(kartScore(6230.2)>kartScore(6230.3));
});

test("name overrides stay independent from game visibility and can be reset",()=>{
  const flags=new Map([["archery",true],...gameVisibilityFields("game-name-archery",{title:"겨울 양궁"})]);
  assert.equal(displayGameTitle(flags,"archery","양궁"),"겨울 양궁");
  assert.equal(isGameVisible("archery",flags),true);
  flags.set("game-name-archery","");
  assert.equal(displayGameTitle(flags,"archery","양궁"),"양궁");
});
