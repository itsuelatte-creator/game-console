import { db } from "../js/firebase-config.js";
import { listNotices } from "./data.js";

import { getPlayer } from "../js/auth.js";
import { markNoticeRead } from "./read-state.mjs";

const player = getPlayer().catch(() => null);
const list = document.querySelector("#notices");
const status = document.querySelector("#status");
try {
  const notices = await listNotices(db);
  for (const notice of notices) {
    const item = document.createElement("details");
    item.className = "notice-card";
    item.addEventListener("toggle", async () => {
      if (item.open) markNoticeRead((await player)?.nickname ?? "", notice.id);
    });
    const summary = document.createElement("summary");
    const title = document.createElement("strong");
    const content = document.createElement("p");
    title.dataset.noTranslate = "";
    content.dataset.noTranslate = "";
    title.textContent = notice.title;
    content.className = "notice-body";
    content.textContent = notice.body;
    summary.append(title);
    item.append(summary, content);
    list.append(item);
  }
  status.hidden = notices.length > 0;
  if (!notices.length) status.textContent = "등록된 공지사항이 없어요.";
} catch {
  status.textContent = "공지사항을 불러오지 못했어요. 다시 시도해 주세요.";
}

