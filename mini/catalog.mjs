import { pourPercent } from "./pouring-games.mjs";
import { giftScoreBase } from "./tower-gift.mjs";
import { quickGames } from "./quick-game-catalog.mjs";
import { rankSeconds, stageTimeText } from "../js/ranking-time.mjs";
import { santaSprintRankingId } from "./santa-sprint.mjs";
import { penaltyStride } from "./penalty-kick.js";
import { freezeTimeRankingId, poseTimeBase, poseMatchBase, towerScoreBase, winterTime } from "./christmas-edition.mjs";
export const christmasGameIds = ["santa-gift-delivery","santa-tower","santa-snowball-storm","freeze-santa","santa-gift-train"];
export const catalog = {
  ...quickGames,
  "santa-gift-train": {"name":"루돌프 선물 열차","icon":"🚂","group":"arcade","description":"선물 상자를 눌러 색을 바꾸고, 같은 색의 옷을 입은 아이에게 선물을 드래그해 던지세요. 배송할수록 열차가 빨라져요."},
  "santa-gift-delivery": {"name":"산타의 선물배송","icon":"🎁","group":"arcade","description":"60초 동안 선물을 드래그해 던지세요. 선물이 내려올 때 입구에 닿으면 배송 성공입니다."},
  "santa-tower": {"name":"산타의 100층 도전","icon":"🛷","group":"arcade","description":"화면을 터치해 움직이는 발판을 타고 100층에 도착하세요. 10층마다 다음 단계가 열립니다. 제한시간이 끝나거나 맨 아래 바닥까지 떨어지면 종료됩니다."},
  "santa-snowball-storm": {"name":"산타의 눈덩이 대소동","icon":"☃️","group":"arcade","description":"눈덩이를 피해 오래 살아남으세요. 우산은 충돌을 막고 부츠는 이동속도를 높여 줍니다."},
  "freeze-santa": {"name":"산타를 멈춰라!","icon":"🎅","group":"arcade","description":"15초 안에 산타와 같은 동작을 하는 루돌프 카드 한 장을 타이밍에 맞춰 멈추세요. 한 번 틀리면 게임이 끝나요."},
  "penalty-kick": {"name":"축구","icon":"⚽","group":"arcade","description":"골대를 눌러 조준하고, 점선을 끌어 공이 휘는 궤적을 만드세요. 제한 시간 안에 슛하고, 5번 중 3골 이상 넣으면 다음 단계로 넘어갑니다."},
  "christmas-santa": {"name":"굴뚝들어가는 산타","icon":"🎅","group":"arcade","description":"연속으로 지나가는 집의 굴뚝에 선물을 배달하세요. 60초 동안 배달한 선물 수가 랭킹 기록이 됩니다."},
  "arcade-basketball": {"name":"농구","icon":"🏀","group":"arcade","description":"상하 조준을 먼저 고정한 뒤 좌우가 맞을 때 슛하세요. 오른쪽 아래 조준 패널을 보고 목표 점수를 채우세요. 1단계는 30초 동안 6점에 도전합니다. 금빛 3점 구간을 노리세요."},
  "archery": {"name":"양궁","icon":"🏹","group":"arcade","description":"상하 조준을 먼저 고정하고 좌우 조준을 고른 순간 발사하세요. 과녁은 1~10점이고, 10점을 연속으로 맞히면 보너스가 붙어요."},
  "color-bubbles": {"name":"컬러구슬","icon":"🟣","group":"puzzle","description":"쏘는 방향을 정해 같은 색 구슬을 3개 이상 연결하세요. 구슬이 위험선에 닿기 전에 보드를 정리하세요."},
  "seven-seconds": {"name":"7초를 잡아라","icon":"⏱️","group":"arcade","description":"시작을 누르면 스톱워치가 0에서 출발해요. 흐르는 시간을 보며 7.0000000초에 맞춰 멈추세요. 세 번 중 7.0000000초에 가장 가까운 기록이 남아요."},
  "driving": {"name":"드라이빙","icon":"🚘","group":"arcade","description":"세 차선에서 좌우로 움직여 장애물을 피하세요. 보호막은 충돌 한 번을 막고, 슬로우는 4초 감속, 코인은 50점을 더해요."},
  "find-gorilla": {"name":"고릴라찾기","icon":"🦍","group":"puzzle","description":"움직이는 무리에서 멈춘 고릴라 한 마리를 찾으세요. 오답은 1.25초를 차감하고, 다음 단계에서는 마릿수가 늘고 시간이 줄어요."},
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
  if(game==="titanic-pour")return pourPercent(score);
  if(game==="santa-cocoa")return score?pourPercent(1000000-score)+" 오차":"0점";
  if(game==="tower-gift")return ((giftScoreBase-score)/100).toFixed(2)+"m 오차";
  if (game === "santa-belly") return (Number(score)/10000).toFixed(4) + "%";
  if (game === "find-santa") return Number(score) + "단계 통과";
  const base = scoreMultipliers[game];
  const main = base ? Math.floor(score / base) : score, detail = base ? score % base : 0;
  switch(game) {
    case "up-down": return score ? (11-score)+"회 만에 성공" : "실패";
    case "number-order": {
      if (!score) return "미완주";
      const difficulty = Math.ceil(score/1000000);
      return (difficulty+2)**2+"개 · "+((difficulty*1000000-score)/1000).toFixed(2)+"초";
    }
    case "traffic-start": return score ? (1000000-score)+"ms" : "부정출발";
    case "santa-gift-delivery": return score+"집 배송";
    case "santa-tower": return score <= 100000000 ? Math.floor(score/1000000)+"층" : winterTime((towerScoreBase-score)/100);
    case "santa-snowball-storm": return winterTime(score/100);
    case "freeze-santa-time":
    case freezeTimeRankingId: return Math.floor(score/poseTimeBase)+"단계 · "+winterTime((poseTimeBase-1-score%poseTimeBase)/100);
    case "freeze-santa": {
      if (!score) return "0단계 · 0명";
      const total = Math.floor(score / poseTimeBase);
      return Math.floor(total / poseMatchBase)+"단계 · "+total%poseMatchBase+"명 · "+winterTime((poseTimeBase-1-score%poseTimeBase)/100);
    }
    case "seven-seconds": return "오차 "+((70001-score)/10000).toFixed(7)+"초";
    case "find-gorilla": return stageTimeText(score);
    case "penalty-kick": return Math.floor(score/penaltyStride)+"단계 · "+score%penaltyStride+"골";
    case "christmas-santa":
    case santaSprintRankingId: return score+"개 배달";
    case "driving": return score.toLocaleString("ko-KR")+"점";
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


