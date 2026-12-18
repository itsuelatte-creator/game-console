
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { quickGameIds, quickGames } from "../mini/quick-game-catalog.mjs";
import { quickExecutors } from "../mini/quick-games.mjs";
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

test("all 31 titles have a route, runner, ranking and challenge registration",()=>{
  assert.equal(quickGameIds.length,31);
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
test("a red-light start fails immediately",()=>{
  const {ui,controls,timers,results}=makeUI();
  quickExecutors["traffic-start"](ui);
  controls[0].onclick();
  timers.shift().callback();
  assert.deepEqual(results,[{score:0,text:"부정출발"}]);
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

