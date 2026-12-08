import { analyze, peers, search } from './logic.mjs';
import { chapters, kstDay, makePuzzle, makeTutorial, removePeerNote, stages } from './puzzle.mjs';
import { installGameNavigation } from '../js/arcade-uniform-nav.js?v=friend-share';

const $ = id=>document.getElementById(id);
const board=$('board'), ranking=$('ranking');
const digits=[1,2,3,4,5,6,7,8,9];
const stride=100000000000;
const now=()=>window.arcadeClock.time();
const format=ms=>(Math.floor(ms/10)/100).toFixed(2)+'초';
const dailyKey=day=>'sudoku-daily-'+day;
const api=()=>import('../js/ranking.js?v=sudoku-daily');
const pending=[];
let mode='classic', recordKey='sudoku', day, phase='idle', stage, completed, cumulative, started;
let givens, solution, values, notes, history, selected, mistakes, wrong, highlight, checkErrors;
let memo=false, lock=false, locked=0, hint, excluded, rankRequest=0, saving=false;

function button(text,callback){
  const el=document.createElement('button');el.type='button';el.textContent=text;el.onclick=callback;return el;
}
const cells=Array.from({length:81},(_,i)=>{
  const el=button('',()=>selectCell(i));
  el.className='sudoku-cell';
  if(i%9===2||i%9===5)el.classList.add('box-right');
  if(Math.floor(i/9)===2||Math.floor(i/9)===5)el.classList.add('box-bottom');
  board.append(el);return el;
});
const keys=digits.map(number=>{
  const el=button(String(number),()=>{
    if(lock){locked=locked===number?0:number;highlight=locked;render();}
    else enter(number);
  });
  $('numbers').append(el);return el;
});

