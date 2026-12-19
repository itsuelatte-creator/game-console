import { kartRankingId } from "../mini/kart-race.mjs";
import { championChangedAt } from "./champion-history.mjs";
import { freezeTimeRankingId } from "../mini/christmas-edition.mjs?v=rank-play-ties";
import { santaSprintRankingId } from "../mini/santa-sprint.mjs";
import { rankSeconds as seconds, stageTimeText } from "./ranking-time.mjs";
import { formatThreadStageScore, threadRankMinimum } from "./thread-score.mjs?v=tension";
import { catalog as miniGames, miniScoreText } from "../mini/catalog.mjs?v=kart-dash";
import { formatStackScore, STRIDE as stackStride } from "../timing-stack/stack-model.mjs?v=perfect-total";
import { rankCard } from "./rank-card.js?v=public-profile";
import { GAME_IDS, getRanking, countRankingRecords, watchRankingLeaders } from "./ranking.js?v=kart-100m";

const continuous=new Set(["sudoku","one-stroke","blank-path","colorbottles"]);
import { mazeSeasonRanking } from "../mini/maze-season.mjs";

const rankingId=game=>game==="traffic-start"?kartRankingId:game==="freeze-santa"?freezeTimeRankingId:game==="christmas-santa"?santaSprintRankingId:game==="snake"?"snake-points":game==="lights-maze"?mazeSeasonRanking:game==="light-reflection"?"light-reflection-season-2":game==="thread-puzzle"?"thread-puzzle-season-2":game;
function displayScore(game,score){
  if(game===kartRankingId||game===freezeTimeRankingId||game===santaSprintRankingId||Object.hasOwn(miniGames,game)||game==="mini-maze"||game===mazeSeasonRanking)return miniScoreText(game,score);
  if(game==="timing-stack")return score<stackStride?null:formatStackScore(score);
  if(game==="number-baseball")return seconds(600000-score);
  if(game==="thread-puzzle")return formatThreadStageScore(score);
  if(continuous.has(game)){
    const stride=100000000000;
    return score<stride?null:Math.floor(score/stride)+"단계 · "+seconds(stride-1-score%stride);
  }
  if(game==="color-path")return score<4000000000000?null:(score-4000000000000)+"단계";
  if(game==="minesweeper")return stageTimeText(score);
  return score.toLocaleString("ko-KR")+"점";
}
export function makeRankingPanel(game,{onOpenProfile}={}){
  const panel=document.createElement("section");
  panel.className="arcade-inline-ranking";
  const heading=document.createElement("h2");
  heading.textContent="전체 랭킹";
  const status=document.createElement("p");
  status.setAttribute("role","status");
  const list=document.createElement("ol");
  list.tabIndex=0;
  list.setAttribute("aria-label","전체 랭킹");
  list.style.maxHeight="max(120px, min(72dvh, calc(92dvh - 225px)))";
  list.style.overflowY="auto";
  panel.append(heading,status,list);
  let request=0;
  async function refresh(){
    const version=++request;
    status.textContent="랭킹을 불러오는 중이에요.";
    list.replaceChildren();
    try{
      const rows=await getRanking(rankingId(game),Infinity);
      if(version!==request)return;
      for(const row of rows){
        const score=displayScore(game,row.score);
        if(score===null)continue;
        const item=document.createElement("li");
        rankCard(item, row.rank, row.nickname, score, onOpenProfile ? () => onOpenProfile(row) : undefined); list.append(item);
      }
      status.textContent=list.childElementCount?"":"아직 등록된 기록이 없어요.";
    }catch{if(version===request)status.textContent="랭킹을 불러오지 못했어요. 오락실에서 닉네임을 등록했는지 확인해 주세요.";}
  }
  async function watch(signal) {
    heading.textContent="명예의 전당 · 실시간 TOP 10";
    const failed=()=>{if(!signal.aborted)status.textContent="실시간 기록에 연결하지 못했어요.";};
    status.textContent="랭킹을 불러오는 중이에요.";
    try {
      const unsubscribe=await watchRankingLeaders(rankingId(game),rows=>{
        if(signal.aborted)return;
        list.replaceChildren();
        for(const row of rows){
          const item=document.createElement("li");
          rankCard(item,row.rank,row.nickname,displayScore(game,row.score));
          list.append(item);
        }
        status.textContent=rows.length?"":"아직 등록된 기록이 없어요.";
      },failed);
      if(signal.aborted)unsubscribe();
      else signal.addEventListener("abort",unsubscribe,{once:true});
    }catch{failed();}
  }
  return {panel,refresh,watch};
}

export function supportsGameRanking(game) {
  return GAME_IDS.includes(rankingId(game));
}

export async function getGameMedalRows(game) {
  const rows = await getRanking(rankingId(game), 3);
  return rows.filter(row => displayScore(game, row.score) !== null);
}

export async function getGameLeaderRow(game,{includeChangeTime=false}={}) {
  const rows=await getRanking(rankingId(game),includeChangeTime?Infinity:1);
  const [leader]=rows;
  if (!leader) return null;
  const score = displayScore(game, leader.score);
  return score === null ? null : { uid: leader.uid, nickname: leader.nickname, score, changedAt: includeChangeTime?championChangedAt(rows):undefined };
}

export async function getGameLeader(game) {
  return (await getGameLeaderRow(game))?.nickname ?? null;
}

export function getGameRankingCount(game) {
  const minimum = game === "timing-stack" ? stackStride : game === "thread-puzzle" ? threadRankMinimum :
    game === "color-path" ? 4000000000000 : continuous.has(game) ? 100000000000 : 0;
  return countRankingRecords(rankingId(game),minimum);
}








