import { db } from "./firebase-config.js";
import { doc, getDocFromServer } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export const nicknameIndex = doc(db, "arcadeNicknameIndex", "ready");
export const nicknameKey = nickname => nickname.toLowerCase();
export const nicknameRef = nickname => doc(db, "arcadeNicknames", "id-" + nicknameKey(nickname));

export async function checkNickname(uid, nickname) {
  const [index, claim] = await Promise.all([
    getDocFromServer(nicknameIndex),
    getDocFromServer(nicknameRef(nickname))
  ]);
  if (index.data()?.ready !== true) throw new Error("닉네임 중복 확인을 준비하고 있어요. 잠시 후 다시 시도해 주세요.");
  return !claim.exists() || claim.data().uid === uid;
}
