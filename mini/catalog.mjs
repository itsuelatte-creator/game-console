import { rankSeconds, stageTimeText } from "../js/ranking-time.mjs";
export const catalog = {
  "light-reflection": { name:"빛의 반사", icon:"🔆", group:"puzzle", description:"반사판을 돌리거나 끌어 레이저를 모든 목표에 연결하세요." },
  "sweet-target": { name:"과녁 맞추기", icon:"🎯", group:"arcade", description:"움직이는 과녁의 중심을 맞히세요. 불스아이 3회 연속이면 피버가 시작됩니다." },
  "number-merge": { name:"2048", icon:"🟨", group:"puzzle", description:"스와이프나 방향키로 같은 숫자를 합치세요. 2048 이후에도 계속 도전할 수 있어요." },
  "tile-pairs": { name:"같은 그림 찾기", icon:"🧩", group:"puzzle", description:"위가 덮이지 않고 한쪽 옆이 열린 타일 중 같은 그림 두 장을 고르세요." },
  "lights-maze": { name:"미니 미로", icon:"🌀", group:"puzzle", description:"제한 시간 안에 길을 찾아 탈출하세요." },
  "reaction-test": { name:"반응속도", icon:"⚡", group:"arcade", description:"민트색 신호가 켜지는 순간 누르세요. 유효한 5회의 평균을 기록합니다." },
  "rps-streak": { name:"가위바위보", icon:"✊", group:"arcade", description:"시간 안에 패를 골라 딜러를 이기세요. 연승할수록 보호막과 힌트를 얻습니다." },
  "daily-tarot": { name:"오늘의 타로", icon:"🌙", group:"draw", description:"오늘 마음이 가는 카드 한 장을 골라 행운의 색과 아이템을 확인하세요." }
};
export const inverseReaction = 20001;
export const scoreMultipliers = { "sweet-target": 1024, "number-merge": 64, "tile-pairs": 1000000, "lights-maze": 1000, "mini-maze":1000 };
export function packedScore(game, main, detail = 0) {
  const base = scoreMultipliers[game];
  return base ? main * base + Math.max(0,Math.min(base-1, detail)) : main;
}
export function miniScoreText(game, score) {
  const base = scoreMultipliers[game];
  const main = base ? Math.floor(score / base) : score, detail = base ? score % base : 0;
  switch(game) {
    case "reaction-test": return (inverseReaction-score)+" ms";
    case "sweet-target": return main+"점 · 콤보 "+detail;
    case "number-merge": return main+"점 · "+2**detail+" 타일";
    case "tile-pairs": return main+"점 · "+(detail ? rankSeconds(1000000-detail) : "미완주");
    case "lights-maze":
    case "mini-maze-season-2":
    case "mini-maze": return stageTimeText(score,1000);
    case "rps-streak": return main+"연승";
    default: return main+"점";
  }
}


