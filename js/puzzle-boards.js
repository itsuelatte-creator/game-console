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
  const separation=3+Math.floor((stage-1)/5);
  const points=[], edges=[], route=[];
  function point(x,y){points.push({x,y});return points.length-1;}
  function visit(node){if(route.length)edges.push([route.at(-1),node]);route.push(node);}
  visit(point(0,0));
  for(let i=1;i<=separation;i++){
    const x=i*2, sign=pick(2)?-1:1, height=1+pick(2)*.45;
    const hub=point(x,0);
    visit(hub);
    visit(point(x-.65,sign*height));
    if(stage>=6&&pick(2))visit(point(x,sign*(height+.55)));
    visit(point(x+.65,sign*height));visit(hub);
    if(stage>=11&&pick(2)){
      visit(point(x-.55,-sign*height));visit(point(x+.55,-sign*height));visit(hub);
    }
  }
  visit(point((separation+1)*2,0));
  const extent=(separation+1)*2;
  const mode=(stage-1)%4;
  const shaped=points.map(({x,y})=>{
    if(mode===1)return {x,y:y+1.5*Math.sin(x/extent*Math.PI)};
    if(mode===2)return {x:x+y*.3,y:y+x/extent*2.4};
    if(mode===3)return {x,y:y+1.05*Math.sin(x/extent*2*Math.PI)};
    return {x,y};
  });
  return {points:shaped,edges,route};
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
