const tenDays = 10 * 24 * 60 * 60 * 1000;
const key = id => "sweet-arcade:read-notices:" + encodeURIComponent(id);
function readIds(id) {
  try {
    const values = JSON.parse(localStorage.getItem(key(id)) ?? "[]");
    return new Set(Array.isArray(values) ? values.filter(value => typeof value === "string") : []);
  } catch { return new Set(); }
}
export function hasUnreadNotice(notices, id, now = Date.now()) {
  const read = readIds(id);
  return notices.some(notice => {
    const created = notice.createdAt?.toMillis?.();
    return created <= now && created >= now - tenDays && !read.has(notice.id);
  });
}
export function markNoticeRead(id, noticeId) {
  if (typeof id !== "string" || !noticeId) return;
  const read = readIds(id);
  read.add(noticeId);
  try { localStorage.setItem(key(id), JSON.stringify([...read])); } catch {}
}
