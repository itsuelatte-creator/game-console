import { adminDb, getAdmin } from "../../js/admin-auth.js";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { listNotices, noticeCollection, noticeDate } from "../data.js";
import { translate } from "../../js/locale.js?v=game-icons";

const status = document.querySelector("#status");
const management = document.querySelector("#management");
const form = document.querySelector("form");
const submit = form.querySelector('button[type="submit"]');
const cancel = document.querySelector("#cancel");
const heading = document.querySelector("#editor-title");
const list = document.querySelector("#notices");
let editing = null;
let busy = false;

function updateEditor(notice = null) {
  editing = notice?.id ?? null;
  form.elements.title.value = notice?.title ?? "";
  form.elements.body.value = notice?.body ?? "";
  heading.textContent = editing ? "공지사항 수정" : "공지사항 등록";
  submit.textContent = editing ? "수정 저장" : "등록";
  cancel.hidden = !editing;
}

function setBusy(value) {
  busy = value;
  submit.disabled = value;
  cancel.disabled = value;
  form.elements.title.readOnly = value;
  form.elements.body.readOnly = value;
  for (const button of list.querySelectorAll("button")) button.disabled = value;
}

async function refresh() {
  const notices = await listNotices(adminDb);
  list.replaceChildren();
  if (!notices.length) {
    const empty = document.createElement("p");
    empty.textContent = "등록된 공지사항이 없어요.";
    list.append(empty);
  }
  for (const notice of notices) {
    const item = document.createElement("article");
    item.className = "notice-card notice-admin-item";
    const title = document.createElement("strong");
    title.dataset.noTranslate = "";
    title.textContent = notice.title;
    const date = document.createElement("time");
    date.textContent = noticeDate(notice.createdAt);
    const actions = document.createElement("div");
    actions.className = "notice-actions";
    for (const label of ["수정", "삭제"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "notice-secondary";
      button.textContent = label;
      button.disabled = busy;
      button.addEventListener("click", () => {
        if (busy) return;
        if (label === "삭제") void removeNotice(notice);
        else {
          updateEditor(notice);
          form.elements.title.focus();
        }
      });
      actions.append(button);
    }
    item.append(title, date, actions);
    list.append(item);
  }
}

async function refreshAfterChange(message) {
  try {
    await refresh();
    status.textContent = message;
  } catch {
    status.textContent = "변경은 저장됐지만 목록을 다시 불러오지 못했어요. 페이지를 새로고침해 주세요.";
  }
}

async function removeNotice(notice) {
  if (!confirm(translate("이 공지사항을 삭제할까요?") + "\n" + notice.title)) return;
  setBusy(true);
  try {
    await deleteDoc(doc(adminDb, noticeCollection, notice.id));
    if (editing === notice.id) updateEditor();
    await refreshAfterChange("공지사항을 삭제했어요.");
  } catch { status.textContent = "공지사항을 삭제하지 못했어요. 다시 시도해 주세요."; }
  finally { setBusy(false); }
}

cancel.addEventListener("click", () => updateEditor());
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy) return;
  const title = form.elements.title.value.trim();
  const body = form.elements.body.value.trim();
  if (!title || !body) {
    status.textContent = "제목과 상세 글을 모두 입력해 주세요.";
    return;
  }
  const id = editing;
  setBusy(true);
  try {
    const changes = { title, body, updatedAt: serverTimestamp() };
    if (id) await updateDoc(doc(adminDb, noticeCollection, id), changes);
    else await addDoc(collection(adminDb, noticeCollection), { ...changes, createdAt: serverTimestamp() });
    updateEditor();
    await refreshAfterChange(id ? "공지사항을 수정했어요." : "공지사항을 등록했어요.");
  } catch { status.textContent = "공지사항을 저장하지 못했어요. 다시 시도해 주세요."; }
  finally { setBusy(false); }
});

try {
  if (await getAdmin()) {
    await refresh();
    management.hidden = false;
    status.textContent = "";
  } else status.textContent = "오락실에서 관리자 로그인을 먼저 해 주세요.";
} catch { status.textContent = "공지사항을 불러오지 못했어요. 관리자 권한과 Firestore 규칙을 확인해 주세요."; }