function selectCell(index){
  if(phase!=='playing')return;
  selected=index;
  if(values[index])highlight=values[index];
  if(lock&&locked&&!givens[index])enter(locked);
  else render();
}
function tick(){
  if(phase==='playing')$('time').textContent=format(now()-started);
}
function loadStage(){
  const normal=makePuzzle(stage,mode==='daily'?day:undefined);
  solution=search(normal,1).solution;
  givens=mode==='tutorial'?makeTutorial(solution):normal;
  values=[...givens];notes=Array(81).fill(0);history=[];excluded=Array(81).fill(0);
  mistakes=0;wrong=null;hint=null;selected=values.indexOf(0);highlight=0;locked=0;
  checkErrors=$('check-errors').checked;
  $('check-errors').disabled=true;
  started=now();phase='playing';document.body.dataset.arcadePhase='playing';
  $('play-area').hidden=false;
  $('daily-rank').disabled=true;
  const chapter=chapters[Math.floor((stage-1)/5)];
  $('stage').textContent=mode==='classic'?chapter.name+' · '+stage+'/'+stages:mode==='daily'?day:'튜토리얼';
  $('goal').textContent=mode==='tutorial'
    ?'빈칸에 후보를 적으려면 메모를 켜세요. 메모를 끄면 숫자를 확정할 수 있어요.'
    :mode==='daily'?'한국 시간 기준으로 오늘 모두가 같은 퍼즐을 풀어요.'
    :'권장 시간 '+chapter.minutes+(specialGoal()? ' · 특별 목표 '+specialGoal().label:'');
  setStatus(mode==='tutorial'?'첫 빈칸에 메모로 후보를 적고, 힌트로 후보를 확인해 보세요.':'빈칸을 고르거나 숫자 먼저 모드를 사용하세요.');
  render();tick();cells[selected].focus();
}
function begin(nextMode){
  if(phase==='playing'||phase==='between')return;
  arcadeClock.resume();
  mode=nextMode;day=mode==='daily'?kstDay():undefined;stage=1;completed=0;cumulative=0;
  recordKey=day?dailyKey(day):'sudoku';
  memo=false;lock=false;
  loadStage();
}
function specialGoal(){
  if(mode!=='classic')return;
  if(stage===7)return {label:'10분 안에 클리어',met:ms=>ms<=600000};
  if(stage===10)return {label:'실수 1회 이하',met:()=>mistakes<=1};
}
function setStatus(text){$('status').textContent=text;}
function render(){
  const playing=phase==='playing';
  cells.forEach((el,i)=>{
    const related=i===selected||peers[selected]?.includes(i);
    const match=highlight&&(values[i]===highlight||!values[i]&&(notes[i]&(1<<(highlight-1))));
    el.classList.toggle('related',related);
    el.classList.toggle('selected',i===selected);
    el.classList.toggle('given',Boolean(givens[i]));
    el.classList.toggle('match',Boolean(match));
    el.classList.toggle('wrong',i===wrong);
    el.classList.toggle('hinted',Boolean(hint&&(hint.cell===i||hint.focus?.includes(i)||hint.remove?.some(([cell])=>cell===i))));
    el.tabIndex=i===selected?0:-1;
    const activeNotes=digits.filter(d=>notes[i]&(1<<(d-1)));
    const content=values[i]?String(values[i]):activeNotes.length?'메모 '+activeNotes.join(', '):'빈칸';
    el.setAttribute('aria-label',(Math.floor(i/9)+1)+'행 '+(i%9+1)+'열, '+content+(givens[i]?', 주어진 숫자':''));
    if(values[i]||!notes[i])el.textContent=values[i]||'';
    else{
      const grid=document.createElement('span');grid.className='sudoku-notes';grid.setAttribute('aria-hidden','true');
      for(const n of digits){
        const note=document.createElement('span');note.textContent=activeNotes.includes(n)?n:'';
        if(n===highlight)note.className='note-match';grid.append(note);
      }
      el.replaceChildren(grid);
    }
  });
  keys.forEach((el,i)=>{
    const n=i+1;
    el.disabled=!playing||values.filter((value,index)=>value===n&&solution[index]===n).length===9;
    el.setAttribute('aria-pressed',String(lock&&locked===n));
  });
  $('mistakes').textContent=checkErrors?Math.max(0,3-mistakes)+'회':'제한 없음';
  $('memo').setAttribute('aria-pressed',String(memo));$('lock').setAttribute('aria-pressed',String(lock));
  $('undo').disabled=!playing||!history.length;
  $('hint').disabled=$('memo').disabled=$('erase').disabled=$('lock').disabled=!playing;
  $('next').hidden=phase!=='between';
  $('end-run').disabled=phase==='result';
  for(const id of ['start','daily','tutorial','show-rank'])$(id).disabled=phase==='playing'||phase==='between';
}
function clearHint(){
  hint=null;$('hint-text').hidden=true;
}
function snapshot(){history.push({values:[...values],notes:[...notes],excluded:[...excluded],selected});}
function editNumber(number){
  snapshot();
  if(values[selected])excluded.fill(0);
  values[selected]=number;notes[selected]=0;
  if(number===solution[selected])removePeerNote(notes,selected,number);
}
function enter(number){
  if(phase!=='playing'||ranking.open||givens[selected])return;
  wrong=null;clearHint();
  if(number)highlight=number;
  if(memo&&number){
    if(values[selected]){setStatus('숫자가 채워진 칸에는 메모할 수 없어요.');render();return;}
    snapshot();notes[selected]^=1<<(number-1);
    setStatus('후보 메모를 변경했어요.');render();return;
  }
  if(number&&number!==solution[selected]&&checkErrors){
    wrong=selected;mistakes++;
    setStatus('오답이에요. 이 칸의 후보를 다시 확인해 보세요.');
    if(mistakes>=3){finishRun('실수 기회를 모두 사용했어요.');return;}
    render();return;
  }
  if(values[selected]===number&&!notes[selected]){render();return;}
  editNumber(number);
  if(!checkErrors&&number&&number!==solution[selected])mistakes++;
  setStatus(number?'숫자를 입력했어요.':'선택한 칸을 지웠어요.');
  if(values.every((n,i)=>n===solution[i]))clearStage();
  else render();
}
function undo(){
  if(phase!=='playing'||!history.length)return;
  const previous=history.pop();
  ({values,notes,excluded,selected}=previous);wrong=null;
  clearHint();setStatus('마지막 보드 변경을 취소했어요.');render();cells[selected].focus();
}
const descriptions={
  single:'단독 후보 · 같은 행, 열, 구역에 있는 숫자를 제외하면 이 칸에는 한 숫자만 남아요.',
  hidden:'숨은 싱글 · 한 구역 안에서 이 숫자가 들어갈 수 있는 자리가 한 곳뿐이에요.',
  pair:'페어 · 같은 구역의 두 칸이 같은 두 후보를 공유해, 다른 칸에서는 그 후보들을 지울 수 있어요.',
  pointing:'포인팅 · 한 3×3 구역의 후보가 한 행이나 열에 모여, 그 줄의 구역 바깥 칸에서 해당 후보를 지울 수 있어요.',
  triple:'트리플 · 같은 구역의 세 칸이 세 후보를 나눠 가져, 나머지 칸에서 그 후보들을 지울 수 있어요.',
  xwing:'X-Wing · 두 줄의 같은 두 위치에 후보가 놓여, 교차하는 줄의 다른 칸에서 해당 후보를 지울 수 있어요.'
};
function showHint(){
  if(phase!=='playing')return;
  const text=$('hint-text');text.hidden=false;
  if(values.some((n,i)=>n&&n!==solution[i])){
    text.textContent='입력한 숫자 중 맞지 않는 칸이 있어요. 입력을 수정한 뒤 다시 힌트를 사용해 주세요.';return;
  }
  hint=analyze(values,{explain:true,excluded});
  if(!hint){text.textContent='지금 적용할 수 있는 기법을 찾지 못했어요.';return;}
  if(hint.remove){
    snapshot();
    for(const [i,mask] of hint.remove){excluded[i]|=mask;notes[i]&=~mask;}
    text.textContent=descriptions[hint.kind]+' 표시된 칸에서 후보를 소거했어요. 다음 힌트로 이어서 확인할 수 있어요.';
  }else{
    selected=hint.cell;highlight=hint.value;
    text.textContent=descriptions[hint.kind]+' 표시된 칸의 후보는 '+hint.value+'입니다.';
  }
  render();
}
function clearStage(){
  const elapsed=Math.floor((now()-started)/10)*10;
  $('time').textContent=format(elapsed);
  if(mode==='tutorial'){
    phase='result';document.body.dataset.arcadePhase='ready';$('check-errors').disabled=false;
    $('daily-rank').disabled=false;setStatus('튜토리얼 완료! 단계 도전이나 일일 챌린지를 선택할 수 있어요.');render();return;
  }
  cumulative+=elapsed;
  completed=stage;
  if(mode==='daily'||stage===stages){finishRun(mode==='daily'?'일일 챌린지 완료!':'전체 챕터 완료!');return;}
  phase='between';
  const goal=specialGoal();
  setStatus(stage+'단계 클리어!'+(goal?(goal.met(elapsed)?' 특별 목표 달성!':' 특별 목표 미달성.'):''));
  render();$('next').focus();
}

