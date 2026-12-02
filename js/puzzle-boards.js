export function randomFor(seed) {
  let value=seed>>>0;
  return n=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return Math.floor(value/4294967296*n);};
}
function shuffle(items,pick){
  for(let i=items.length-1;i>0;i--){const j=pick(i+1);[items[i],items[j]]=[items[j],items[i]];}
  return items;
}
const box=(r,c)=>3*Math.floor(r/3)+Math.floor(c/3);
export function sudokuSolutions(cells,limit=2){
  const rows=Array(9).fill(0),cols=rows.slice(),boxes=rows.slice();
  const grid=cells.slice();
  for(let i=0;i<81;i++)if(grid[i]){
    const r=Math.floor(i/9),c=i%9,b=box(r,c),bit=1<<grid[i];
    if((rows[r]|cols[c]|boxes[b])&bit)return 0;
    rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;
  }
  let count=0;
  function search(){
    let best=-1, choices=[], bestCount=10;
    for(let i=0;i<81;i++)if(!grid[i]){
      const r=Math.floor(i/9),c=i%9, used=rows[r]|cols[c]|boxes[box(r,c)];
      const available=[];
      for(let n=1;n<=9;n++)if(!(used&(1<<n)))available.push(n);
      if(!available.length)return;
      if(available.length<bestCount){best=i;choices=available;bestCount=available.length;if(bestCount===1)break;}
    }
    if(best<0){count++;return;}
    const r=Math.floor(best/9),c=best%9,b=box(r,c);
    for(const n of choices){
      const bit=1<<n;
      grid[best]=n;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;
      search();
      grid[best]=0;rows[r]^=bit;cols[c]^=bit;boxes[b]^=bit;
      if(count>=limit)return;
    }
  }
  search();return count;
}
export function makeSudoku(stage){
  const pick=randomFor(Math.imul(stage,0x9e3779b1));
  const indices=()=>shuffle([0,1,2],pick).flatMap(group=>shuffle([0,1,2],pick).map(i=>3*group+i));
  const rows=indices(),cols=indices(),digits=shuffle([1,2,3,4,5,6,7,8,9],pick);
  const solution=rows.flatMap(r=>cols.map(c=>digits[(r*3+Math.floor(r/3)+c)%9]));
  const cells=solution.slice();
  const target=46-Math.floor((stage-1)*.9);
  let clues=81;
  for(const index of shuffle(Array.from({length:81},(_,i)=>i),pick)){
    cells[index]=0;
    if(sudokuSolutions(cells)===1)clues--;
    else cells[index]=solution[index];
    if(clues===target)break;
  }
  return {cells,solution};
}

export function makeStroke(stage){
  const pick=randomFor(Math.imul(stage,0x85ebca6b));
  const rest=stage%4===0, boss=stage%10===0, intro=[31,41,46,51].includes(stage);
  const points=[], route=[];
  const add=(x,y)=>{points.push({x,y});return points.length-1;};
  let title="";
  if(stage<=5){
    const labels=["삼각돛","다이아몬드","초승별","오각별","육각 등불"];
    const n=[4,4,5,5,6][stage-1], stride=stage===4?2:1;
    title=labels[stage-1];
    for(let i=0;i<n;i++){
      const angle=2*Math.PI*i/n-Math.PI/2;
      const radius=stage===3&&i%2?.69:1;
      add(Math.cos(angle)*radius,Math.sin(angle)*radius);
    }
    for(let i=0;i<=n;i++)route.push(i*stride%n);
  }else{
    const n=stage<=15?(boss?8:rest?6:7):stage<=30?(boss?12:rest?8:10):
      stage<=50?(intro?8:boss?14:rest?9:11):(boss?19:rest?15:16);
    const motif=(stage-6)%6;
    const labels=["북두칠성","오리온","카시오페이아","백조","나선 은하","독수리"];
    title=labels[motif]+" "+String(stage).padStart(2,"0");
    const hubs=Math.floor((n-2)/3);
    route.push(add(0,0));
    for(let i=1;i<=hubs;i++){
      const x=i*2, sign=(i+motif)%2?-1:1;
      const y=motif===1?0:motif===2?Math.sin(i*2.1)*.65:
        motif===3?Math.sin(i*.9):motif===4?Math.sin(i*1.8)*.85:Math.sin(i*1.2)*.48;
      const hub=add(x,y);
      route.push(hub,add(x-.65,y+sign*(1+pick(3)*.12)),add(x+.65,y+sign*1.15),hub);
    }
    while(points.length<n){
      const j=points.length-hubs*3;
      route.push(add(hubs*2+j*.8,(j%2?1:-1)*(.25+motif*.14)));
    }
    if(stage>=16&&stage%3===1)route.push(route[0]);
  }
  const steps=route.slice(1).map((to,index)=>({from:route[index],to}));
  const rules=new Map();
  const repeated=new Set();
  const key=(a,b)=>a<b?a+":"+b:b+":"+a;
  if(stage>=41&&(stage<46||stage>=51)){
    const edge=steps[0];
    steps.unshift({from:edge.to,to:edge.from});
    repeated.add(key(edge.from,edge.to));
  }
  for(const {from,to} of steps){
    const id=key(from,to);
    const rule=rules.get(id)??{from,to,uses:0,directed:false};
    rule.uses++;
    rules.set(id,rule);
  }
  const edges=[...rules.values()];
  if(stage>=31&&(stage<41||stage>=51)){
    for(const rule of edges.filter(rule=>!repeated.has(key(rule.from,rule.to))).slice(1,stage>=51?4:2))rule.directed=true;
  }
  const checkpoints=stage>=46 ? [...new Set(steps.slice(2).filter((_,i)=>i%4===0).map(step=>step.to))].slice(0,stage>=51?3:2) : [];
  // Order checkpoints by their first appearance in the verified route.
  const solved=[steps[0].from,...steps.map(step=>step.to)];
  checkpoints.sort((a,b)=>solved.indexOf(a)-solved.indexOf(b));
  return {points,edges,route:solved,required:steps.length,checkpoints,
    start:stage<=15?solved[0]:null,title:(boss?"보스 · ":rest?"휴식 · ":"")+title};
}


export function makeBlankPath(stage){
  const size=4+Math.floor((stage-1)/5),pick=randomFor(Math.imul(stage,0xc2b2ae35));
  let trail=Array.from({length:size*size},(_,i)=>{
    const row=Math.floor(i/size);
    return row*size+(row%2?size-1-i%size:i%size);
  });
  for(let count=0;count<size*size*3;count++){
    if(pick(2))trail.reverse();
    const cell=trail[0],col=cell%size;
    const choices=[cell>=size?cell-size:-1,cell+size<size*size?cell+size:-1,col?cell-1:-1,col<size-1?cell+1:-1]
      .filter(next=>next>=0&&next!==trail[1]);
    if(!choices.length)continue;
    const index=trail.indexOf(choices[pick(choices.length)]);
    trail=trail.slice(0,index).reverse().concat(trail.slice(index));
  }
  const length=Math.min(trail.length,9+stage*2+pick(Math.min(4,stage)));
  const offset=pick(trail.length-length+1);
  return {size,trail:trail.slice(offset,offset+length)};
}
