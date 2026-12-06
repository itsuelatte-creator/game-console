export const challengeGames = {
  "brick-breaker":"벽돌깨기", whackamole:"두더지를 잡아라", "reaction-test":"반응속도"
};
export const challengeLifetime = 7*24*60*60*1000;
export const validChallengeId = id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id ?? "");
export const challengeScore = (game,score) => game==="reaction-test" ? ((20001-score)/1000).toFixed(2)+"초" : score.toLocaleString("ko-KR")+"점";
export const outcome = (score,target) => score===target ? "같은 기록이에요!" : score>target ? "친구 기록을 넘었어요!" : "친구 기록에 다시 도전해 보세요.";
