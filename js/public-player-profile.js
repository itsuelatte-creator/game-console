import { db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const avatars = {
  fox: "🦊", cat: "🐱", dog: "🐶", rabbit: "🐰", bear: "🐻",
  panda: "🐼", frog: "🐸", penguin: "🐧", tiger: "🐯", owl: "🦉"
};
export const avatarNames = {
  fox: "여우", cat: "고양이", dog: "강아지", rabbit: "토끼", bear: "곰",
  panda: "판다", frog: "개구리", penguin: "펭귄", tiger: "호랑이", owl: "부엉이"
};

const profileRef = uid => doc(db, "publicPlayerProfiles", uid);
export async function readPublicProfile(uid) {
  return (await getDoc(profileRef(uid))).data() ?? {};
}
export function saveAvatar(player, avatar) {
  return setDoc(profileRef(player.uid), { nickname: player.nickname, avatar }, { merge: true });
}

export function showAvatar(container, avatar) {
  container.replaceChildren();
  container.classList.toggle("profile-avatar-custom", Boolean(avatar));
  if (Object.hasOwn(avatars, avatar)) container.textContent = avatars[avatar];
  else if (typeof avatar === "string" && avatar.startsWith("data:image/webp;base64,")) {
    const image = document.createElement("img");
    image.alt = "";
    image.src = avatar;
    container.append(image);
  }
}

export async function avatarFromFile(file) {
  if (!file?.type.startsWith("image/") || file.size > 15 * 1024 * 1024) throw new Error("15MB 이하의 이미지 파일을 선택해 주세요.");
  const source = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 144;
    const size = Math.min(source.width, source.height);
    canvas.getContext("2d").drawImage(source, (source.width-size)/2, (source.height-size)/2, size, size, 0, 0, 144, 144);
    const url = canvas.toDataURL("image/webp", .8);
    if (!url.startsWith("data:image/webp;base64,") || url.length > 95000) throw new Error("이미지를 저장할 수 없어요. 다른 이미지를 선택해 주세요.");
    return url;
  } finally {
    source.close();
  }
}
