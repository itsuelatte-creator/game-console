import { mountChallengeShare } from "../challenge/share.js";
import { db } from "../js/firebase-config.js";
import { getPlayer } from "../js/auth.js";
import { doc, getDoc, runTransaction, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getGameVisibility } from "../js/game-visibility-store.js";
import { isGameVisible } from "../js/game-visibility-policy.mjs";
import { kstDate } from "./models.mjs";
import { catalog } from "./catalog.mjs?v=dec07";

const deck=[
 ["바보","⋆","가볍게 새 시도를 시작하는 날이에요. 완벽한 준비를 기다리기보다 작은 첫걸음을 내디뎌 보세요.","레몬빛","#ffe88b","열쇠고리"],
 ["마법사","✶","이미 가진 도구에서 새로운 쓰임을 찾아보세요. 생각을 짧은 실험으로 옮기면 다음 단계가 보입니다.","코랄","#ff9687","펜"],
 ["여사제","☾","서두르지 않고 마음을 정리하기 좋은 날이에요. 조용한 시간을 확보한 뒤 선택을 되돌아보세요.","인디고","#8d9eff","책갈피"],
 ["여황제","❦","작은 돌봄이 생활을 풍성하게 만들어 줍니다. 나와 가까운 사람에게 시간을 조금 나눠 보세요.","로즈","#ffc0cf","작은 꽃"],
 ["황제","♜","우선순위와 경계를 정하면 여러 일이 단순해져요. 어려운 약속은 가능한 범위부터 정해 보세요.","브론즈","#d79773","수첩"],
 ["교황","✥","혼자 고민하던 문제에 익숙한 사람의 조언을 들어 보세요. 배운 규칙 중 자신에게 맞는 부분을 남겨도 좋아요.","웜 골드","#f6d481","노트"],
 ["연인","♡","무엇이 자신에게 중요한지 말로 표현하기 좋아요. 선택하기 전에 상대가 원하는 바도 들어 보세요.","핑크","#ffa2cb","페어 스티커"],
 ["전차","✦","오늘은 에너지를 한 방향으로 모아 보세요. 해야 할 일 하나를 정하면 추진력이 생겨요.","스카이","#97deff","운동화"],
 ["힘","♌","급한 마음이 생겨도 강하게 밀어붙이기보다 차분히 설명해 보세요. 부드러운 말에 힘이 실리는 날이에요.","피치","#ffc2a0","손수건"],
 ["은둔자","✵","잠시 혼자 생각을 정리해도 좋은 날이에요. 조용히 관찰하면 다음 행동이 분명해질 수 있어요.","실버","#d1dbf8","작은 조명"],
 ["운명의 수레바퀴","◉","일정에 작은 변화가 들어와도 다른 길을 찾아보세요. 여유 시간을 남겨 두면 대응이 쉬워요.","라벤더","#bd9cf4","원형 코스터"],
 ["정의","⚖","감정보다 사실과 약속을 먼저 확인해 보세요. 서로에게 공평한 기준을 정하면 대화가 편해집니다.","펄 화이트","#f6edfb","자"],
 ["매달린 사람","◇","막힌 일이 있다면 잠시 멈추고 다른 각도에서 보세요. 당장 결론을 내리지 않아도 괜찮아요.","아쿠아","#85e1da","모래시계"],
 ["죽음","✿","다 쓴 물건이나 끝난 계획을 정리해 공간을 만들어 보세요. 전환을 뜻하는 카드예요.","버건디","#d487b0","정리 상자"],
 ["절제","◐","활동과 휴식 사이의 균형을 한 번 점검해 보세요. 많고 적음보다 지속하기 쉬운 양을 고르세요.","민트","#8ce4bd","텀블러"],
 ["악마","♢","습관적으로 반복하는 선택에서 잠시 한 걸음 물러서 보세요. 달콤한 유혹은 시간이나 지출의 한도를 정하면 즐기기 쉬워요.","머루빛","#a982c7","타이머"],
 ["탑","ϟ","계획이 달라지면 꼭 필요한 부분부터 다시 세워 보세요. 기본을 확인하는 동안 작은 대안이 보일 수 있어요.","앰버","#ffcc79","메모지"],
 ["별","✧","오래 기대한 일을 작게 다시 시작해 볼 만해요. 부담 없는 진전을 스스로 인정해 주세요.","아이스 블루","#a5e1ff","별 스티커"],
 ["달","☽","상황이 애매할 때는 추측보다 확인을 선택하세요. 밤에는 쉬고 내일 다시 보는 것도 방법이에요.","문라이트","#d5c8fc","파우치"],
 ["태양","☀","즐거웠던 일을 가까운 사람에게 나눠 보세요. 단순한 활동을 끝냈을 때도 작은 성취를 축하할 수 있어요.","선명한 골드","#ffe082","포스트카드"],
 ["심판","♪","미뤄 둔 할 일 하나를 다시 들여다보세요. 예전 선택에서 배운 점을 써 보면 다음 결정이 가벼워져요.","애플 그린","#b5e5a4","이어폰"],
 ["세계","✺","진행 중인 일에 마침표를 찍고 다음 계획을 가볍게 시작해 보세요. 완성한 것을 충분히 즐겨도 좋아요.","오로라 블루","#9bbefe","지도 메모"]
];
const classics={galaga:{name:"추억의 갤러그",icon:"🚀"},snake:{name:"스네이크",icon:"🐍"},"brick-breaker":{name:"벽돌깨기",icon:"🧱"},sudoku:{name:"스도쿠",icon:"🔢"},"timing-stack":{name:"타이밍 스택",icon:"🟪"}};
const drawKey="sweet-arcade-tarot-";
const allowedIndex=i=>Number.isInteger(i)&&i>=0&&i<22;
function weeklyIndex(day) {
  const monday = Math.floor((Date.parse(day)/86400000+3)/7);
  return ((Math.imul(monday,2654435761)>>>0)%22);
}

