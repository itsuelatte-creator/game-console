import { mountChallengeShare } from "../challenge/share.js";
import { BASE_Y, HEIGHT, ROW, WIDTH, newStack, advanceStack, placeBlock, encodeStackScore, formatStackScore } from "./stack-model.mjs?v=perfect-total";

const game = "timing-stack";
const el = id => document.getElementById(id);
const canvas = el("stack-canvas"), ctx = canvas.getContext("2d");
const board = el("board"), result = el("result");
let rankingModule;
function rankingAPI() {
  rankingModule ??= import("../js/arcade-ranking-panel.js?v=stack-perfect").catch(error => {
    rankingModule = undefined;
    throw error;
  });
  return rankingModule;
}

async function refreshRanking(id) {
  const container = el(id);
  try {
    const { makeRankingPanel } = await rankingAPI();
    const view = makeRankingPanel(game);
    if(id === "end-ranking") view.panel.querySelector("ol").tabIndex = 0;
    container.replaceChildren(view.panel);
    await view.refresh();
  } catch {
    container.textContent = "랭킹에 연결하지 못했어요.";
  }
}

const palette = [[255,116,153],[255,160,113],[103,232,194],[110,190,255],[190,148,255]];
const stars = Array.from({length:38},(_,i)=>[(i*113.7)%WIDTH,(i*72.3)%HEIGHT, i%3===0 ? 1.4 : .7]);
let state = newStack(), mode = "intro", camera = 0, falling = [], previous = 0;
let flash = 0, feedbackUntil = 0, frame = 0, endTimer = 0, lastInput = -Infinity;
let run, audio;

function color(layer) {
  const index = Math.floor(layer/5) % palette.length, mix = (layer%5)/5;
  const a = palette[index], b = palette[(index+1)%palette.length];
  return a.map((value,i)=>Math.round(value+(b[i]-value)*mix)).join(",");
}
function blockShape(block, y, intensity, opacity = 1) {
  const rgb = color(block.layer);
  const depth = 5, h = ROW-2;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.shadowBlur = intensity;
  ctx.shadowColor = "rgba("+rgb+",.52)";
  const gradient = ctx.createLinearGradient(0,y,0,y+h);
  gradient.addColorStop(0,"rgba("+rgb+",.98)");
  gradient.addColorStop(1,"rgba("+rgb+",.44)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(block.x,y,block.width,h,Math.min(4,block.width/2));
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.62)";
  ctx.lineWidth = 1;
  ctx.stroke();
  if(block.width>10) {
    ctx.fillStyle = "#ffffff4a";
    ctx.fillRect(block.x+depth,y+3,block.width-depth*2,2);
  }
  ctx.restore();
}

function render() {
  ctx.setTransform(canvas.width/WIDTH,0,0,canvas.height/HEIGHT,0,0);
  const bg = ctx.createLinearGradient(0,0,0,HEIGHT);
  bg.addColorStop(0,"#171232"); bg.addColorStop(1,"#0c1227");
  ctx.fillStyle=bg;ctx.fillRect(0,0,WIDTH,HEIGHT);
  for(const [x,y,r] of stars) {
    ctx.fillStyle="#c8bfff54";
    ctx.beginPath();ctx.arc(x,(y+camera*.13)%HEIGHT,r,0,Math.PI*2);ctx.fill();
  }
  const floor = BASE_Y+ROW+camera;
  if (floor<HEIGHT) {
    ctx.strokeStyle="#bba3ee42";
    ctx.beginPath();ctx.moveTo(0,floor);ctx.lineTo(WIDTH,floor);ctx.stroke();
  }
  for(const block of state.blocks.slice(-28)) {
    const y = BASE_Y-block.layer*ROW+camera;
    if(y>-ROW&&y<HEIGHT) blockShape(block,y,5);
  }
  const movingY = BASE_Y-(state.layers+1)*ROW+camera;
  if(!state.over) {
    const top=state.blocks.at(-1);
    ctx.fillStyle="#c7a8ff1d";
    ctx.fillRect(top.x,movingY,top.width,ROW-2);
    blockShape({...state.moving,layer:state.layers+1},movingY,10+Math.min(state.combo,15)*1.4);
  }
  for(const bit of falling) {
    ctx.save();
    const y = BASE_Y-bit.layer*ROW+camera+bit.drop;
    ctx.translate(bit.x+bit.width/2+bit.drift,y+ROW/2);
    ctx.rotate(bit.angle);
    blockShape({...bit,x:-bit.width/2},-ROW/2,3,Math.max(0,1-bit.age/1.05));
    ctx.restore();
  }
  if(flash>0) {
    ctx.fillStyle="rgba(255,177,235,"+(flash*.24)+")";
    ctx.fillRect(0,0,WIDTH,HEIGHT);
  }
}

