const ALL = 511;
const range = n => Array.from({length:n},(_,i)=>i);
const digits = range(9).map(i=>i+1);
const bit = n => 1<<(n-1);
const size = mask => { let n=0; for(;mask;mask&=mask-1)n++; return n; };
const digit = mask => 32-Math.clz32(mask);
const row = i => Math.floor(i/9);
const col = i => i%9;
const box = i => Math.floor(row(i)/3)*3+Math.floor(col(i)/3);
const units = [row,col,box].map(group=>range(9).map(n=>range(81).filter(i=>group(i)===n)));
const houses = units.flat();
export const peers = range(81).map(i=>[...new Set([units[0][row(i)],units[1][col(i)],units[2][box(i)]].flat())].filter(j=>i!==j));
const candidates = (values,i) => peers[i].reduce((mask,j)=>values[j]?mask&~bit(values[j]):mask,ALL);

export function search(board, limit=2, order=digits) {
  const values=[...board], masks=values.map((n,i)=>n?0:candidates(values,i));
  if(values.some((n,i)=>n&&peers[i].some(j=>values[j]===n)))return {count:0};
  let count=0, solution;
  function visit(){
    let cell=-1, options=0, least=10;
    for(let i=0;i<81;i++)if(!values[i]){
      const n=size(masks[i]);
      if(!n)return;
      if(n<least){cell=i;options=masks[i];least=n;if(n===1)break;}
    }
    if(cell<0){count++;solution??=[...values];return;}
    for(const n of order){
      const b=bit(n);
      if(!(options&b))continue;
      values[cell]=n;
      const changed=peers[cell].filter(i=>!values[i]&&(masks[i]&b));
      for(const i of changed)masks[i]&=~b;
      visit();
      for(const i of changed)masks[i]|=b;
      values[cell]=0;
      if(count>=limit)return;
    }
  }
  visit();
  return {count,solution};
}

function next(values,masks){
  for(let i=0;i<81;i++)if(size(masks[i])===1)return {kind:'single',level:1,cell:i,value:digit(masks[i])};
  for(const unit of houses)for(const n of digits){
    const spots=unit.filter(i=>masks[i]&bit(n));
    if(spots.length===1)return {kind:'hidden',level:2,cell:spots[0],value:n,focus:unit};
  }
  function eliminate(kind,level,focus,targets,mask){
    const remove=targets.filter(i=>masks[i]&mask).map(i=>[i,masks[i]&mask]);
    if(remove.length)return {kind,level,focus,remove};
  }
  for(const unit of units[2])for(const n of digits){
    const focus=unit.filter(i=>masks[i]&bit(n));
    if(focus.length<2)continue;
    for(const [axis,group] of [row,col].entries())if(focus.every(i=>group(i)===group(focus[0]))){
      const step=eliminate('pointing',3,focus,units[axis][group(focus[0])].filter(i=>!unit.includes(i)),bit(n));
      if(step)return step;
    }
  }
  for(const count of [2,3])for(const unit of houses){
    const spots=unit.filter(i=>masks[i]&&size(masks[i])<=count);
    for(let a=0;a<spots.length;a++)for(let b=a+1;b<spots.length;b++){
      const pairs=count===2?[[spots[a],spots[b]]]:spots.slice(b+1).map(c=>[spots[a],spots[b],c]);
      for(const focus of pairs){
        const mask=focus.reduce((m,i)=>m|masks[i],0);
        if(size(mask)!==count)continue;
        const step=eliminate(count===2?'pair':'triple',count+1,focus,unit.filter(i=>!focus.includes(i)),mask);
        if(step)return step;
      }
    }
  }
  for(const [axis,across] of [[0,col],[1,row]])for(const n of digits){
    const lines=units[axis].map(unit=>unit.filter(i=>masks[i]&bit(n)));
    for(let a=0;a<9;a++)for(let b=a+1;b<9;b++){
      const first=lines[a],second=lines[b];
      if(first.length!==2||second.length!==2||first.some((i,j)=>across(i)!==across(second[j])))continue;
      const focus=[...first,...second];
      const targets=first.flatMap(i=>units[1-axis][across(i)]).filter(i=>!focus.includes(i));
      const step=eliminate('xwing',4,focus,targets,bit(n));
      if(step)return step;
    }
  }
}

export function analyze(board,{explain=false,excluded=[]}={}){
  const values=[...board], masks=values.map((n,i)=>n?0:candidates(values,i)&~(excluded[i]??0));
  let level=0, step;
  const used=new Set();
  while((step=next(values,masks))){
    if(explain)return step;
    level=Math.max(level,step.level);used.add(step.kind);
    if(step.remove){for(const [i,mask] of step.remove)masks[i]&=~mask;}
    else{
      values[step.cell]=step.value;masks[step.cell]=0;
      for(const i of peers[step.cell])masks[i]&=~bit(step.value);
    }
  }
  return explain?null:{level,solved:values.every(Boolean),used:[...used]};
}

export function seeded(key){
  let state=2166136261;
  for(const char of String(key))state=Math.imul(state^char.charCodeAt(0),16777619);
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export function shuffle(items,random){
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
export function* generateBoards(random){
  const diagonal=range(81).map(()=>0);
  for(const n of [0,4,8])shuffle(digits,random).forEach((d,i)=>diagonal[units[2][n][i]]=d);
  const {solution}=search(diagonal,1,shuffle(digits,random));
  if(!solution)return;
  const board=[...solution];
  let blanks=0;
  for(const i of shuffle(range(81),random)){
    board[i]=0;
    if(search(board).count!==1){board[i]=solution[i];continue;}
    blanks++;
    if(blanks>=36)yield {board:[...board],blanks,...analyze(board)};
  }
}
