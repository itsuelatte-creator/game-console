import { quickGames } from "../mini/quick-game-catalog.mjs";
export const shareGames = {
  ...Object.fromEntries(Object.entries(quickGames).map(([id,game]) => [id,game.name])),
  "santa-gift-delivery":"산타의 선물배송", "santa-tower":"산타의 100층 도전",
  "santa-snowball-storm":"산타의 눈덩이 대소동", "freeze-santa":"산타를 멈춰라!", "santa-gift-train":"루돌프 선물 열차",
  "christmas-santa":"굴뚝들어가는 산타",
  "arcade-basketball":"농구",
  "penalty-kick":"축구",
  "archery":"양궁",
  "color-bubbles":"컬러구슬",
  "seven-seconds":"7초를 잡아라",
  "driving":"드라이빙",
  "find-gorilla":"고릴라찾기",
  "galaga":"추억의 갤러그", "whackamole":"두더지를 잡아라", "snake":"스네이크",
  "pinball":"핀볼", "colorbottles":"컬러병 맞추기", "minesweeper":"지뢰찾기",
  "zodiac-run":"장애물 달리기", "brick-breaker":"벽돌깨기", "card-memory":"기억력 챌린지",
  "number-baseball":"숫자 야구", "thread-puzzle":"실타래 풀기", "color-path":"색길 채우기",
  "sudoku":"스도쿠", "one-stroke":"별빛 한붓그리기", "blank-path":"빈칸 채우기",
  "timing-stack":"타이밍 스택", "light-reflection":"빛의 반사", "sweet-target":"과녁 맞추기",
  "number-merge":"2048", "tile-pairs":"같은 그림 찾기", "lights-maze":"미니 미로",
  "reaction-test":"반응속도", "rps-streak":"가위바위보", "daily-tarot":"오늘의 타로",
  "saju":"사주운세", "lotto":"로또 번호 생성기"
};
export const cleanRecord = record => String(record??'').replace(/\s+/g,' ').trim().slice(0,80);
