document.addEventListener("click", event => {
  const button = event.target.closest("[data-arcade-restart]");
  if (!button) return;
  const action = button.dataset.arcadeRestart;
  const target = document.getElementById(action);
  if (target?.disabled) return;
  button.closest("dialog")?.close();
  if (target) target.click();
  else document.dispatchEvent(new Event("arcade-restart"));
});

const playSurface = "body[data-arcade-phase=playing], canvas, #board:not(dialog), #grid, .keypad, #play:not([hidden]), #controls, #galaga-rail";
for (const type of ["contextmenu", "selectstart"]) {
  document.addEventListener(type, event => {
    const target = event.target;
    if (!(target instanceof Element) ||
        target.closest("dialog, input:not([type=range]), textarea, select, [contenteditable]")) return;
    if (target.closest(playSurface)) event.preventDefault();
  }, { capture: true });
}


const selectionRules=document.createElement("style");
selectionRules.textContent=`
  :is(body[data-arcade-phase="playing"], #play:not([hidden]), #controls, canvas, #board, #grid, #galaga-rail)
  :not(input,textarea,select,[contenteditable],[contenteditable] *,dialog,dialog *) {
    -webkit-touch-callout:none;
    -webkit-user-select:none;
    user-select:none;
  }
  :is(#play:not([hidden]),#controls) :is(input,textarea,select,[contenteditable]) {
    -webkit-user-select:auto;
    user-select:auto;
  }
`;
document.head.append(selectionRules);

window.addEventListener("arcade-run-rank",event=>{
  const {gameId,runId,rank}=event.detail;
  const medal=["금메달!","은메달!","동메달!"][rank-1];
  if(!medal)return;
  const openDialog=document.querySelector("dialog[open][data-rank-game]");
  const activeGame=document.body.dataset.game;
  const result=openDialog
    ?? (document.body.dataset.arcadePhase==="result" && gameId===(activeGame==="snake"?"snake-points":activeGame)
      ? document.querySelector("dialog[open].arcade-unified-result,.arcade-unified-result:not([hidden])")
      : null);
  if(!result||(openDialog&&(result.dataset.rankGame!==gameId||result.dataset.rankRun!==runId)))return;
  const key=runId??String(event.detail.score);
  if(result.dataset.medalRun===key)return;
  result.dataset.medalRun=key;
  result.querySelector(".arcade-medal-burst")?.remove();
  const overlay=document.createElement("div");
  overlay.className="arcade-medal-burst";
  Object.assign(overlay.style,{position:"fixed",inset:"0",zIndex:"1000",display:"grid",placeItems:"center",pointerEvents:"none",overflow:"hidden"});
  const label=document.createElement("strong");
  label.setAttribute("role","status");
  label.textContent=medal;
  Object.assign(label.style,{zIndex:"1",fontSize:"clamp(2rem,9vw,4.5rem)",color:["#ffe38f","#e7f2ff","#ffc6a0"][rank-1],background:"#21172de8",border:"2px solid currentColor",borderRadius:".45em",padding:".25em .6em",textShadow:"0 0 14px currentColor"});
  overlay.append(label);
  result.append(overlay);
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
    label.animate?.([{opacity:0,scale:.65},{opacity:1,scale:1.12,offset:.2},{opacity:1,scale:1,offset:.8},{opacity:0}],1400);
    for(let i=0;i<24;i++){
      const spark=document.createElement("span");
      spark.setAttribute("aria-hidden","true");
      const angle=i*Math.PI/12, distance=66+i%4*23;
      Object.assign(spark.style,{position:"absolute",top:"50%",left:"50%",width:"8px",height:"8px",borderRadius:"50%",background:["#ffdc7a","#ff8ab9","#86eaff","#fff"][i%4]});
      overlay.append(spark);
      spark.animate?.([{transform:"translate(-50%,-50%)",opacity:1},{transform:"translate("+Math.cos(angle)*distance+"px,"+Math.sin(angle)*distance+"px) scale(.25)",opacity:0}],900+i%4*90);
    }
  }
  setTimeout(()=>overlay.remove(),1450);
});