function finishRun(reason){
  const key=recordKey;
  phase='result';document.body.dataset.arcadePhase='result';
  $('check-errors').disabled=false;$('daily-rank').disabled=false;
  const result=reason+(completed?' · '+(mode==='daily'?'':completed+'단계 클리어 · ')+format(cumulative):' · 완료한 퍼즐 없음');
  if(completed&&globalThis.crypto?.randomUUID){
    const score=(mode==='daily'?0:completed*stride)+stride-1-Math.min(cumulative,stride-2);
    pending.push({key,score,id:crypto.randomUUID()});
  }
  setStatus(result);render();showRanking(key,result);
  if(pending.length)void save();
}

function showRanking(key,result=''){
  recordKey=key;$('result').textContent=result;
  $('rank-title').textContent=key==='sudoku'?'TOP 10':'일일 TOP 10 · '+key.slice(-10);
  if(!result)document.body.dataset.arcadePhase='ready';
  if(!ranking.open)ranking.showModal();
  void loadRank(key);
}
async function loadRank(key){
  const request=++rankRequest, current=()=>ranking.open&&rankRequest===request;
  const list=$('rank-list'), status=$('rank-status');
  list.replaceChildren();$('personal').textContent='';status.textContent='랭킹을 불러오고 있어요.';
  const record=score=>(key==='sudoku'?Math.floor(score/stride)+'단계 · ':'')+format(stride-1-score%stride);
  try{
    const [ranks,{rankCard}]=await Promise.all([api(),import('../js/rank-card.js?v=medal-shine')]);
    const [rows,best,rank]=await Promise.all([ranks.getRanking(key,10),ranks.getMyBest(key),ranks.getMyRank(key)]);
    if(!current())return;
    const filtered=rows.filter(row=>key!=='sudoku'||row.score>=stride);
    status.textContent=filtered.length?'':'아직 클리어 기록이 없어요.';
    for(const row of filtered){
      const item=document.createElement('li');rankCard(item,row.rank,row.nickname,record(row.score));list.append(item);
    }
    if(rank&&best&&(key!=='sudoku'||best>=stride))$('personal').textContent='내 최고 기록 '+record(best)+' · '+rank+'위';
  }catch{if(current())status.textContent='랭킹에 연결하지 못했어요.';}
}

