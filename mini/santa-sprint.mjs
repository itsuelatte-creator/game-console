export const santaSprintRankingId = "christmas-santa-60s";
export const santaSprintSeconds = 60;
export const santaDropSeconds = Math.sqrt(2 * (247 - 96) / 650);
const speeds = [74, 96, 120, 148];
const bandSeconds = 15;
const gap = 205;
const firstRoof = 142;

export function santaSprintStage(elapsed) {
  return Math.min(speeds.length, Math.floor(Math.max(0,elapsed)/bandSeconds)+1);
}

export function santaSprintHouses(elapsed) {
  const stage = santaSprintStage(elapsed);
  const distance = speeds.slice(0,stage-1).reduce((sum,speed)=>sum+speed*bandSeconds,0)
    + (elapsed-(stage-1)*bandSeconds)*speeds[stage-1];
  const first = Math.max(0,Math.ceil((distance-firstRoof-100)/gap));
  const houses = [];
  for (let id=first; firstRoof+id*gap-distance<=460; id++) {
    houses.push({id,x:firstRoof+id*gap-distance});
  }
  return houses;
}

