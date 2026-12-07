import { peers, seeded, shuffle } from './logic.mjs';
import { pools } from './puzzles.mjs';

export const chapters = [
  {name:'입문', minutes:'3~5분', blanks:[36,37,38,37,40]},
  {name:'보통', minutes:'6~10분', blanks:[44,46,45,47,48]},
  {name:'어려움', minutes:'12~20분', blanks:[50,51,50,52,53]},
  {name:'전문가', minutes:'20~35분 이상', blanks:[54,55,54,56,55]}
];
export const kstDay = (now=new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(now);
const blanks = text => [...text].filter(n=>n==='0').length;
export const stages = chapters.length*5;
const digits = [1,2,3,4,5,6,7,8,9];
const axes = random => shuffle([0,1,2],random).flatMap(group=>shuffle([0,1,2],random).map(i=>group*3+i));

export function makePuzzle(stage, day){
  const chapter = Math.floor((stage-1)/5);
  const random = seeded(day?'daily-v1/'+day:'classic-v1/'+stage);
  const dailyLevel = 1+Math.floor(random()*3);
  const want = day?46+Math.floor(random()*10):chapters[chapter].blanks[(stage-1)%5];
  const pool = day?pools[dailyLevel].filter(p=>blanks(p)>=46&&blanks(p)<=55):pools[chapter];
  const template = shuffle(pool,random).sort((a,b)=>Math.abs(blanks(a)-want)-Math.abs(blanks(b)-want))[0];
  const rows=axes(random), columns=axes(random), symbols=[0,...shuffle(digits,random)];
  return rows.flatMap(row=>columns.map(col=>symbols[Number(template[row*9+col])]));
}

export function makeTutorial(solution){
  const values=[...solution];
  for(const i of [4,17,31,52,73])values[i]=0;
  return values;
}

export function removePeerNote(notes,index,number){
  for(const peer of peers[index]) notes[peer]&=~(1<<(number-1));
}
