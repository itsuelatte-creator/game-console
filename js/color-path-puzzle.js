export function neighbors(cell, size) {
  return [cell >= size && cell - size, cell < size*(size-1) && cell + size,
    cell % size !== 0 && cell - 1, cell % size !== size-1 && cell + 1].filter(Number.isInteger);
}

export function createColorPathPuzzle(stage) {
  const size = Math.min(8, 4 + Math.floor((stage-1)/3));
  const colorCount = Math.min(7, 3 + Math.floor((stage-1)/3));
  let seed = Math.imul(stage, 0x9e3779b1) >>> 0;
  const pick = limit => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return Math.floor(seed/4294967296*limit);
  };
  let trail = Array.from({length:size*size},(_,i)=>{
    const row=Math.floor(i/size), col=i%size;
    return row*size+(row%2?size-1-col:col);
  });
  // Rewire either end while keeping every cell in one continuous path.
  for(let i=0;i<size*size*4;i++){
    if(pick(2))trail.reverse();
    const choices=neighbors(trail[0],size).filter(cell=>cell!==trail[1]);
    if(!choices.length)continue;
    const index=trail.indexOf(choices[pick(choices.length)]);
    trail=trail.slice(0,index).reverse().concat(trail.slice(index));
  }
  const openCount = stage <= 2 ? 9 + stage * 2 : Math.min(trail.length, 13 + stage * 3);
  const crop = pick(trail.length-openCount+1);
  trail=trail.slice(crop,crop+openCount);
  const solution=[];
  for(let color=0, offset=0;color<colorCount;color++){
    const groups=colorCount-color;
    const remaining=trail.length-offset;
    const ideal=Math.floor(remaining/groups);
    const length=groups===1?remaining:Math.min(remaining-3*(groups-1),Math.max(3,ideal-1+pick(3)));
    const path=trail.slice(offset,offset+length);
    if(pick(2))path.reverse();
    solution.push(path);
    offset+=length;
  }
  return {size,solution,openCells:trail};
}

export function extendColorPath(paths, active, cell, size) {
  const path=paths[active];
  const index=path.indexOf(cell);
  if(index>=0 && index<path.length-1){path.splice(index+1);return true;}
  if(index>=0||!neighbors(path.at(-1),size).includes(cell)||paths.some(other=>other.includes(cell)))return false;
  path.push(cell);return true;
}

export function colorPathHint(paths, solution) {
  for(let color=0;color<paths.length;color++){
    const path=paths[color];
    const divergence=path.findIndex((cell,index)=>cell!==solution[color][index]);
    if(divergence>0)return {color,cell:path[divergence-1],rewind:true};
  }
  for(let color=0;color<paths.length;color++){
    const cell=solution[color][paths[color].length];
    if(cell!==undefined)return {color,cell,rewind:false};
  }
  return null;
}
