import "./game-controls.js";
import { translate } from "./locale.js?v=friend-share";

const parts = location.pathname.split("/").filter(Boolean);
const game = parts.at(-1) === "index.html" ? parts.at(-2) : parts.at(-1);
if (location.hash === "#arcade-play") {
  history.replaceState(history.state, "", location.pathname + location.search);
}

if (/^[-a-z0-9]+$/.test(game ?? "")) {
  let queue = Promise.resolve();
  const record = () => {
    queue = queue.then(async () => {
      const { recordPlay } = await import("./game-popularity.js?v=starting-count");
      await recordPlay(game);
    }).catch(error => console.warn("게임 플레이를 집계하지 못했습니다.", error));
  };

  record();

  const labels = ["재시작", "다시 시작", "이 단계 다시 시작"];
  const restartLabels = new Set(labels.flatMap(label => [label, translate(label)]));
  document.addEventListener("click", event => {
    // Common result buttons forward to the game's native button with .click().
    // Count the player's outer click only, including keyboard activation.
    if (!event.isTrusted) return;
    const control = event.target.closest?.("button,[role=button]");
    if (!control || control.matches(':disabled,[aria-disabled="true"]')) return;
    const targetId = control.dataset.arcadeRestart;
    if (targetId && document.getElementById(targetId)?.disabled) return;
    if (!targetId && !restartLabels.has(control.textContent.trim())) return;
    record();
  }, { capture: true });
}
