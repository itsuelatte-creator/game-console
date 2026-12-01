import { getPlayer, initAuth } from "./auth.js";
import { getLikeState, setLike } from "./game-likes.js";

let playerPromise;

export function mountLikeButton(gameId, container = document.body, onChange) {
  const host = document.createElement("div");
  if (container === document.body) {
    host.style.cssText = "position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:80";
  }
  const root = host.attachShadow({ mode: "open" });
  for (const eventName of ["pointerdown", "pointerup", "click", "keydown", "keyup"]) {
    host.addEventListener(eventName, event => event.stopPropagation());
  }
  root.innerHTML = `
    <style>
      button{min-height:44px;padding:7px 12px;border:1px solid #ff92c4;border-radius:22px;background:#231329;color:#fff5fa;font:700 14px system-ui;cursor:pointer}
      button[aria-pressed="true"]{background:#9b1756;color:#fff;box-shadow:0 0 14px #f871b377}
      button:disabled{cursor:wait}
      button:focus-visible{outline:2px solid white;outline-offset:2px}
      p{margin:3px 0;padding:5px 8px;background:#231329;color:white;border-radius:8px;font:13px system-ui}
      p:empty{display:none}
    </style>
    <button type="button" aria-pressed="false" disabled>♡ 좋아요 · …</button>
    <p role="status"></p>`;
  container.append(host);
  const button = root.querySelector("button"), status = root.querySelector("p");
  let uid, state;
  function render(next) {
    state = next;
    button.setAttribute("aria-pressed", String(next.liked));
    button.textContent = (next.liked ? "♥" : "♡") + " 좋아요 · " + next.count.toLocaleString("ko-KR");
  }
  async function load() {
    playerPromise ??= initAuth().then(() => getPlayer()).catch(error => {
      playerPromise = undefined;
      throw error;
    });
    const player = await playerPromise;
    if (!player?.uid) {
      playerPromise = undefined;
      status.textContent = "오락실 메인에서 게임 ID를 등록해 주세요.";
      return;
    }
    uid = player.uid;
    render(await getLikeState(gameId, uid));
  }
  async function act(toggle) {
    button.disabled = true;
    status.textContent = "";
    try {
      if (!state) await load();
      else if (toggle) {
        render(await setLike(gameId, uid, !state.liked));
        onChange?.();
        if (state.liked && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          button.animate([{ transform: "scale(1)" }, { transform: "scale(1.13)" }, { transform: "scale(1)" }], 240);
        }
      }
    } catch {
      status.textContent = "좋아요를 연결하지 못했어요. 다시 눌러 주세요.";
    } finally {
      button.disabled = false;
      if (!state) button.textContent = "♡ 좋아요 확인";
    }
  }
  button.addEventListener("click", () => void act(true));
  void act(false);
}
