const parts = location.pathname.split("/").filter(Boolean);
const game = parts.at(-1) === "index.html" ? parts.at(-2) : parts.at(-1);
if (location.hash === "#arcade-play") {
  history.replaceState(history.state, "", location.pathname + location.search);
}
if (/^[-a-z0-9]+$/.test(game ?? "")) {
  void import("./game-popularity.js?v=all-game-entries").then(({ recordPlay }) => recordPlay(game))
    .catch(error => console.warn("게임 입장을 집계하지 못했습니다.", error));
}