async function save(){
  if(saving||!pending.length)return;
  saving=true;$('retry').hidden=true;$('save-status').textContent='기록 저장 중';
  try{
    const ranks=await api();
    let outcome;
    while(pending.length){
      const {key,score,id}=pending[0];outcome=await ranks.saveScore(key,score,id);pending.shift();
    }
    $('save-status').textContent=outcome?.excluded?'관리자 플레이는 랭킹에서 제외됩니다.':outcome?.recorded===false?'기존 최고 기록을 유지했어요.':'기록 저장 완료';
    if(ranking.open)void loadRank(recordKey);
  }catch{$('save-status').textContent='기록을 저장하지 못했어요.';$('retry').hidden=false;}
  finally{saving=false;}
}

$('start').onclick=()=>begin('classic');$('daily').onclick=()=>begin('daily');$('tutorial').onclick=()=>begin('tutorial');
$('next').onclick=()=>{if(phase==='between'){stage++;loadStage();}};
$('end-run').onclick=()=>{if(phase==='playing'||phase==='between')finishRun('게임 종료');};
$('undo').onclick=undo;$('erase').onclick=()=>enter(0);$('hint').onclick=showHint;
$('memo').onclick=()=>{memo=!memo;render();};
$('lock').onclick=()=>{lock=!lock;locked=0;setStatus(lock?'숫자 패드에서 숫자를 고정한 뒤 칸을 누르세요.':'빈칸을 고른 뒤 숫자를 입력하세요.');render();};
$('show-rank').onclick=()=>showRanking('sudoku');$('daily-rank').onclick=()=>showRanking(dailyKey(kstDay()));$('retry').onclick=save;
$('light').onchange=event=>document.body.classList.toggle('sudoku-light',event.target.checked);
board.addEventListener('keydown',event=>{
  if(phase!=='playing')return;
  if(/^[1-9]$/.test(event.key)){event.preventDefault();enter(Number(event.key));return;}
  if(['Delete','Backspace'].includes(event.key)){event.preventDefault();enter(0);return;}
  const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[event.key];
  if(!move)return;
  event.preventDefault();selected=(selected+move+81)%81;if(values[selected])highlight=values[selected];render();cells[selected].focus();
});
setInterval(tick,100);
installGameNavigation('sudoku',{likeAnchor:'#show-rank',rankTarget:'show-rank',restart:'start',restartEvent:true,results:[{panel:'#ranking',restartByClose:true}]});
document.addEventListener('arcade-restart',()=>begin(mode));
