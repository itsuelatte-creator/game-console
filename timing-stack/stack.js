import { BASE_Y, HEIGHT, ROW, WIDTH, newStack, advanceStack, placeBlock, encodeStackScore } from "./stack-model.mjs";
import { saveScore } from "../js/ranking.js?v=timing-stack";
import { makeRankingPanel } from "../js/arcade-ranking-panel.js?v=timing-stack";
import { mountLikeButton } from "../js/game-like-button.js?v=admin-login";

const game = "timing-stack";
const el = id => document.getElementById(id);
const canvas = el("stack-canvas"), ctx = canvas.getContext("2d");
const board = el("board"), result = el("result");
const introRanking = makeRankingPanel(game), endRanking = makeRankingPanel(game);
endRanking.panel.querySelector("ol").tabIndex = 0;
el("intro-ranking").append(introRanking.panel);
el("end-ranking").append(endRanking.panel);
mountLikeButton(game,el("intro-actions"));
mountLikeButton(game,el("end-actions"));
void introRanking.refresh();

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
  el("best-combo").textContent=state.bestCombo;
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
  el("share-status").textContent="";
  updateHud(); resize(); kickFrame(); board.focus({preventScroll:true});
}
el("play").onclick=()=>{
  mode="ready";
  el("intro").hidden=true;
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
    el("feedback").textContent=outcome.recovered ? "너비 회복 · 퍼펙트 ×"+state.combo : "퍼펙트 ×"+state.combo;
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
  run={ id:crypto.randomUUID(), layers:state.layers, combo:state.bestCombo };
  el("end-layers").textContent=run.layers;
  el("end-combo").textContent=run.combo;
  el("end-rank").textContent="—";
  el("retry-save").hidden=true;
  el("save-status").textContent="";
  result.showModal();
  if(run.layers>0) void commit(run);
  else void endRanking.refresh();
}
result.addEventListener("cancel", event=>{
  event.preventDefault();
  start();
});

async function commit(entry) {
  el("retry-save").hidden=true;
  const score=encodeStackScore(entry.layers,entry.combo);
  entry.score=score;
  el("save-status").textContent="기록을 저장하고 있어요.";
  try {
    await saveScore(game,score,entry.id);
    if(run!==entry || mode!=="result") return;
    el("save-status").textContent="";
    void endRanking.refresh();
  } catch {
    if(run!==entry || mode!=="result") return;
    el("save-status").textContent="기록을 저장하지 못했어요. 게임 ID와 연결 상태를 확인해 주세요.";
    el("retry-save").hidden=false;
    void endRanking.refresh();
  }
}
el("retry-save").onclick=()=>{ if(run&&mode==="result")void commit(run); };
window.addEventListener("arcade-run-rank",event=>{
  if(mode==="result" && event.detail.gameId===game && event.detail.score===run?.score) {
    el("end-rank").textContent=event.detail.rank+"위";
  }
});
el("share").onclick=async()=>{
  if(!run) return;
  const url=new URL("./",location.href).href;
  const title="타이밍 스택", text="타이밍 스택 "+run.layers+"층 · 최고 콤보 "+run.combo;
  if(navigator.share) {
    try { await navigator.share({title,text,url});return; }
    catch(error) { if(error.name==="AbortError")return; }
  }
  const message=text+"\n"+url;
  try {
    await navigator.clipboard.writeText(message);
    el("share-status").textContent="기록과 게임 링크를 복사했어요.";
  } catch { window.prompt("공유할 기록",message); }
};

