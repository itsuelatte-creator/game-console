import { getRanking, countRankingRecords } from "./ranking.js?v=touch-ranking";

const continuous=new Set(["sudoku","one-stroke","blank-path","colorbottles"]);
const rankingId=game=>game==="snake"?"snake-points":game;
const seconds=ms=>(ms/1000).toFixed(3)+"초";
function displayScore(game,score){
  if(game==="number-baseball")return seconds(600000-score);
  if(game==="thread-puzzle"){
    const stride=300001;
    return score<stride?null:seconds(300000-score%stride);
  }
  if(continuous.has(game)){
    const stride=100000000000;
    return score<stride?null:Math.floor(score/stride)+"단계 · "+seconds(stride-1-score%stride);
  }
  if(game==="color-path")return score<4000000000000?null:(score-4000000000000)+"단계";
  if(game==="minesweeper"||game==="colorbottles")return score+"단계";
  return score.toLocaleString("ko-KR")+"점";
}
export function makeRankingPanel(game){
  const panel=document.createElement("section");
  panel.className="arcade-inline-ranking";
  const heading=document.createElement("h2");
  heading.textContent="공용 랭킹 TOP 10";
  const status=document.createElement("p");
  status.setAttribute("role","status");
  const list=document.createElement("ol");
  panel.append(heading,status,list);
  let request=0;
  async function refresh(){
    const version=++request;
    status.textContent="랭킹을 불러오는 중이에요.";
    list.replaceChildren();
    try{
      const rows=await getRanking(rankingId(game),10);
      if(version!==request)return;
      for(const row of rows){
        const score=displayScore(game,row.score);
        if(score===null)continue;
        const item=document.createElement("li");
        const name=document.createElement("span"), result=document.createElement("strong");
        name.textContent=row.rank+"위 · "+row.nickname;
        result.textContent=score;
        item.append(name,result);list.append(item);
      }
      status.textContent=list.childElementCount?"":"아직 등록된 기록이 없어요.";
    }catch{if(version===request)status.textContent="랭킹을 불러오지 못했어요. 오락실에서 게임 ID를 등록했는지 확인해 주세요.";}
  }
  return {panel,refresh};
}

export async function getGameLeader(game){
  const [leader]=await getRanking(rankingId(game),1);
  return leader&&displayScore(game,leader.score)!==null?leader.nickname:null;
}

export function getGameRankingCount(game) {
  const minimum = game === "thread-puzzle" ? 300001 :
    game === "color-path" ? 4000000000000 : continuous.has(game) ? 100000000000 : 0;
  return countRankingRecords(rankingId(game),minimum);
}
