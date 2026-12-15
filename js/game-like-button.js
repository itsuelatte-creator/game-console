import { getPlayer } from "./auth.js";
import { getLikeState, setLike, readAdminSettings } from "./game-likes.js?v=profile";

let playerPromise;
const gameStates = new Map();
const observers = new Map();

export function mountLikeButton(gameId, container, { onChange, player, initialCount, compact = false, intro = false, homeCard = false } = {}) {
  const host = document.createElement("div");
  host.className = "arcade-like";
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
      .count{color:#fff0f7;padding-inline:6px;font:700 14px system-ui;font-variant-numeric:tabular-nums}
      p{margin:3px 0;padding:5px 8px;background:#231329;color:white;border-radius:8px;font:13px system-ui}
      p:empty{display:none}
      button{display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}
      .heart{color:#ffabd5;font-size:19px;line-height:1}
      button[aria-pressed="true"] .heart{color:#ffe0f0}
      .compact button{min-height:var(--compact-like-height,35px);min-width:var(--compact-like-min-width,44px);padding:0 var(--compact-like-padding,6px);border:0;background:transparent;box-shadow:none;color:#fff}
      .compact button[aria-pressed="true"]{color:#fff;background:transparent;box-shadow:none}
      .compact .count{padding:0 2px;font-size:var(--compact-like-size,15px);color:var(--compact-like-count,#f4eafa)}.compact .heart{color:#ff537d;text-shadow:0 0 6px #ff456c;font-size:var(--compact-like-heart-size,22px)}.compact button[aria-pressed="true"] .heart{color:#ffb5ce;text-shadow:0 0 12px #ff6da6}
${intro ? `
      button{min-height:var(--intro-button-height,46px);border-radius:999px;padding:0 clamp(8px,2vw,16px);background:linear-gradient(145deg,#382041,#21102e);border:1px solid #fa74dd;box-shadow:inset 0 0 0 2px #ff98e82b,0 0 12px #fa58ca5e;color:#ffd1f5}
      .heart{color:#ff83e3;font-size:1.45rem;text-shadow:0 0 7px #ff60d6}
      .count{font-size:clamp(.86rem,2.8vw,1.08rem);padding:0 1px;color:inherit}
      p{max-width:13rem}
` : ""}
      .home-card button,.home-card button[aria-pressed="true"]{
        width:100%;min-width:0;min-height:var(--home-badge-height,25px);padding:0 3px;
        border:1px solid var(--home-like-border,#ac88c4);border-radius:999px;
        background:var(--home-like-fill,linear-gradient(155deg,#454260,#262439));
        box-shadow:inset 0 1px 3px #fff4;gap:4px;
      }
      .home-card .count{padding:0;color:var(--home-badge-text,#fff7fe);font:inherit}
      .home-card button{font:800 var(--home-badge-font,12px) system-ui}
      .home-card .heart{color:var(--home-outline,#e9d5e9);font-size:1.38em;text-shadow:0 1px 2px #09071d}
      .home-card button[aria-pressed="true"] .heart{color:#ff4b69;text-shadow:0 -1px #ffb3c0,0 0 8px #ff466c9c}
      .home-card p{position:absolute;top:100%;right:0;width:min(150px,100%);z-index:1}
    </style>
    <div class="${homeCard ? "compact home-card" : compact ? "compact" : ""}"><button type="button" aria-label="좋아요" aria-pressed="false" disabled><span class="heart" aria-hidden="true">♡</span><span class="count">—</span></button>

    <p role="status"></p></div>`;
  container.append(host);
  const button = root.querySelector("button"), status = root.querySelector("p");
  const icon = button.querySelector(".heart"), count = root.querySelector(".count");
  let profile, state, key;
  function updateCount(value) {
    count.textContent = value == null ? "—" : value > 99 ? "99+" : String(value);
    button.setAttribute("aria-label", value == null ? "좋아요" : "좋아요 "+value+"개");
  }
  updateCount(initialCount);
  function render(next) {
    state = next;
    button.setAttribute("aria-pressed", String(next.liked));
    icon.textContent = next.liked ? "♥" : "♡";
    updateCount(next.count);
  }
  function publish(next) {
    gameStates.set(key, next);
    for (const listener of observers.get(key) ?? []) listener(next);
  }
  let listeners;
  const receive = next => {
    if (host.isConnected) render(next);
    else listeners.delete(receive);
  };
  async function load() {
    if(!player)playerPromise ??= getPlayer().finally(() => { playerPromise = undefined; });
    profile=player ?? await playerPromise;
    if (!profile?.uid) {
      status.textContent = "오락실 메인에서 닉네임을 등록해 주세요.";
      return;
    }
    if(profile.nickname.includes("/")){
      status.textContent="좋아요를 사용하려면 닉네임에서 / 문자를 빼 주세요.";
      return;
    }
    key=JSON.stringify([gameId,profile.uid,profile.nickname]);
    if (!observers.has(key)) observers.set(key,new Set());
    listeners=observers.get(key);
    listeners.add(receive);
    const cached=gameStates.get(key);
    if(cached)render(cached);
    else publish(await getLikeState(gameId,profile));
  }
  async function act(toggle) {
    button.disabled = true;
    status.textContent = "";
    try {
      if (!state) await load();
      if (state && toggle) {
        const repeat = (await readAdminSettings())?.repeatLikes === true;
        publish(await setLike(gameId, profile, !state.liked, repeat));
        onChange?.(state.count);
        if ((repeat || state.liked) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          button.animate([{ transform: "scale(1)" }, { transform: "scale(1.13)" }, { transform: "scale(1)" }], 240);
        }
      }
    } catch (error) {
      console.warn("좋아요 요청 실패", gameId, error);
      status.textContent = error?.code === "permission-denied"
        ? "Firestore 좋아요 규칙을 게시해 주세요."
        : "좋아요를 불러오지 못했어요. 다시 눌러 주세요.";
    } finally {
      button.disabled = false;
    }
  }
  button.addEventListener("click", () => void act(true));
  const ready = act(false);
  return { updateCount, toggle: () => ready.then(() => act(true)), dispose(){listeners?.delete(receive);host.remove();} };
}

