import { paymentLinks } from "./support-config.js";

const details = document.querySelector("#give");
const code = document.querySelector("#support-code");
const copy = document.querySelector("#support-copy");
const status = document.querySelector("#support-status");
const retry = document.querySelector("#support-retry");
document.querySelector("#hall-coffee").href = paymentLinks.coffee;

let issuing = false;
async function issueCode() {
  if (issuing || code.textContent) return;
  issuing = true;
  retry.hidden = true;
  status.textContent = "후원번호를 발급하고 있어요.";
  try {
    const { apply, getPlayer } = await import("./approval.js?v=amount-order");
    const player = await getPlayer();
    if (!player) {
      status.textContent = "명패 등록을 위한 후원번호는 홈에서 게임 ID를 등록한 뒤 받을 수 있어요.";
      return;
    }
    code.textContent = await apply(player);
    copy.disabled = false;
    status.textContent = "";
  } catch {
    status.textContent = "후원번호를 발급하지 못했어요.";
    retry.hidden = false;
  } finally {
    issuing = false;
  }
}

details.addEventListener("toggle", () => { if (details.open) void issueCode(); });
retry.addEventListener("click", issueCode);
if (location.hash === "#give") details.open = true;
if (details.open) void issueCode();
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(code.textContent);
    status.textContent = "후원번호를 복사했어요.";
  } catch {
    status.textContent = "화면의 후원번호를 길게 눌러 복사해 주세요.";
  }
});
