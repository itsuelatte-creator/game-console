import { db } from "./firebase-config.js";
import { adminDb } from "./admin-auth.js";
import { doc, onSnapshot, setDoc, Timestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const kstInputValue = timestamp => timestamp
  ? new Date(timestamp.toMillis() + 9 * 3600000).toISOString().slice(0, 16)
  : "";

export function readKstTime(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return NaN;
  const time = Date.parse(value + "+09:00");
  if (!Number.isFinite(time)) return NaN;
  return kstInputValue({toMillis:()=>time}) === value ? time : NaN;
}

function popupState(popup, now) {
  if (!popup?.enabled) return null;
  const start = popup.startsAt.toMillis();
  const end = popup.endsAt.toMillis();
  if (now >= end) return null;
  return {active:now >= start, next:now < start ? start : end};
}

export function setupHomePopup({games, isPlayable, canManage}) {
  const form = document.querySelector("#admin-home-popup-form");
  const fields = form.elements;
  const feedback = document.querySelector("#admin-home-popup-status");
  const dialog = document.querySelector("#home-popup");
  const play = document.querySelector("#home-popup-play");
  const dismiss = document.querySelector("#home-popup-dismiss");
  const shown = new Set();
  let popup, displayed, ready = false, timer, focusTarget;
  let origin = null;

  for (const {id,title} of games) fields.gameId.add(new Option(title,id));

  function syncLink() {
    fields.gameId.hidden = !fields.linkGame.checked;
    fields.gameId.required = fields.linkGame.checked;
  }
  fields.linkGame.addEventListener("change", syncLink);

  function loadEditor() {
    fields.enabled.checked = popup?.enabled ?? false;
    fields.popupTitle.value = popup?.title ?? "";
    fields.body.value = popup?.body ?? "";
    fields.start.value = kstInputValue(popup?.startsAt);
    fields.end.value = kstInputValue(popup?.endsAt);
    fields.gameId.value = popup?.gameId ?? "";
    fields.linkGame.checked = Boolean(popup?.gameId);
    syncLink();
    fields.save.disabled = !ready;
    feedback.textContent = ready ? "" : "팝업 설정을 불러오는 중이에요.";
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!ready || !canManage() || fields.save.disabled) return;
    const title = fields.popupTitle.value.trim();
    const body = fields.body.value.trim();
    const startsAt = readKstTime(fields.start.value);
    const endsAt = readKstTime(fields.end.value);
    const gameId = fields.linkGame.checked ? fields.gameId.value : "";
    if (!title || !body || !Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
      feedback.textContent = "제목과 본문을 입력하고, 종료 시각을 시작 시각보다 늦게 설정해 주세요.";
      return;
    }
    if (gameId && !isPlayable(gameId)) {
      feedback.textContent = "홈에서 이용할 수 있는 게임을 연결해 주세요.";
      return;
    }

    const config = {
      id:crypto.randomUUID(), enabled:fields.enabled.checked, title, body, gameId,
      startsAt:Timestamp.fromMillis(startsAt), endsAt:Timestamp.fromMillis(endsAt)
    };
    fields.save.disabled = true;
    try {
      await setDoc(doc(adminDb, "arcadeHomePopup", "current"), config);
      feedback.textContent = config.enabled ? "팝업 노출 설정을 저장했어요." : "팝업 노출을 중지했어요.";
    } catch {
      feedback.textContent = "팝업을 저장하지 못했어요. 관리자 권한과 배포 상태를 확인해 주세요.";
    } finally {
      fields.save.disabled = false;
    }
  });

  function hiddenByVisitor(id) {
    if (shown.has(id)) return true;
    try { return localStorage.getItem("arcade-home-popup-dismissed") === id; }
    catch { return false; }
  }

  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    const state = popupState(popup, now);
    if (state) timer = setTimeout(refresh, Math.min(state.next - now, 2147483647));
    if (dialog.open && (!state?.active || displayed.id !== popup.id)) dialog.close();
    if (dialog.open && state?.active && displayed.id === popup.id) {
      focusTarget = games.find(({id})=>id===popup.gameId && isPlayable(id))?.link;
      play.hidden = !focusTarget;
      return;
    }
    if (!state?.active || hiddenByVisitor(popup.id) || document.querySelector("dialog[open], #startup-splash:not([hidden])")) return;

    const game = games.find(({id})=>id===popup.gameId && isPlayable(id));
    displayed = popup;
    origin = document.activeElement;
    focusTarget = game?.link;
    document.querySelector("#home-popup-title").textContent = displayed.title;
    document.querySelector("#home-popup-body").textContent = displayed.body;
    dismiss.checked = false;
    play.hidden = !game;
    dialog.showModal();
    shown.add(displayed.id);
  }

  function closePopup() {
    if (dismiss.checked) {
      try { localStorage.setItem("arcade-home-popup-dismissed", displayed.id); } catch {}
    }
    dialog.close();
  }
  dialog.addEventListener("cancel", event=>{event.preventDefault();closePopup();});
  dialog.addEventListener("close", ()=>{if(!document.querySelector("dialog[open]"))origin?.focus();});
  document.querySelector("#home-popup-close").addEventListener("click",closePopup);
  play.addEventListener("click",()=>{
    closePopup();
    if (isPlayable(displayed.gameId)) focusTarget?.click();
  });
  document.addEventListener("close", refresh, true);
  document.addEventListener("arcade:splash-closed", refresh);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});

  onSnapshot(doc(db, "arcadeHomePopup", "current"), {includeMetadataChanges:true}, snapshot=>{
    if (snapshot.metadata.fromCache) return;
    const initial = !ready;
    ready = true;
    popup = snapshot.data();
    if (initial || !document.querySelector("#admin-dialog").open) loadEditor();
    refresh();
  }, ()=>{
    fields.save.disabled = true;
    feedback.textContent = "팝업 설정을 불러오지 못했어요.";
  });

  return {loadEditor, refresh};
}