function resize() {
  const width = board.clientWidth;
  if(!width) return;
  const dpr=Math.min(devicePixelRatio || 1,3);
  canvas.width=Math.round(width*dpr);
  canvas.height=Math.round(width*HEIGHT/WIDTH*dpr);
  render();
}
new ResizeObserver(resize).observe(board);

function animate(time) {
  const dt = previous ? Math.min((time-previous)/1000,.045) : 0;
  previous=time;
  if(mode==="playing") advanceStack(state,dt);
  const focus = Math.max(0, (state.layers + 1)*ROW - (BASE_Y - 195));
  camera += (focus-camera)*(1-Math.exp(-8*dt));
  for(const bit of falling) {
    bit.age+=dt; bit.drop+=bit.vy*dt; bit.vy+=670*dt;
    bit.drift+=bit.direction*80*dt; bit.angle+=bit.direction*3.8*dt;
  }
  falling=falling.filter(bit=>bit.age<1.05);
  flash=Math.max(0,flash-dt*4);
  if(feedbackUntil && time>=feedbackUntil) {
    feedbackUntil=0;
    el("feedback").textContent="";
  }
  render();
  if(mode==="playing" || falling.length || feedbackUntil) frame=requestAnimationFrame(animate);
  else { frame=0; previous=0; }
}
function kickFrame() {
  if(!frame) frame=requestAnimationFrame(animate);
}

function updateHud() {
  el("layers").textContent=state.layers;
  el("combo").textContent=state.combo;
  el("perfect-count").textContent=state.perfects;
}
function tone(frequency, duration = .13, type = "sine") {
  if(!audio || audio.state!=="running") return;
  const oscillator=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
  oscillator.type=type; oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.075,now); gain.gain.exponentialRampToValueAtTime(.001,now+duration);
  oscillator.connect(gain).connect(audio.destination); oscillator.start(now); oscillator.stop(now+duration);
}

function start() {
  if(endTimer) clearTimeout(endTimer);
  if(result.open) result.close();
  try {
    const Engine=window.AudioContext || window.webkitAudioContext;
    if(Engine) { audio ??= new Engine(); void audio.resume().catch(()=>{}); }
  } catch { /* Play remains available without audio. */ }
  mode="playing";
  state=newStack(); falling=[]; camera=0; flash=0; feedbackUntil=0;
  previous=0;
  lastInput=performance.now();
  el("feedback").textContent="";
  el("ready").hidden=true;
  updateHud(); resize(); kickFrame(); board.focus({preventScroll:true});
}
el("play").onclick=()=>{
  mode="ready";
  el("intro").hidden=true;
  el("play-home").hidden=false;
  el("playfield").hidden=false;
  resize();
  el("start").focus();
};
el("start").onclick=start;
el("restart").onclick=start;

