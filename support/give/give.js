import { tiers, tierFor, won } from "../tiers.js?v=support-cards";
import { apply, getPlayer } from "../approval.js?v=support-cards";

const find = selector => document.querySelector(selector);
const form = find("#application");
const status = find("#status");
const button = form.querySelector("button");
const custom = form.elements.custom;
const cards = find("#tier-cards");
const icons = { candy: "🍬", coffee: "☕", snack: "🍩", pizza: "🍕", backer: "💎", legend: "👑" };
let player;
let issuing = false;
for (const tier of [...tiers].reverse()) {
  const label = document.createElement("label");
  label.className = "give-tier";
  label.innerHTML = '<input type="radio" name="tier"><span class="give-card"><span class="give-icon" aria-hidden="true"></span><span class="give-title"></span><strong></strong><small aria-hidden="true">✓ 선택됨</small></span>';
  label.querySelector("input").value = tier.id;
  label.querySelector("input").checked = tier.id === "coffee";
  label.querySelector(".give-icon").textContent = icons[tier.id];
  label.querySelector(".give-title").textContent = tier.title;
  label.querySelector("strong").textContent = won(tier.minimum);
  cards.append(label);
}

function readAmount() {
  const choice = form.elements.tier.value;
  return choice === "custom" ? custom.valueAsNumber : tiers.find(tier => tier.id === choice)?.minimum;
}
function updateSelection() {
  const customSelected = form.elements.tier.value === "custom";
  find("#custom-row").hidden = !customSelected;
  custom.disabled = !customSelected;
  custom.required = customSelected;
  const amount = readAmount();
  const valid = Number.isSafeInteger(amount) && amount <= 1000000000 && Boolean(tierFor(amount));
  find("#selected-amount").textContent = valid ? won(amount) : "—";
  button.disabled = issuing || !player || !valid;
}
form.addEventListener("change", updateSelection);
custom.addEventListener("input", updateSelection);
updateSelection();
try {
  player = await getPlayer();
  if (player) {
    find("#plaque-id").textContent = player.nickname;
    find("#plaque-note").hidden = false;
  } else {
    status.textContent = "오락실에서 게임 ID를 등록한 뒤 다시 열어 주세요.";
  }
  updateSelection();
} catch {
  status.textContent = "게임 ID를 불러오지 못했어요. 새로고침해 주세요.";
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (button.disabled) return;
  issuing = true;
  updateSelection();
  const method = form.elements.method.value;
  const amount = readAmount();
  try {
    const code = await apply(player, tierFor(amount).id, method, amount);
    find("#code").textContent = code;
    find("#amount").textContent = won(amount);
    find("#coffee").hidden = method !== "coffee";
    find("#kakaopay").hidden = method !== "kakaopay";
    find("#memo").textContent = method === "coffee"
      ? "후원 메시지에 위 번호를 적어 주세요. 결제창의 통화를 확인해 주세요."
      : "QR을 스캔하고 금액을 입력한 뒤 송금 메모에 위 번호를 적어 주세요.";
    find("#instructions").hidden = false;
    form.hidden = true;
    status.textContent = "입금 확인 후 " + player.nickname + "의 명패가 전시됩니다.";
  } catch {
    status.textContent = "후원번호를 발급하지 못했어요. 잠시 후 다시 시도해 주세요.";
  } finally {
    issuing = false;
    updateSelection();
  }
});
find("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(find("#code").textContent);
    status.textContent = "후원번호를 복사했어요.";
  } catch {
    status.textContent = "화면의 후원번호를 길게 눌러 복사해 주세요.";
  }
});
