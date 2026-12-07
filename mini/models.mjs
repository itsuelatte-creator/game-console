export const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
export const randInt = (n, random = Math.random) => Math.floor(random()*n);
export function shuffled(values,random=Math.random) {
  const result=[...values];
  for(let i=result.length-1;i>0;i--){const j=randInt(i+1,random);[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
export function seeded(seed) {
  let state=seed>>>0;
  return () => { state=(Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296; };
}

export function moveMerge(board,direction) {
  const out=board.slice(), combined=[];
  let gain=0;
  for(let line=0;line<4;line++){
    const spots=Array.from({length:4},(_,i)=>direction==="left"?line*4+i:direction==="right"?line*4+3-i:direction==="up"?i*4+line:(3-i)*4+line);
    const nonzero=spots.map(i=>board[i]).filter(Boolean);
    const values=[];
    for(let i=0;i<nonzero.length;i++){
      if(nonzero[i]===nonzero[i+1]) {
        const value=2*nonzero[i]; combined.push(spots[values.length]); values.push(value);gain+=value;i++;
      } else values.push(nonzero[i]);
    }
    spots.forEach((spot,i)=>{out[spot]=values[i]??0;});
  }
  return { board:out,gain,combined,changed:out.some((value,i)=>value!==board[i]) };
}
export function spawnMerge(board,random=Math.random) {
  const free=board.flatMap((value,i)=>value?[]:[i]);
  if(!free.length)return board.slice();
  const next=board.slice(); next[free[randInt(free.length,random)]]=random()<.9?2:4; return next;
}
export const mergeMoves = board => ["up","down","left","right"].some(dir=>moveMerge(board,dir).changed);

export const laserDirections=[[1,0],[0,1],[-1,0],[0,-1]];
export function traceLaser(level,phase=0) {
  let {x,y,d}=level.source, color="white";
  const seen=new Set(), lit=new Set(), points=[[x,y,color]];
  const blocked=new Set(level.walls.map(([a,b])=>a+","+b));
  for(const gate of level.gates??[]){
    const [gx,gy]=gate[phase%gate.length];blocked.add(gx+","+gy);
  }
  for(let i=0;i<192;i++){
    const [dx,dy]=laserDirections[d]; x+=dx;y+=dy;
    points.push([x,y,color]);
    if(x<0||y<0||x>=level.size||y>=level.size||blocked.has(x+","+y)) break;
    const key=[x,y,d,color].join(",");
    if(seen.has(key))break;
    seen.add(key);
    const filter=level.filters.find(v=>v.x===x&&v.y===y);
    if(filter)color=filter.color;
    level.targets.forEach((target,index)=>{if(target.x===x&&target.y===y&&(!target.color||target.color===color))lit.add(index);});
    const mirror=level.mirrors.find(v=>v.x===x&&v.y===y);
    if(mirror) d=mirror.slash?[3,2,1,0][d]:[1,0,3,2][d];
  }
  return {points,lit,won:lit.size===level.targets.length};
}
export function buildLaser(stage) {
  const variant=(stage-1)%4, flip=Math.floor((stage-1)/4)%2;
  const source={x:0,y:5,d:0}, mirrors=[], filters=[], targets=[], walls=[[1,1],[7,6]], gates=[];
  if(variant===0){
    mirrors.push({x:3,y:5,slash:false,answer:[3,5,true]});
    targets.push({x:3,y:1});
  } else if(variant===1) {
    mirrors.push({x:3,y:5,slash:true,answer:[3,5,true]},{x:3,y:2,slash:false,answer:[3,2,true]});
    targets.push({x:7,y:2});
  } else if(variant===2) {
    mirrors.push({x:2,y:6,slash:true,answer:[2,5,true],slots:[[2,6],[2,5],[2,4]]},{x:2,y:2,slash:false,answer:[2,2,true]});
    filters.push({x:4,y:2,color:"mint"});
    targets.push({x:5,y:2,color:"mint"},{x:7,y:2,color:"mint"});
  } else {
    mirrors.push({x:2,y:5,slash:false,answer:[2,5,true]},{x:2,y:2,slash:false,answer:[2,2,true]},
      {x:6,y:2,slash:true,answer:[6,2,false]});
    filters.push({x:4,y:2,color:"rose"});
    targets.push({x:5,y:2,color:"rose"},{x:6,y:6,color:"rose"});
    gates.push([[1,5],[1,4],[1,3]]);
  }
  if(stage>=5&&variant!==3)gates.push([[1,5],[1,4],[1,3]]);
  if(flip){
    const transform=([x,y])=>[7-x,y];
    source.x=7;source.d=2;
    for(const mirror of mirrors){ [mirror.x,mirror.y]=transform([mirror.x,mirror.y]);mirror.slash=!mirror.slash;mirror.answer=[7-mirror.answer[0],mirror.answer[1],!mirror.answer[2]];if(mirror.slots)mirror.slots=mirror.slots.map(transform); }
    for(const entry of [...targets,...filters]) entry.x=7-entry.x;
    for(let i=0;i<walls.length;i++)walls[i]=transform(walls[i]);
    for(let i=0;i<gates.length;i++)gates[i]=gates[i].map(transform);
  }
  const par=mirrors.filter(m=>m.x!==m.answer[0]||m.y!==m.answer[1]).length+mirrors.filter(m=>m.slash!==m.answer[2]).length;
  return {size:8,source,mirrors,targets,filters,walls,gates,par,limit:stage<4?12:9+par};
}

export function pairOpen(tile, tiles) {
  if(tile.gone)return false;
  const others = tiles.filter(v=>!v.gone&&v!==tile);
  if(others.some(v=>v.z>tile.z&&v.x===tile.x&&v.y===tile.y))return false;
  return !others.some(v=>v.z===tile.z&&v.y===tile.y&&v.x===tile.x-1)
    || !others.some(v=>v.z===tile.z&&v.y===tile.y&&v.x===tile.x+1);
}
export function assignPairs(tiles,types,random=Math.random) {
  const copy=tiles.filter(v=>!v.gone).map(v=>({...v}));
  const solution=[];
  for(let index=0;index<copy.length/2;index++){
    const [a,b]=shuffled(copy.filter(v=>pairOpen(v,copy)),random).sort((a,b)=>b.z-a.z);
    if(!a||!b)throw new Error("No pair available");
    const icon=index%types;a.gone=b.gone=true;
    solution.push([a.id,b.id,icon]);
  }
  return solution;
}
export function buildPairs(stage,random=Math.random) {
  const columns=stage===1?4:6, rows=stage<3?3:4, tiles=[];
  const add=(x,y,z)=>tiles.push({x,y,z,id:tiles.length,gone:false,icon:0});
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)add(x,y,0);
  if(stage>=2)for(let y=1;y<=Math.min(2,rows-1);y++)for(let x=1;x<=4;x++)add(x,y,1);
  if(stage>=4)for(let y=1;y<=2;y++)for(let x=2;x<=3;x++)add(x,y,2);
  const solution=assignPairs(tiles,Math.min(12,4+stage),random);
  for(const [a,b,icon] of solution)tiles[a].icon=tiles[b].icon=icon;
  return {columns,rows,tiles,solution};
}

export const neighbors = (cell, size) => [
  cell%size?cell-1:-1,(cell%size<size-1)?cell+1:-1,cell>=size?cell-size:-1,cell<size*(size-1)?cell+size:-1
].filter(cell=>cell>=0);
export function lightMasks(stage) {
  return Array.from({length:25},(_,i)=>{
    if(stage>=5&&[0,24].includes(i))return 0;
    const diagonal=stage>=4&&[6,12,18].includes(i);
    const cells=diagonal?[i,i-6,i-4,i+4,i+6]:[i,...neighbors(i,5)];
    return cells.reduce((mask,cell)=>mask^(1<<cell),0);
  });
}
function bits(n){let total=0;for(;n;n&=n-1)total++;return total;}
export function minimumLights(masks,board) {
  const available=masks.flatMap((mask,i)=>mask?[i]:[]);
  const half=Math.floor(available.length/2), tails=new Map();
  function enumerate(from,to,cb,idx=from,value=0,weight=0){
    if(idx===to){cb(value,weight);return;}
    enumerate(from,to,cb,idx+1,value,weight);
    enumerate(from,to,cb,idx+1,value^masks[available[idx]],weight+1);
  }
  enumerate(half,available.length,(v,w)=>{ if(w<(tails.get(v)??Infinity))tails.set(v,w); });
  let min=Infinity;
  enumerate(0,half,(v,w)=>{min=Math.min(min,w+(tails.get(board^v)??Infinity));});
  return min;
}
export function buildLights(stage) {
  const masks=lightMasks(stage), random=seeded(1404+stage);
  let initial=0;
  for(const i of shuffled(masks.flatMap((mask,i)=>mask?[i]:[]),random).slice(0,Math.min(12,stage+2)))initial^=masks[i];
  if(!initial)initial=masks.find(Boolean);
  return {masks,initial,par:minimumLights(masks,initial)};
}
export function buildMaze(stage,size=Math.min(10,4+stage),seed=stage*28127) {
  const random=seeded(seed);
  const parent=Array(size*size).fill(-2), edges=Array.from({length:size*size},()=>[]);
  parent[0]=-1;
  function carve(cell){
    for(const next of shuffled(neighbors(cell,size),random)){
      if(parent[next]!==-2)continue;
      parent[next]=cell;edges[cell].push(next);edges[next].push(cell);carve(next);
    }
  }
  carve(0);
  const end=edges.length-1,path=[];
  for(let cell=end;cell!==0;cell=parent[cell])path.push(cell);
  path.reverse();
  const gates=new Set(stage>=3?path.filter((_,i)=>i%5===2).map(to=>to+":"+parent[to]):[]);
  return {size,edges,par:path.length,gates,end,path};
}
export const mazeCanMove=(maze,from,to)=>maze.edges[from]?.includes(to)&&!maze.gates.has(from+":"+to);
export const duelResult=(player,opponent)=>(3+player-opponent)%3;
export function reactionGrade(ms) {
  return ms<210?"번개 반사신경":ms<290?"아케이드 고수":ms<420?"안정적인 조준수":"여유로운 산책자";
}
export const kstDate = (date=new Date()) => new Date(date.getTime()+32400000).toISOString().slice(0,10);


export function reactionAverage(samples) {
  if (samples.length !== 5 || samples.some(value => !Number.isInteger(value) || value < 50 || value >= 5000)) return null;
  return Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length);
}
