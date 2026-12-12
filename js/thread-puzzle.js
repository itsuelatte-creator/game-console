const key = pins => pins.join(",");

export function intersections(pins, holes) {
  let count = 0;
  const crossed = new Set();
  const within = (point, start, end) => (point - start + holes) % holes < (end - start + holes) % holes;
  for (let a = 0; a < pins.length; a += 2) {
    for (let b = a + 2; b < pins.length; b += 2) {
      if (within(pins[b], pins[a], pins[a+1]) !== within(pins[b+1], pins[a], pins[a+1])) {
        count++;
        crossed.add(a/2);
        crossed.add(b/2);
      }
    }
  }
  return { count, crossed };
}

export function createPuzzle(stage) {
  let seed = (Math.imul(stage, 2654435761) ^ 0x7511f3) >>> 0;
  function random(limit) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/4294967296*limit);
  }
  const ropes=3+Math.floor((stage-1)/3);
  const holes=ropes*2+(stage>=13?2:4);
  const pinCount=ropes*2;
  const offset=random(holes);
  const pins=[0,pinCount,...Array.from({length:pinCount-2},(_,i)=>i+1)]
    .map(hole=>(hole+offset)%holes);
  const hints=new Map();
  const visited=new Set([key(pins)]);
  const steps=stage===1?1:4+Math.floor(stage*.84);
  for(let step=0;step<steps;step++) {
    const options=[];
    const empty=Array.from({length:holes},(_,i)=>i).filter(hole=>!pins.includes(hole));
    for(let pin=0;pin<pinCount;pin++)for(const hole of empty){
      const next=pins.slice();next[pin]=hole;
      const count=intersections(next,holes).count;
      if(!visited.has(key(next))&&count)options.push({pin,hole,count});
    }
    if(!options.length)break;
    options.sort((a,b)=>b.count-a.count);
    const {pin,hole}=options[random(Math.min(options.length,Math.max(1,Math.floor(options.length*.13))))];
    const previous=pins[pin];pins[pin]=hole;
    hints.set(key(pins),{pin,hole:previous});visited.add(key(pins));
  }
  return { holes,pins,hints,goal:hints.size };
}

export function suggestedMove(pins,puzzle,history) {
  const verified=puzzle.hints.get(key(pins));
  if(verified)return verified;
  const last=history.at(-1);
  if(!last)return null;
  const pin=pins.findIndex((hole,i)=>hole!==last[i]);
  return pin<0?null:{pin,hole:last[pin]};
}
