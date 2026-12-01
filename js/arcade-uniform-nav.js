import { mountLikeButton } from "./game-like-button.js?v=uniform";

const help = {
  galaga: ["방향키 또는 A/D로 이동하고 스페이스바로 발사하세요.", "휴대폰에서는 화면을 드래그해 이동하면 자동으로 발사돼요."],
  whackamole: ["구멍에서 나온 두더지를 눌러 점수를 모으세요.", "폭탄은 피하고 연속으로 맞혀 콤보를 높이세요."],
  snake: ["방향키 또는 화면 조이스틱으로 스네이크를 움직이세요.", "먹이와 아이템을 모으고 상대의 몸과 위험물을 피하세요."],
  pinball: ["발사 버튼을 눌러 공을 보내고 좌우 플리퍼로 받아치세요.", "범퍼와 타깃을 맞히면 점수를 얻어요."],
  colorbottles: ["병을 선택한 다음, 빈 병이나 맨 위 색이 같은 병을 눌러 부으세요.", "모든 병을 한 가지 색으로 모으면 다음 단계로 갈 수 있어요."],
  minesweeper: ["숫자는 주변 지뢰의 개수입니다. 안전한 칸을 모두 여세요.", "PC에서는 우클릭, 휴대폰에서는 깃발 모드로 지뢰 위치를 표시하세요."],
  "zodiac-run": ["동물을 고르고 시작하세요. 스페이스바·클릭·터치로 점프해 장애물을 피하세요.", "오래 버틸수록 단계가 올라가고 장애물이 빨라져요."],
  "brick-breaker": ["마우스, 방향키 또는 터치로 패들을 움직여 공을 받아치세요.", "벽돌을 모두 깨면 다음 단계로 넘어가며, 떨어지는 아이템은 패들로 받으세요."],
  "card-memory": ["카드 위치를 외운 다음, 카드가 뒤집히면 공개된 문제에 맞춰 고르세요.", "문제에 지정된 카드만 선택하고, 순서가 있는 경우 그대로 맞히세요."],
  "number-baseball": ["서로 다른 숫자 3개를 입력하세요. 첫 숫자는 0을 쓸 수 없어요.", "숫자와 위치가 맞으면 스트라이크, 숫자만 맞으면 볼이에요. 10번 안에 맞히세요."],
  "thread-puzzle": ["실 끝을 끌거나, 실 끝과 빈 구멍을 차례로 누르세요.", "교차가 0이 되면 클리어예요. 되돌리기도 이동 1회로 기록돼요."],
  "color-path": ["색 블록이나 길을 눌러 고른 다음 상하좌우로 빈칸을 이어 가세요.", "다른 색 길은 지나갈 수 없어요. 내 길의 앞쪽 칸을 누르면 그 지점까지 되돌아가요."],
  sudoku: ["빈칸을 선택해 1부터 9까지 입력하세요.", "가로줄·세로줄·3×3 구역마다 숫자가 한 번씩 나와야 해요. 메모 모드에서 후보를 적을 수 있어요."],
  "one-stroke": ["시작점을 고른 뒤 연결된 선을 따라 점을 이으세요.", "같은 선을 두 번 쓰지 않고 모든 선을 지나면 완료예요."],
  "blank-path": ["빛나는 시작 칸에서 상하좌우로 길을 이으세요.", "막힌 칸을 피하고 같은 칸에 두 번 들어가지 않으면서 모든 빈칸을 방문하세요."],
  lotto: ["번호 생성 버튼을 누르면 1부터 45까지 서로 다른 숫자 6개가 나와요.", "복사 버튼으로 번호를 복사할 수 있어요."]
};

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

  const method = document.createElement("dialog");
  method.className = "arcade-method";
  method.setAttribute("aria-label","게임방법");
  const heading = document.createElement("h2");
  heading.textContent = "게임방법";
  method.append(heading);
  for (const line of help[gameId]) {
    const text = document.createElement("p");
    text.textContent = line;
    method.append(text);
  }
  method.append(make("button","닫기",() => method.close()));
  document.body.append(method);

  const start = document.createElement("div");
  start.className = "arcade-session-like arcade-start-extra";
  start.append(make("button","게임방법",() => options.how ? byId(options.how)?.click() : method.showModal()));
  silenceEvents(start);
  mountLikeButton(gameId,start);
  function placeStart() {
    const anchor = document.querySelector(options.likeAnchor || "#rankBtn");
    if (anchor && start.parentElement !== anchor.parentElement) anchor.after(start);
    else if (!anchor && !start.isConnected) document.body.append(start);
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
  const rank = make("button","랭킹 보기",() => {
    if (options.onRank) options.onRank();
    else byId(options.rankTarget)?.click();
  });
  const notice = document.createElement("span");
  notice.className = "arcade-control-notice";
  notice.setAttribute("role","status");
  running.append(resume,pause,make("button","재시작",restart),fullscreen,sound,rank,make("a","오락실 메인"),notice);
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
    const restartButton = make("button","다시 시작",() => {
      if (originalRestart) {
        clock.resume();
        originalRestart.click();
      } else if (config.restartByClose) {
        close();
        restart();
      } else restart();
    });
    row.append(restartButton,make("a","오락실 메인"));
    mountLikeButton(gameId,row);
    row.append(make("button","닫기",close));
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
