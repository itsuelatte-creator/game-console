import { translate } from "./locale.js?v=game-icons";
import { db } from "./firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

let supporters;
function loadSupporters() {
  if (!supporters) supporters = getDocs(collection(db, "supportPlaques")).then(result =>
    new Set(result.docs.map(entry => entry.data().nickname))
  ).catch(() => { supporters = undefined; return new Set(); });
  return supporters;
}

export function markSupporter(element, nickname) {
  element.dataset.gameId = "";
  void loadSupporters().then(ids => {
    if (!ids.has(nickname) || element.textContent !== nickname || element.querySelector(".supporter-medal")) return;
    const badge = document.createElement("span");
    badge.className = "supporter-medal";
    badge.setAttribute("role", "img");
    badge.setAttribute("aria-label", translate("후원자 훈장"));
    badge.title = translate("후원자 훈장");
    badge.textContent = "✦";
    element.append(badge);
  });
}

export function rankCard(element, rank, nickname, score) {
  element.classList.add("arcade-rank-card");
  const place = document.createElement("span");
  place.className = "arcade-rank-place";
  place.textContent = String(rank);
  const medal = document.createElement("span");
  medal.className = "arcade-rank-medal";
  if(Number(rank)===1)medal.classList.add("gold-medal");
  else medal.textContent = [null, "", "🥈", "🥉"][Number(rank)] ?? "";
  medal.setAttribute("aria-hidden", "true");
  place.setAttribute("aria-label", translate("순위") + " " + rank);
  const name = document.createElement("span");
  name.className = "arcade-rank-id";
  name.textContent = nickname;
  markSupporter(name, nickname);
  const result = document.createElement("strong");
  result.className = "arcade-rank-score";
  result.textContent = score;
  element.replaceChildren(place, medal, name, result);
}




