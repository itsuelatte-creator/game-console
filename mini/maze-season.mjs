import { buildMaze, seeded } from './models.mjs';

export const mazeSeasonRanking = 'mini-maze-season-2';
export const mazeChapters = ['입문','열쇠 탐색','유령 미로','전문가'];
const sizes = [5,5,6,6,7,8,8,9,9,9,9,9,10,10,10,10,10,10,10,10];
const minimumMoves = [10,12,16,20,24,30,34,38,42,46,48,52,56,60,64,68,72,76,80,84];
const minimumForks = [1,1,2,2,3,3,4,4,4,4,5,5,5,5,6,6,6,6,6,6];
export const mazeSeasonStages = sizes.length;
export const mazeItemRules = Object.freeze({ lanternMoves:6, bonusSeconds:8 });

const edgeId=(a,b)=>a<b?a+':'+b:b+':'+a;
const maskLabel=['A','B'];

export function findRoute(maze, start=0, keyMask=0){
  const encode=(cell,keys)=>cell*4+keys;
  const first=encode(start,keyMask|(maze.keys.get(start)??0));
  const queue=[first], parents=new Map([[first,null]]);
  for(let n=0;n<queue.length;n++){
    const state=queue[n], cell=Math.floor(state/4), keys=state%4;
    if(cell===maze.end && (keys&maze.requiredKeys)===maze.requiredKeys){
      const route=[];
      for(let cursor=state;cursor!==null;cursor=parents.get(cursor))route.push(Math.floor(cursor/4));
      return route.reverse();
    }
    for(const to of maze.edges[cell]){
      const needed=maze.doors.get(edgeId(cell,to))??0;
      if(needed&&!(needed&keys))continue;
      const next=encode(to,keys|(maze.keys.get(to)??0));
      if(parents.has(next))continue;
      parents.set(next,state);queue.push(next);
    }
  }
  return null;
}

export function transition(maze,cell,to,keys){
  if(!maze.edges[cell]?.includes(to))return {blocked:'wall'};
  const lock=maze.doors.get(edgeId(cell,to));
  if(lock&&!(keys&lock))return {blocked:'door',label:maskLabel[lock===2?1:0]};
  return {keys:keys|(maze.keys.get(to)??0)};
}

function branchesOf(edges,trunk){
  const main=new Set(trunk), branches=[];
  for(const [at,cell] of trunk.entries())for(const entry of edges[cell]){
    if(main.has(entry))continue;
    const ends=[];
    const walk=(from,prev,depth)=>{
      if(edges[from].length===1)ends.push({cell:from,depth});
      for(const next of edges[from])if(next!==prev)walk(next,from,depth+1);
    };
    walk(entry,cell,1);
    const deepest=ends.sort((a,b)=>b.depth-a.depth)[0];
    if(deepest)branches.push({at,...deepest});
  }
  return branches;
}

export function buildSeasonMaze(stage){
  if(!Number.isInteger(stage)||stage<1||stage>mazeSeasonStages)throw new RangeError('Invalid maze stage');
  const index=stage-1, size=sizes[index];
  const requiredKeys=stage===20?3:stage>=6?1:0;
  const fog=stage>=11?(stage>=16?2:3):0;
  const random=seeded(0x7c5200+stage*1217);
  for(let attempt=0;attempt<8000;attempt++){
    const {edges,end,path}=buildMaze(stage,size,Math.floor(random()*4294967296));
    const trunk=[0,...path], branches=branchesOf(edges,trunk);
    const forks=branches.filter(branch=>branch.depth>=2).length;
    if(forks<minimumForks[index])continue;
    const keys=new Map(), doors=new Map();
    let valid=true;
    const doorSlots=requiredKeys===3?[.46,.84]:requiredKeys===1?[.76]:[];
    for(const [i,fraction] of doorSlots.entries()){
      const door=Math.floor((trunk.length-1)*fraction);
      const previous=i===0?0:Math.floor((trunk.length-1)*doorSlots[i-1]);
      const choices=branches.filter(branch=>branch.at>previous&&branch.at<door-1&&branch.depth>=(stage===6?1:2));
      if(!choices.length){valid=false;break;}
      const sorted=choices.sort((a,b)=>stage===6?a.at+a.depth-b.at-b.depth:b.depth-a.depth||a.at-b.at);
      const key=sorted[0];
      if(stage===6&&key.at+key.depth>12){valid=false;break;}
      keys.set(key.cell,1<<i);doors.set(edgeId(trunk[door],trunk[door+1]),1<<i);
    }
    if(!valid)continue;
    const maze={size,edges,end,keys,doors,fog,requiredKeys,forks};
    const route=findRoute(maze);
    const par=(route?.length??1)-1;
    if(par!==minimumMoves[index])continue;
    const bonus=stage>=8&&stage%2===0
      ? (branches.find(b=>b.depth>=2&&!keys.has(b.cell))?.cell??null):null;
    const newRule=[6,11,16].includes(stage);
    const seconds=Math.ceil(par*(stage<6?1.05:stage<11?1.1:1.18)+ (newRule?18:10)-(stage%5===0?3:0));
    return {...maze,par,seconds,bonus};
  }
  throw new Error('No verified layout for stage '+stage);
}