function drop() {
  if(mode!=="playing" || performance.now()-lastInput<105) return;
  lastInput=performance.now();
  const outcome=placeBlock(state);
  if(outcome.falling) falling.push({...outcome.falling,age:0,drop:0,drift:0,angle:0,vy:70});
  updateHud();
  if(outcome.type==="miss") {
    tone(105,.28,"triangle");
    mode="ending";
    endTimer=setTimeout(showResult,330);
    return;
  }
  if(outcome.type==="perfect") {
    flash=1;
    const badge=el("feedback");
    badge.textContent="PERFECT!";
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      for(const animation of badge.getAnimations())animation.cancel();
      badge.animate([{opacity:0,transform:"scale(.72)"},{opacity:1,transform:"scale(1.16)",offset:.35},{opacity:1,transform:"scale(1)"}],{duration:300});
    }
    feedbackUntil=performance.now()+700;
    tone(440*2**(Math.min(state.combo,16)/12),.18);
  } else {
    el("feedback").textContent="";
    feedbackUntil=0;
    tone(242,.1,"triangle");
  }
}
board.addEventListener("pointerdown", event=>{
  if(!event.isPrimary || event.button!==0 || event.target.closest("button") || mode!=="playing") return;
  event.preventDefault();
  drop();
});
window.addEventListener("keydown", event=>{
  if(event.code!=="Space" || event.repeat || mode!=="playing" || event.target.closest("button,a,input")) return;
  event.preventDefault();
  drop();
});

function showResult() {
  mode="result";
  run={ id:crypto.randomUUID(), layers:state.layers, perfects:state.perfects };
  el("end-layers").textContent=run.layers;
  el("end-perfect-count").textContent=run.perfects;
  el("end-rank").textContent="—";
  el("end-personal").textContent="";
  el("save-status").textContent="";
  result.showModal();
  mountChallengeShare(el("end-actions"),"timing-stack",{record:()=>formatStackScore(encodeStackScore(run.layers,run.perfects))});
  if(run.layers>0) void commit(run);
  else {
    el("save-status").textContent="블록을 한 층 이상 쌓으면 랭킹에 기록돼요.";
    void refreshRanking("end-ranking");
    void showPersonal(run);
  }
}
result.addEventListener("cancel", event=>{
  event.preventDefault();
  start();
});

async function commit(entry) {
  const score=encodeStackScore(entry.layers,entry.perfects);
  entry.score=score;
  el("save-status").textContent="기록을 저장하고 있어요.";
  try {
    const { saveScore } = await import("../js/ranking.js?v=guest-console");
    const saved=await saveScore(game,score,entry.id);
    if(run!==entry || mode!=="result") return;
    el("save-status").textContent=saved.excluded?"관리자 플레이는 랭킹에 저장되지 않아요."
      : saved.recorded?"랭킹에 기록을 저장했어요.":"이미 저장된 기록이에요.";
    void refreshRanking("end-ranking");
    if(!saved.excluded)void showPersonal(entry);
  } catch (error) {
    console.warn("타이밍 스택 랭킹 저장 실패",error);
    if(run!==entry || mode!=="result") return;
    const retry=document.createElement("button");
    retry.className="stack-button";
    retry.type="button";
    retry.textContent="저장 다시 시도";
    retry.onclick=()=>void commit(entry);
    el("save-status").replaceChildren("기록을 저장하지 못했어요. ",retry);
    void refreshRanking("end-ranking");
  }
}
async function showPersonal(entry) {
  try {
    const { getMyBest, getMyRank } = await import("../js/ranking.js?v=guest-console");
    const [best,rank] = await Promise.all([getMyBest(game),getMyRank(game)]);
    if(run===entry && result.open && rank!==null)
      el("end-personal").textContent="내 최고 기록 "+formatStackScore(best)+" · 내 순위 "+rank+"위";
  } catch {}
}
window.addEventListener("arcade-run-rank",event=>{
  if(mode==="result" && event.detail.gameId===game && event.detail.score===run?.score) {
    el("end-rank").textContent=event.detail.rank+"위";
  }
});





void refreshRanking("intro-ranking");
void import("../js/game-like-button.js?v=glass-intro").then(({ mountLikeButton }) => {
  mountLikeButton(game, el("intro-like"), { intro: true });
  mountLikeButton(game, el("result-like"), { intro: true });
}).catch(() => {
  for (const id of ["intro-like", "result-like"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stack-button";
    button.textContent = "♡ —";
    button.setAttribute("aria-label", "좋아요");
    button.title = "좋아요에 연결하지 못했어요.";
    button.disabled = true;
    el(id).append(button);
  }
});
