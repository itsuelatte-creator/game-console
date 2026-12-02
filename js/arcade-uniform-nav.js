import { mountLikeButton } from "./game-like-button.js?v=gameplay-refresh";

export function installGameNavigation(gameId, options = {}) {
  const clock = window.arcadeClock;
  const byId = id => id && document.getElementById(id);
  const make = (tag, text, action) => {
    const element = document.createElement(tag);
    element.className = "arcade-standard";
    element.textContent = text;
    if (tag === "button") {
      element.type = "button";
      element.addEventListener("click", action);
    } else element.href = "../";
    return element;
  };
  const silenceEvents = element => {
    for (const type of ["pointerdown", "pointerup", "mousedown", "touchstart", "click", "keydown", "keyup"]) {
      element.addEventListener(type, event => event.stopPropagation());
    }
  };

  const start = document.createElement("div");
  start.className = "arcade-session-like arcade-start-extra";
  silenceEvents(start);
  mountLikeButton(gameId,start);
  const startRanks = document.createElement("div");
  startRanks.className = "arcade-start-ranks";
  let rankPreview;
  function placeStart() {
    const anchor = document.querySelector(options.likeAnchor || "#rankBtn");
    if (anchor && start.parentElement !== anchor.parentElement) anchor.after(start);
    else if (!anchor && !start.isConnected) document.body.append(start);
    if(!anchor||gameId==="galaga")return;
    const group=anchor.closest(".cta-row,.actions,.stats,.hud,.btn-row") ?? anchor.parentElement;
    if(group.nextElementSibling!==startRanks)group.after(startRanks);
    const phase=document.body.dataset.arcadePhase;
    if((!phase||phase==="start")&&!rankPreview){
      rankPreview=import("./arcade-ranking-panel.js?v=gameplay-refresh").then(({makeRankingPanel})=>{
        const view=makeRankingPanel(gameId);
        startRanks.append(view.panel);
        return view.refresh();
      }).catch(()=>{rankPreview=undefined;startRanks.textContent="랭킹을 불러오지 못했어요.";});
    }
  }
  placeStart();
  if (options.how) byId(options.how)?.classList.add("arcade-original-control");

  let soundOn = true, audio;
  try { soundOn = localStorage.getItem("arcade-sound") !== "off"; } catch {}
  function tone() {
    if (!soundOn || options.sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio ??= new Context();
      void audio.resume().catch(() => {});
      const osc = audio.createOscillator(), gain = audio.createGain(), time = audio.currentTime;
      osc.frequency.value = 520;
      gain.gain.setValueAtTime(.025,time);
      gain.gain.exponentialRampToValueAtTime(.001,time+.09);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(time); osc.stop(time+.1);
    } catch {}
  }
  if (!options.sound) document.addEventListener("click", event => {
    if (document.body.dataset.arcadePhase === "playing" && event.target.closest("button,canvas") &&
        !event.target.closest("dialog,.arcade-uniform-running,.arcade-result-actions")) tone();
  });

  const running = document.createElement("nav");
  running.className = "arcade-uniform-running";
  if(gameId==="galaga")running.classList.add("arcade-hide-in-fullscreen");
  running.setAttribute("aria-label","게임 실행 메뉴");
  function restart() {
    clock.resume();
    if (options.restartEvent) document.dispatchEvent(new Event("arcade-restart"));
    else byId(options.restart)?.click();
    sync();
  }
  const resume = make("button","시작",() => { clock.resume(); sync(); });
  const pause = make("button","정지",() => { clock.pause(); sync(); });
  const fullscreen = make("button","전체화면",async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw Error();
    } catch { notice.textContent = "이 브라우저에서는 전체화면을 열 수 없어요."; }
  });
  const sound = make("button","사운드 ON",() => {
    const native = byId(options.sound);
    if (native) native.click();
    else {
      soundOn = !soundOn;
      try { localStorage.setItem("arcade-sound",soundOn?"on":"off"); } catch {}
      tone();
    }
    sync();
  });
  const rank = make("button","랭킹",() => {
    if (options.onRank) options.onRank();
    else byId(options.rankTarget)?.click();
  });
  const notice = document.createElement("span");
  notice.className = "arcade-control-notice";
  notice.setAttribute("role","status");
  const home=make("a","오락실");
  running.append(resume,pause,fullscreen,sound,rank,notice);
  if(["brick-breaker","colorbottles","blank-path","sudoku","card-memory","color-path"].includes(gameId)){
    home.classList.add("arcade-playing-home");
    document.body.append(home);
  }else if(gameId!=="whackamole")running.insertBefore(home,notice);
  silenceEvents(running);
  document.body.prepend(running);
  document.addEventListener("fullscreenchange",() => {
    notice.textContent = "";
    fullscreen.textContent = document.fullscreenElement ? "전체화면 종료" : "전체화면";
  });

  function addResultActions(panel, config) {
    const anchor = config.anchor ? panel.querySelector(config.anchor) : panel.querySelector('form[method="dialog"]');
    if (!anchor || panel.querySelector(".arcade-result-actions")) return;
    const row = document.createElement("div");
    row.className = "arcade-result-actions";
    const originalClose = byId(config.close);
    const originalRestart = anchor.querySelector("[data-arcade-restart]");
    const close = () => {
      if (panel.tagName === "DIALOG") panel.close();
      else if (originalClose) originalClose.click();
      else document.dispatchEvent(new Event(config.closeEvent || "arcade-result-close"));
    };
    const restartButton = make("button","재시작",() => {
      if (originalRestart) {
        clock.resume();
        originalRestart.click();
      } else if (config.restartByClose) {
        close();
        restart();
      } else restart();
    });
    row.append(restartButton);
    const endOverlay=panel.id==="gameOverOverlay"||panel.id==="overlayEnd";
    if(!(endOverlay&&["zodiac-run","whackamole"].includes(gameId)))row.append(make("a","오락실"));
    mountLikeButton(gameId,row);
    const closeButton=make("button","닫기",close);
    if(gameId==="brick-breaker")closeButton.classList.add("arcade-brick-close");
    if(!(gameId==="zodiac-run"&&endOverlay))row.append(closeButton);
    silenceEvents(row);
    anchor.after(row);
    anchor.classList.add("arcade-original-control");
    if (originalClose) originalClose.classList.add("arcade-original-control");
  }
  const nativeSound = byId(options.sound);
  function sync() {
    if (document.body.dataset.arcadePhase !== "playing") clock.resume();
    resume.disabled = !clock.paused;
    pause.disabled = clock.paused;
    sound.textContent = "사운드 " + (nativeSound
      ? ((nativeSound.getAttribute("aria-pressed") ?? String(!nativeSound.textContent.trim().endsWith("OFF"))) === "true" ? "ON" : "OFF")
      : (soundOn?"ON":"OFF"));
    placeStart();
    for (const config of options.results) {
      const panel = document.querySelector(config.panel);
      if (panel) addResultActions(panel,config);
    }
  }
  const observer = new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:["data-arcade-phase"]});
  if (options.dynamicPanel) observer.observe(document.querySelector(options.dynamicPanel),{childList:true});
  sync();
  for (const type of ["pointerdown","pointerup","touchstart","click","keydown"]) {
    document.addEventListener(type,event => {
      if (!event.isTrusted || !clock.paused || event.target.closest?.("button.arcade-standard,.arcade-uniform-running,dialog,.arcade-result-actions,#overlayRank,#panelContent")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },{capture:true,passive:false});
  }
}
