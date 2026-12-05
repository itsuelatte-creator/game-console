import { apply, getPlayer } from "../approval.js?v=amount-order";

const find = selector => document.querySelector(selector);
const form = find("#application");
const status = find("#status");
const button = form.querySelector("button");
let player;

try {
  player = await getPlayer();
  if (player) {
    find("#plaque-id").textContent = player.nickname;
    find("#plaque-note").hidden = false;
    button.disabled = false;
  } else status.textContent = "오락실에서 게임 ID를 등록한 뒤 다시 열어 주세요.";
} catch { status.textContent = "게임 ID를 불러오지 못했어요. 새로고침해 주세요."; }

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (button.disabled || !player) return;
  button.disabled = true;
  try {
    find("#code").textContent = await apply(player);
    find("#instructions").hidden = false;
    form.hidden = true;
    status.textContent = "입금이 확인되면 " + player.nickname + "의 명패가 전시됩니다.";
  } catch {
    status.textContent = "후원번호를 발급하지 못했어요. 잠시 후 다시 시도해 주세요.";
    button.disabled = false;
  }
});
find("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(find("#code").textContent);
    status.textContent = "후원번호를 복사했어요.";
  } catch { status.textContent = "화면의 후원번호를 길게 눌러 복사해 주세요."; }
});