export async function tarot(ui){
  const day=kstDate();let draw,ref,busy=false;
  ui.board.className="mini-board tarot-board";ui.message(day+" · 한국 시간 기준 하루 한 장");
  try{
    const player=await getPlayer();
    if(player)ref=doc(db,"dailyTarot",player.uid,"days",day);
  }catch{}
  if(ui.signal.aborted)return;
  if(ref){
    try{draw=(await getDoc(ref)).data();}catch{ui.message("오늘의 카드를 불러오지 못했어요. 연결을 확인한 뒤 다시 시작해 주세요.");return;}
  }else {
    try{draw=JSON.parse(localStorage.getItem(drawKey+day));}catch{}
  }
  if(ui.signal.aborted)return;
  function renderCard(entry,weekly=false){
    const [name,mark,tip,color,hex,item]=deck[entry];
    const card=ui.node("article","","tarot-reveal");
    card.append(ui.node("span",mark,"tarot-glyph"),ui.node("h2",name),ui.node("p",tip));
    if(!weekly){
      const stats=ui.node("div","","tarot-stats");
      for(const [i,label] of ["애정","금전","컨디션"].entries()){
        const score=45+(entry*17+i*23)%53;
        stats.append(ui.node("span",label+" "+score));
      }
      const chip=ui.node("span",color,"tarot-color");chip.style.setProperty("--swatch",hex);
      card.append(stats,ui.node("p","행운의 컬러"),chip,ui.node("p","행운 아이템 · "+item));
    }
    return card;
  }
  async function show(){
    if(ui.signal.aborted)return;
    ui.board.replaceChildren(renderCard(draw.card));
    ui.message("오늘의 카드 · "+day);
    const recommendation=ui.node("div","","tarot-recommend");
    ui.board.append(recommendation);
    try{
      const flags=await getGameVisibility();
      const games=Object.entries({...classics,...catalog}).filter(([id])=>id!=="daily-tarot"&&isGameVisible(id,flags));
      if(games.length){
        const [id,game]=games[draw.card%games.length];
        const link=ui.node("a",game.icon+" "+game.name,"mini-button");
        link.href="../"+id+"/"; recommendation.append(ui.node("p","오늘 추천하는 미니게임"),link);
      }
    }catch{}
    if(ui.signal.aborted)return;
    const controls=ui.node("div","","mini-controls");
    const share=ui.node("button","결과 공유","mini-button primary");
    const image=ui.node("button","이미지 저장","mini-button");
    controls.append(share,image);mountChallengeShare(controls,"daily-tarot");ui.board.append(controls);
    const bonus=ui.node("div");ui.board.append(bonus);
    const updateWeekly=()=>{if(draw.bonus)bonus.replaceChildren(ui.node("h2","주간 흐름 카드"),renderCard(weeklyIndex(day),true));};
    updateWeekly();
    const [name,mark,tip,color,,item]=deck[draw.card];
    const summary=mark+" "+name+" · "+tip+" 행운 컬러 "+color+" · 아이템 "+item;
    image.onclick=()=>ui.image("오늘의 타로",summary);
    share.onclick=async()=>{
      if(busy)return;
      share.disabled=true;busy=true;
      try{
        const shared=await ui.share("오늘의 타로",summary);
        if(!shared||draw.bonus)return;
        if(ref)await updateDoc(ref,{bonus:true});
        draw={...draw,bonus:true};
        if(!ref)try{localStorage.setItem(drawKey+day,JSON.stringify(draw));}catch{}
        updateWeekly();ui.message("주간 흐름 카드를 열었어요.");
      } catch { ui.message("공유는 가능한 상태예요. 보너스 잠금 해제를 다시 시도해 주세요."); }
      finally{busy=false;share.disabled=false;}
    };
  }
  if(allowedIndex(draw?.card)){void show();return;}
  const fan=ui.node("div","","tarot-fan");
  for(let row=0;row<2;row++){
    const line=ui.node("div","","tarot-line");
    for(let i=0;i<11;i++){
      const index=row*11+i;
      const button=ui.node("button","✧","tarot-back");button.setAttribute("aria-label",(index+1)+"번 타로 카드");
      button.style.setProperty("--tilt",(i-5)*2.4+"deg");
      button.style.setProperty("--step",Math.abs(i-5)*3+"px");
      button.onclick=async()=>{
        if(busy)return;busy=true;
        let entry={card:index,bonus:false};
        try{
          if(ref)entry=await runTransaction(db,async tx=>{
            const existing=await tx.get(ref);
            if(existing.exists())return existing.data();
            tx.set(ref,{...entry,createdAt:serverTimestamp()});return entry;
          });
          else try{localStorage.setItem(drawKey+day,JSON.stringify(entry));}catch{}
          draw=entry;
          if(!ui.signal.aborted)void show();
        }catch{ui.message("카드를 저장하지 못했어요. 잠시 후 다시 골라 주세요.");}
        finally{busy=false;}
      };
      line.append(button);
    }
    fan.append(line);
  }
  ui.board.append(fan);
}



