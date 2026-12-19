const W = 420, H = 520;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const random = (low, high) => low + Math.random() * (high - low);
const pick = items => items[Math.floor(Math.random() * items.length)];
const choice = (size, except) => pick(Array.from({length:size}, (_, i) => i).filter(i => i !== except));

export const towerScoreBase = 10000000000;
export const towerFinishScoreMinimum = 100000001;
export const towerFinishScore = seconds => towerScoreBase - Math.floor(seconds*100);
export const poseTimeBase = 10000000;
export const freezeTimeRankingId = "freeze-santa-time";
export const freezeTimeScore = (stage,seconds) => stage ? stage*poseTimeBase+Math.max(1,poseTimeBase-1-Math.floor(seconds*100)) : 0;
export const poseMatchBase = 10000;
export const deliveryGravity = 480;
export const towerGravity = 1060;
export const towerJumpSpeed = 565;
export const deliverySpeed = (length,seconds) => clamp(265 + length / Math.max(.05,seconds) * .42,280,735);
export const snowLanes = 6;
export const snowWaveInterval = stage => Math.max(.8, 1.48 - stage * .055);
export const snowSafeLane = previous => pick([previous - 1, previous, previous + 1].filter(lane => lane >= 0 && lane < snowLanes));

export function winterTime(seconds) {
  const ticks = Math.floor(Math.max(0, seconds) * 100);
  return String(Math.floor(ticks / 6000)).padStart(2, "0") + ":" +
    (ticks % 6000 / 100).toFixed(2).padStart(5, "0");
}

export function poseInterval(stage) {
  return [1, .93, .86, .79, .72, .65, .58, .51, .45, .4][stage - 1] ??
    Math.max(.25, .4 - (stage - 10) * .018);
}

export function poseScore(cleared, matches, seconds) {
  return (cleared * poseMatchBase + Math.min(matches, poseMatchBase - 1)) * poseTimeBase +
    Math.max(1, poseTimeBase - Math.round(seconds * 100) - 1);
}

function drawBox(ctx, x, y, w, h, color, radius = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function dot(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function icon(ctx, value, x, y, size) {
  ctx.font = size + "px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

const skies = [
  ["#101638", "#453564"], ["#241848", "#4f4371"],
  ["#08182f", "#244964"], ["#0c2441", "#26776e"]
];
function winterSky(ctx, time, zone = 0, village = true, moon = true) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  skies[zone].forEach((color, i) => sky.addColorStop(i, color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (moon) {
    dot(ctx, W - 62, 60, 25, "#fff1c5");
    dot(ctx, W - 50, 53, 23, skies[zone][0]);
  }
  for (let i = 0; i < 46; i++) {
    const x = (37 + i * 97 + Math.sin(i + time * .7) * 9) % W;
    const y = (24 + i * 53 + time * (10 + i % 13)) % H;
    dot(ctx, x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? "#ffe8b5" : "#d8effbb0");
  }
  if (!village) return;
  drawBox(ctx, 0, H - 24, W, 24, "#cedcf1");
  for (let i = 0; i < 6; i++) icon(ctx, "🌲", 25 + i * 78, H - 35, 28 + i % 2 * 14);
}

function winterCanvas(ui, label) {
  const canvas = ui.node("canvas", "", "winter-canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  ui.board.className = "mini-board winter-board";
  ui.board.append(canvas);
  return [canvas, canvas.getContext("2d")];
}

function gameLoop(ui, update) {
  const started = performance.now();
  let previous = started;
  ui.loop(now => {
    const dt = clamp((now - previous) / 1000, 0, .045);
    previous = now;
    update(dt, (now - started) / 1000);
  });
}

function point(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {x:(event.clientX - rect.left) * W / rect.width, y:(event.clientY - rect.top) * H / rect.height};
}

const launch = {x:48, y:466};
export function deliveryTargets(stage, rng = Math.random) {
  const count = Math.min(8, stage + 1);
  return Array.from({length:count}, (_, i) => {
    const column = i % 4;
    return {
      x:(stage === 1 ? 190 + i * 144 : 107 + column * 87) + (stage > 3 ? (rng() - .5) * 18 : 0),
      y:stage < 3 ? 380 - i * 27 : 386 - Math.floor(i / 4) * 120 - (column % 2) * 34 - (stage > 3 ? rng() * 22 : 0),
      width:Math.max(18, 44 - stage * 4 + (stage > 4 ? Math.round(rng() * 9) : 0)),
      delivered:false
    };
  });
}

export function giftDelivery(ui) {
  const [canvas, ctx] = winterCanvas(ui, "산타와 선물을 배달할 집");
  let stage = 1, deliveries = 0, houses = deliveryTargets(stage), gifts = [], aiming, transition = 0;
  canvas.addEventListener("pointerdown", event => {
    const start = point(canvas,event);
    if (!event.isPrimary || event.button !== 0 || transition > 0 ||
      Math.hypot(start.x-launch.x,start.y-launch.y) > 44) return;
    aiming = { ...start, id:event.pointerId, time:event.timeStamp };
    canvas.setPointerCapture(event.pointerId);
  }, {signal:ui.signal});
  canvas.addEventListener("pointerup", event => {
    if (aiming?.id !== event.pointerId) return;
    const start = aiming;
    aiming = null;
    const end = point(canvas,event);
    const dx = end.x-start.x, dy = end.y-start.y;
    const length = Math.hypot(dx,dy);
    if (transition > 0 || length < 12 || dy >= 0) return;
    const speed = deliverySpeed(length,(event.timeStamp-start.time)/1000);
    gifts.push({...launch,vx:dx/length*speed,vy:dy/length*speed,age:0});
  }, {signal:ui.signal});
  canvas.addEventListener("lostpointercapture", () => { aiming = null; }, {signal:ui.signal});
  ui.message("산타의 선물상자를 위쪽으로 드래그하고 놓으세요.");
  gameLoop(ui, (dt, time) => {
    const left = Math.max(0, 60 - time);
    if (left === 0) { ui.end(deliveries, stage + "단계 · " + deliveries + "집 배송"); return; }
    if (transition > 0) {
      transition -= dt;
      if (transition <= 0) {
        houses = deliveryTargets(++stage);
        gifts = [];
        ui.message("새 마을에 선물을 배달하세요.");
      }
    }
    gifts = gifts.filter(gift => {
      const oldX = gift.x, oldY = gift.y;
      gift.x += gift.vx * dt;
      gift.y += gift.vy * dt + deliveryGravity * dt * dt / 2;
      gift.vy += deliveryGravity * dt;
      gift.age += dt;
      const hit = transition <= 0 && gift.vy > 0 && houses.find(house => {
        if (house.delivered || oldY > house.y || gift.y < house.y) return false;
        const x = oldX + (gift.x - oldX) * (house.y - oldY) / (gift.y - oldY);
        return Math.abs(x - house.x) <= house.width / 2;
      });
      if (hit) {
        hit.delivered = true;
        deliveries++;
        ui.pulse(760);
        if (houses.every(house => house.delivered)) {
          transition = .55;
          ui.message("🎉 배송 완료!");
        }
      }
      return !hit && gift.y < H + 15 && gift.x < W + 18 && gift.x > -18 && gift.age < 4;
    });
    ui.hud(["남은 시간", Math.ceil(left) + "초"], ["배송 성공", deliveries], ["단계", stage]);
    stormScenery(ctx,time,false);
    for (const house of houses) {
      const width = stage < 3 ? 84 : 70;
      const {x,y} = house;
      drawBox(ctx,x-width/2,y+18,width,39,"#805038",6);
      for(let row=0;row<4;row++) drawBox(ctx,x-width/2,y+21+row*9,width,2,"#bd825c80");
      ctx.fillStyle="#70404a"; ctx.beginPath();
      ctx.moveTo(x-width*.58,y+23); ctx.lineTo(x,y+1); ctx.lineTo(x+width*.58,y+23); ctx.fill();
      ctx.strokeStyle="#e6f6ff"; ctx.lineWidth=6; ctx.lineCap="round"; ctx.beginPath();
      ctx.moveTo(x-width*.53,y+21); ctx.lineTo(x,y+2); ctx.lineTo(x+width*.53,y+21); ctx.stroke();
      drawBox(ctx,x-house.width/2,y,house.width,12,"#9f6453",3);
      drawBox(ctx,x-house.width/2-2,y-3,house.width+4,6,house.delivered ? "#a7efbe" : "#eefaff",3);
      drawBox(ctx,x-width*.29,y+30,17,14,house.delivered ? "#fff199" : "#e9a35e",2);
      drawBox(ctx,x+width*.1,y+29,14,28,"#63382c",3);
      if (house.delivered) icon(ctx,"✅",x,y-17,17);
    }
    for (const gift of gifts) {
      dot(ctx, gift.x - 10, gift.y + 5, 3, "#ffdf8a");
      dot(ctx, gift.x - 17, gift.y + 9, 1.5, "#fff6bd");
      icon(ctx, "🎁", gift.x, gift.y, 20);
    }
    paintPose(ctx,poses[1],launch.x-15,launch.y+16,.63,false);
    icon(ctx,"🎁",launch.x,launch.y,aiming ? 26 : 23);
  });
}

export function towerPlatforms() {
  return Array.from({length:100}, (_, i) => {
    const floor = i + 1, band = Math.floor(i / 10);
    const checkpoint = floor === 1 || floor % 10 === 0;
    return {
      x:W/2, y:-i*94, width:checkpoint ? 126 : Math.max(76,134-band*6),
      ax:floor === 1 ? 0 : 54 + band*5,
      ay:!checkpoint && floor % 4 === 0 ? 8 + band : 0,
      rate:(random(1.35,2.05) + band*.14) * (!checkpoint && Math.random()<.24 ? 1.48 : 1),
      phase:random(0,Math.PI*2), checkpoint, floor
    };
  });
}

function platformPosition(platform, time) {
  const sway = Math.sin(time * platform.rate + platform.phase);
  return {x:platform.x + platform.ax * sway, y:platform.y + platform.ay * sway};
}

export function santaTower(ui) {
  const [canvas, ctx] = winterCanvas(ui, "산타의 100층 점프 발판");
  const platforms = towerPlatforms();
  let x = W / 2, y = 0, speed = 0, camera = -H + 50, highest = 1, standing = 1;
  const startedAt = performance.now();
  let finishTime, stageStarted = 0, boostUntil = 0, ride;
  const collected = new Set();
  const items = new Map();
  for (let floor=3;floor<100;floor+=4.5) {
    const slot=Math.floor(floor);
    items.set(slot%10===0?slot+1:slot, slot%3===1?"rocket":"boots");
  }
  const banner=ui.node("div","","storm-stage-banner");
  banner.setAttribute("role","status");
  ui.board.className+=" tower-stage-board";
  ui.board.append(banner);
  const stageOf = floor => Math.min(10, Math.floor(floor / 10) + 1);
  function reachedFloor(floor,time) {
    const oldStage = stageOf(highest);
    highest = Math.max(highest,floor);
    if (stageOf(highest) !== oldStage) {
      stageStarted = time;
      banner.textContent=stageOf(highest)+"단계!";
      banner.getAnimations?.().forEach(animation=>animation.cancel());
      banner.animate?.([{opacity:0},{opacity:1,offset:.22},{opacity:1,offset:.75},{opacity:0}],1200);
    }
    const item = items.get(floor);
    if (!item || collected.has(floor)) return;
    collected.add(floor);
    ui.pulse(740);
    if (item === "boots") {
      boostUntil = time + 10;
      ui.message("👢 10초 동안 더 높이 점프합니다!");
    } else {
      ride = {from:y, floor:Math.min(100,floor+12), until:time+1};
      ui.message("🚀 로켓으로 12층 상승!");
    }
  }
  function fail(reason) {
    ui.end(0, stageOf(highest) + "단계 · " + highest + "층 · " + reason);
  }
  function jump() {
    if (standing && !ride && finishTime === undefined) {
      standing = 0;
      speed = -towerJumpSpeed * ((performance.now()-startedAt)/1000 < boostUntil ? 1.23 : 1);
      ui.pulse(460);
    }
  }
  canvas.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.button === 0) jump();
  }, {signal:ui.signal});
  ui.control("점프 🥾",jump);
  window.addEventListener("keydown", event => {
    if (event.target.closest?.("button") && event.code === "Space") return;
    if (!["ArrowUp","Space"].includes(event.code)) return;
    event.preventDefault();
    if (!event.repeat) jump();
  }, {signal:ui.signal});
  ui.message("화면을 터치해 점프하세요. 10층마다 제한시간이 새로 시작돼요.");
  gameLoop(ui, (dt, time) => {
    if (finishTime !== undefined) {
      winterSky(ctx,time,3,false);
      icon(ctx,"🦌🛷",W/2,H*.58,60);
      const age = time - finishTime;
      for (let i = 0; i < 28; i++) {
        const angle = i * Math.PI / 14;
        const spread = age * (90 + i % 5 * 29);
        dot(ctx,W/2 + Math.cos(angle)*spread,H*.37 + Math.sin(angle)*spread,3,i%2 ? "#ffe4a2" : "#a9ffdd");
      }
      if (age >= 1.25) ui.end(towerFinishScore(finishTime), "100층 도착 · " + winterTime(finishTime));
      return;
    }
    const stage = stageOf(highest);
    const remaining = Math.max(0,45-(stage-1)*2-(time-stageStarted));
    if (!remaining) { fail("시간 초과"); return; }
    if (ride) {
      const position = platformPosition(platforms[ride.floor-1],time);
      y = ride.from + (position.y-ride.from) * clamp(1-(ride.until-time),0,1);
      x += (position.x-x)*Math.min(1,dt*9);
      if (time >= ride.until) {
        standing = ride.floor;
        x = position.x;
        speed = 0;
        ride = undefined;
        reachedFloor(standing,time);
      }
    } else if (standing) {
      const platform = platforms[standing - 1], pos = platformPosition(platform, time);
      x = clamp(x + pos.x - platformPosition(platform, time - dt).x, 13, W - 13);
      if (Math.abs(x - pos.x) <= platform.width / 2 + 8) y = pos.y;
      else standing = 0;
    }
    if (!standing && !ride) {
      const before = y;
      speed += towerGravity * dt;
      y += speed * dt;
      if (speed >= 0) {
        for (let i = platforms.length - 1; i >= 0; i--) {
          const platform = platforms[i], pos = platformPosition(platform, time);
          if (before > platformPosition(platform, time - dt).y + 1 || y < pos.y || Math.abs(x - pos.x) > platform.width / 2 + 8) continue;
          y = pos.y;
          speed = 0;
          standing = platform.floor;
          reachedFloor(standing,time);
          break;
        }
      }
    }
    if (highest === 100) {
      finishTime = time;
      banner.textContent="100층!";
      banner.getAnimations?.().forEach(animation=>animation.cancel());
      banner.animate?.([{opacity:0,scale:.68},{opacity:1,scale:1.12,offset:.22},{opacity:1,scale:1}],1200);
      ui.message("🎆 루돌프와 썰매가 기다리는 100층에 도착했어요!");
      ui.hud(["경과 시간", winterTime(time)], ["현재 층", "100 / 100층"], ["단계","10 / 10"]);
      return;
    }
    if (y > 43) { fail("바닥으로 추락"); return; }
    camera += (Math.min(-H + 50, y - H * .48) - camera) * Math.min(1, dt * 7);
    stormScenery(ctx,time,false,false);

    for (const platform of platforms) {
      const pos = platformPosition(platform, time), py = pos.y - camera;
      if (py < -25 || py > H + 20) continue;
      drawTowerPlatform(ctx,pos.x,py,platform.width,platform.floor,time);
      if (platform.floor === 1) drawTowerCabin(ctx,pos.x,py);
      if (items.has(platform.floor) && !collected.has(platform.floor)) {
        ctx.save();
        ctx.shadowColor="#ffd465";
        ctx.shadowBlur=16;
        ctx.fillStyle="#fff5c9";
        icon(ctx,items.get(platform.floor)==="boots" ? "👢" : "🚀",pos.x,py-23,28);
        ctx.restore();
      }
      if (platform.floor === 100) icon(ctx, "🦌🛷", pos.x, py - 25, 28);
    }
    if (ride) icon(ctx,"🚀",x,y-camera-12,46);
    paintPose(ctx,poses[standing ? 0 : 2],x,y-camera-25,.63,false);
    const currentFloor = standing || platforms.findLast(platform => y <= platform.y)?.floor || 1;
    ui.hud(["경과 시간", winterTime(time)], ["현재 층", currentFloor + " / 100층"], ["단계",stage+" / 10"], ["남은 시간",Math.ceil(remaining)+"초"]);
  });
}

const towerLights = ["#ffe7a0","#e39aa5","#a2eaca","#a6d7ff"];

function drawTowerPlatform(ctx,x,y,width,floor,time) {
  const left=x-width/2;
  const edge=ctx.createLinearGradient(0,y,0,y+18);
  edge.addColorStop(0,"#d5f2ff");
  edge.addColorStop(.55,"#557a9b");
  edge.addColorStop(1,"#234466");
  drawBox(ctx,left,y-2,width,18,edge,8);
  ctx.fillStyle="#b5ecff";
  for(const part of [.14,.27,.79,.89]){
    const tip=left+width*part;
    ctx.beginPath();
    ctx.moveTo(tip-2,y+10);
    ctx.lineTo(tip,y+21+7*part);
    ctx.lineTo(tip+3,y+11);
    ctx.fill();
  }
  drawBox(ctx,left,y-3,width,8,"#e9f9ff",4);
  for(const [offset,scale] of [[.13,.28],[.39,.34],[.7,.19]]){
    drawBox(ctx,left+width*offset,y,width*scale,6,"#f5fcff",3);
  }
  ctx.save();
  for(let i=0;i<10;i++){
    const px=left+(i+.65)*width/10;
    ctx.globalAlpha=.68+.3*Math.sin(time*2.8+i+floor);
    ctx.shadowBlur=9;
    ctx.shadowColor=towerLights[i%4];
    dot(ctx,px,y+12+(i%2)*2,2.1,towerLights[i%4]);
  }
  ctx.restore();
  const badgeY=clamp(y-9,3,H-24);
  drawBox(ctx,W-50,badgeY,45,22,"#b7e4f6",6);
  drawBox(ctx,W-48,badgeY+2,41,18,"#315675",5);
  drawBox(ctx,W-47,badgeY,26,4,"#edfaff",2);
  ctx.fillStyle="#fff4d8";
  icon(ctx,floor+"층",W-27,badgeY+11,12);
}

function drawTowerCabin(ctx,x,y) {
  drawBox(ctx,x-34,y-44,68,42,"#885136",5);
  ctx.beginPath();
  ctx.moveTo(x-43,y-40);
  ctx.lineTo(x,y-79);
  ctx.lineTo(x+43,y-40);
  ctx.closePath();
  ctx.fillStyle="#794435";ctx.fill();
  ctx.strokeStyle="#ecf9ff";ctx.lineWidth=5;ctx.stroke();
  drawBox(ctx,x-9,y-30,18,28,"#4b2929",5);
  drawBox(ctx,x-26,y-32,13,15,"#ffd58b",3);
  drawBox(ctx,x+13,y-32,13,15,"#ffd58b",3);
  dot(ctx,x,y-54,7,"#3e9a65");
  dot(ctx,x,y-52,2,"#ff606b");
  ctx.fillStyle="#fff";
  icon(ctx,"🎄",x-42,y-12,23);
  icon(ctx,"🎄",x+42,y-12,23);
}

function stormScenery(ctx,time,centerTree=true,ground=true) {
  winterSky(ctx,time,2,false,false);
  ctx.save();
  ctx.shadowColor="#fff0ba"; ctx.shadowBlur=18;
  ctx.beginPath(); ctx.arc(358,60,24,.48,4.83);
  ctx.quadraticCurveTo(349,67,379,71);
  ctx.fillStyle="#fff0ba"; ctx.fill(); ctx.restore();
  for (const [x,y] of [[12,150],[406,110],[36,261]]) {
    ctx.fillStyle="#b0d4ee35"; ctx.beginPath();
    ctx.ellipse(x,y,62,12,0,0,Math.PI*2);
    ctx.ellipse(x-18,y-9,26,16,0,0,Math.PI*2); ctx.fill();
  }
  for (const group of [[[254,41],[277,61],[301,39],[289,81]],[[291,201],[320,185],[345,214],[366,195]]]) {
    ctx.strokeStyle="#a6d4fa70"; ctx.beginPath();
    group.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke(); group.forEach(([x,y])=>dot(ctx,x,y,1.8,"#d9f4ff"));
  }
  if (!ground) return;
  for (let i=0;i<11;i++) icon(ctx,"🌲",15+i*39,H-37,36+i%3*9);
  const snow=ctx.createLinearGradient(0,H-46,0,H);
  snow.addColorStop(0,"#9fc6e9"); snow.addColorStop(1,"#f1faff");
  ctx.fillStyle=snow; ctx.beginPath(); ctx.moveTo(0,H-31);
  ctx.bezierCurveTo(94,H-61,146,H-8,234,H-37);
  ctx.quadraticCurveTo(344,H-63,W,H-29);
  ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.fill();
  for (const [x,y,size] of [[48,H-54,65],[210,H-80,91],[371,H-56,67]]) {
    if (centerTree || x !== W/2) icon(ctx,"🎄",x,y,size);
  }
}
function stormBall(ctx,x,y,radius) {
  const trail=ctx.createLinearGradient(0,y-radius*4.5,0,y);
  trail.addColorStop(0,"#a4ddff00");
  trail.addColorStop(1,"#b9edffae");
  for(const offset of [-.5,-.18,.2,.46]){
    drawBox(ctx,x+radius*offset,y-radius*(4.1-Math.abs(offset)),radius*.16,radius*3.8,trail,radius*.08);
  }
  const ice=ctx.createRadialGradient(x-radius*.35,y-radius*.4,0,x,y,radius);
  ice.addColorStop(0,"#fff");
  ice.addColorStop(.64,"#def4ff");
  ice.addColorStop(1,"#82bbdb");
  ctx.save();
  ctx.shadowColor="#a4e4ff";ctx.shadowBlur=12;
  dot(ctx,x,y,radius,ice);
  ctx.shadowBlur=0;
  for(const [dx,dy,size] of [[-.36,-.36,.28],[.17,-.28,.31],[-.19,.21,.34],[.31,.26,.21]]){
    dot(ctx,x+dx*radius,y+dy*radius,radius*size,"#f5fdff8c");
  }
  ctx.restore();
}

function drawStormItem(ctx,x,y,kind) {
  const shield=kind==="shield";
  ctx.save();
  ctx.shadowBlur=14;
  ctx.shadowColor=shield?"#c686ff":"#ffbc55";
  dot(ctx,x,y,21,shield?"#48289a":"#a33d14");
  ctx.lineWidth=2;
  ctx.strokeStyle=shield?"#ecc2ff":"#fff1a4";
  ctx.beginPath();ctx.arc(x,y,21,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#fff";
  icon(ctx,shield?"🛡️":"👢",x,y,32);
  ctx.restore();
}

function drawStormVillage(ctx,time) {
  stormScenery(ctx,time,false,false);
  const glow=ctx.createRadialGradient(W*.56,H*.43,0,W*.56,H*.43,W*.66);
  glow.addColorStop(0,"#5ad1ca23");
  glow.addColorStop(1,"#5ad1ca00");
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  for(let i=0;i<9;i++){
    const x=12+i*50;
    ctx.save();
    ctx.translate(x,H-30+i%3*5);
    const size=.37+i%3*.06;
    ctx.scale(size,size);
    drawTowerCabin(ctx,0,0);
    ctx.restore();
  }
  const snow=ctx.createLinearGradient(0,H-42,0,H);
  snow.addColorStop(0,"#b8d9ef");
  snow.addColorStop(1,"#f7fcff");
  ctx.fillStyle=snow;
  ctx.beginPath();ctx.moveTo(0,H-23);
  ctx.bezierCurveTo(105,H-64,164,H-17,230,H-34);
  ctx.bezierCurveTo(315,H-55,350,H-44,W,H-18);
  ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff3b7";
  for(const [x,y,size] of [[46,H-43,55],[210,H-56,83],[372,H-43,58]]){
    icon(ctx,"🎄",x,y,size);
    icon(ctx,"✦",x,y-size*.54,19);
  }
  for(let i=0;i<18;i++){
    const x=(i*67+time*13)%W;
    const y=(i*43+time*(19+i%4*4))%H;
    dot(ctx,x,y,1+i%3*.49,"#f1f8ff9e");
  }
}

export function snowballStorm(ui) {
  const [canvas, ctx] = winterCanvas(ui, "눈덩이가 떨어지는 크리스마스 광장");
  ui.board.className += " storm-art-board";
  const laneX = lane => (lane + .5) * W / snowLanes;
  const playerY = H - 50, held = new Set();
  let x = W / 2, target = x, safe = 2, next = 1.25, objects = [], powder = [], pointer = null;
  const effects = {shield:0, boots:0};
  const dragZone = ui.node("div","↔ 좌우로 드래그","storm-drag-zone");
  dragZone.tabIndex = 0;
  dragZone.setAttribute("aria-label","좌우로 드래그하거나 방향키로 산타를 이동하세요");
  ui.board.append(dragZone);
  const banner = ui.node("div","","storm-stage-banner");
  banner.setAttribute("aria-live","polite");
  ui.board.append(banner);
  let lastStage = 1, anchor = 0, initialTarget = x;
  for (const surface of [canvas,dragZone]) {
    surface.addEventListener("pointerdown",event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = event.pointerId;
      anchor = event.clientX;
      initialTarget = x;
      surface.setPointerCapture(pointer);
    },{signal:ui.signal});
    surface.addEventListener("pointermove",event => {
      if (pointer !== event.pointerId) return;
      const delta = (event.clientX-anchor)*W/Math.max(1,surface.getBoundingClientRect().width);
      target = clamp(initialTarget+delta*1.25,20,W-20);
    },{signal:ui.signal});
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
      surface.addEventListener(type,event => { if (pointer === event.pointerId) pointer = null; },{signal:ui.signal});
    }
  }
  window.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight"].includes(event.code)) return;
    held.add(event.code); event.preventDefault();
  }, {signal:ui.signal});
  window.addEventListener("keyup", event => held.delete(event.code), {signal:ui.signal});
  window.addEventListener("blur", () => held.clear(), {signal:ui.signal});
  gameLoop(ui, (dt, time) => {
    const stage = Math.floor(time / 10) + 1;
    if (stage !== lastStage) {
      lastStage = stage;
      banner.textContent = stage + "단계!";
      banner.animate?.([{opacity:0,transform:"translate(-50%,-50%) scale(.75)"},{opacity:1,transform:"translate(-50%,-50%) scale(1)",offset:.25},{opacity:1,offset:.7},{opacity:0}],1200);
    }
    if (time >= next) {
      safe = snowSafeLane(safe);
      const interval = snowWaveInterval(stage);
      next = time + interval;
      const speed = Math.min(443, 135 + stage * 24);
      const arrival = time + (playerY + 34) / speed;
      const lanes = Array.from({length:snowLanes}, (_, i) => i).filter(i => i !== safe);
      for (let i = 0; i < Math.min(5, 1 + Math.floor(stage / 2)); i++) {
        const lane = lanes.splice(Math.floor(random(0, lanes.length)), 1)[0];
        const radius = random(11, Math.min(28, 16 + stage * 2));
        objects.push({x:laneX(lane), speed, arrival, radius, kind:"snow"});
      }
      if (Math.random() < .24) objects.push({x:laneX(safe), speed, arrival, radius:17, kind:pick(["shield","boots"])});
    }
    const lastX=x;
    const direction = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    const speed = effects.boots > time ? 345 : 230;
    if (direction) { x = clamp(x + direction * speed * dt, 16, W - 16); target = x; }
    else x += clamp(target - x, -speed * dt, speed * dt);
    drawStormVillage(ctx,time);
    let hit = false;
    objects = objects.filter(item => {
      const y = playerY + (time - item.arrival) * item.speed;
      if (item.kind === "snow" && item.radius > 21 && y > 90) dot(ctx, item.x, H - 20, item.radius * .7, "#24264980");
      if (Math.hypot(x - item.x, playerY - y) <= item.radius + 15) {
        if (item.kind === "snow") {
          if (effects.shield <= time) hit = true;
          else powder.push({x:item.x,y,until:time+.24});
        } else {
          effects[item.kind] = time + 5;
          ui.pulse(680);
        }
        return false;
      }
      if (y >= H - 10) {
        if (item.kind === "snow") powder.push({x:item.x,y:H - 15,until:time+.24});
        return false;
      }
      if (item.kind === "snow") {
        stormBall(ctx,item.x,y,item.radius);
      } else drawStormItem(ctx,item.x,y,item.kind);
      return true;
    });
    powder = powder.filter(p => {
      if (p.until < time) return false;
      for (let i = 0; i < 6; i++) dot(ctx, p.x + Math.cos(i) * (15 + 80 * (.24 - (p.until - time))), p.y + Math.sin(i) * 12, 2, "#eaf9ff");
      return true;
    });
    if (effects.boots > time) {
      dot(ctx,x,playerY+19,17,"#a83b15");
      icon(ctx,"🔥",x,playerY+19,28);
    }
    const moving=Math.abs(x-lastX)>.3;
    const swing=moving?Math.sin(time*16)*15:0;
    ctx.fillStyle="#253e6855";
    ctx.beginPath();ctx.ellipse(x,playerY+22,19,4,0,0,Math.PI*2);ctx.fill();
    paintPose(ctx,{arms:[[-22,-11],[24,-17]],legs:[[-12+swing,34],[12-swing,34]]},
      x,playerY-(moving?Math.abs(swing)*.21:0),.73,false);
    if (effects.shield > time) {
      ctx.beginPath();ctx.arc(x,playerY,30,0,Math.PI*2);
      ctx.strokeStyle="#fff3ff";ctx.lineWidth=4;ctx.stroke();
      drawStormItem(ctx,x,playerY-39,"shield");
    }
    ui.hud(["♥ 누적 생존 시간", winterTime(time)], ["🏅 단계", stage],
      ["🛡️ 보호막", Math.ceil(Math.max(0,effects.shield - time)) + "초"],
      ["👢 부츠", Math.ceil(Math.max(0,effects.boots - time)) + "초"]);
    if (hit) ui.end(Math.max(1,Math.floor(time * 100)), stage + "단계 · 생존 " + winterTime(time));
  });
}

const poses = [
  {name:"만세", arms:[[-21,-31],[21,-31]], legs:[[-12,37],[12,37]]},
  {name:"디스코", arms:[[-31,-26],[20,10]], legs:[[-19,37],[9,37]]},
  {name:"점프", arms:[[-30,-17],[30,-17]], legs:[[-28,27],[28,27]]},
  {name:"인사", arms:[[-20,25],[21,25]], legs:[[-14,35],[14,35]], lean:true},
  {name:"발차기", arms:[[-23,9],[23,-6]], legs:[[-13,36],[30,1]]}
];

function showPose(canvas,index,rudolph=false) {
  const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,100,100);
  ctx.fillStyle="#16223c35";
  ctx.beginPath(); ctx.ellipse(50,92,21,4,0,0,Math.PI*2); ctx.fill();
  paintPose(ctx,poses[index],50,53,1,rudolph);
}

function paintPose(ctx,pose,x,y,scale,rudolph) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  if (pose.lean) ctx.rotate(.38);
  const coat=rudolph ? "#ad6b45" : "#d84664";
  function limb(x, y, end, color) {
    ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(...end); ctx.stroke();
  }
  pose.legs.forEach((end,i) => {
    limb((i ? 1 : -1) * 8, 12, end, coat);
    dot(ctx, ...end, 5, "#232743");
  });
  pose.arms.forEach((end,i) => {
    limb((i ? 1 : -1) * 9, -5, end, coat);
    dot(ctx, ...end, 5, rudolph ? "#5c392c" : "#fbf4dc");
  });
  drawBox(ctx,-13,-11,26,28,coat,8);
  if (rudolph) {
    dot(ctx,0,1,8,"#e8b883");
    const headX=pose.lean ? 10 : 0, headY=pose.lean ? -12 : -23;
    for (const side of [-1,1]) {
      limb(headX+side*5,headY-6,[headX+side*11,headY-20],"#694331");
      limb(headX+side*9,headY-12,[headX+side*15,headY-16],"#694331");
      dot(ctx,headX+side*12,headY-3,5,"#c68556");
    }
    dot(ctx,headX,headY,12,"#bc7a4d");
    dot(ctx,headX,headY+5,8,"#f1c497");
    for (const side of [-1,1]) dot(ctx,headX+side*4,headY-2,1.7,"#311d20");
    dot(ctx,headX,headY+4,4,"#e82744");
    dot(ctx,headX-1,headY+3,1.3,"#ff9a9e");
  } else {
    drawBox(ctx,-13,8,26,5,"#2a2741",2);
    drawBox(ctx,-3,7,6,7,"#ffce72",2);
    icon(ctx,"🎅",pose.lean ? 10 : 0,pose.lean ? -9 : -23,31);
  }
  ctx.restore();
}

export function freezeSanta(ui) {
  ui.board.className = "mini-board winter-board pose-board";
  const instruction = ui.node("p", "산타와 동일한 모양을 맞춰보세요", "pose-instruction");
  const target = ui.node("div", "", "pose-target");
  const targetArt = ui.node("canvas"), targetName = ui.node("strong");
  targetArt.width = targetArt.height = 100;
  targetArt.setAttribute("aria-hidden","true");
  target.append(ui.node("span", "정답 동작"), targetArt, targetName);
  const line = ui.node("div", "", "pose-line");
  ui.board.append(instruction, target, line);
  let stage = 1, cleared = 0, endAt = 0, nextStage = 0, failed = false;
  let selected;
  const button = ui.node("button", "", "pose-santa mini-button");
  const art = ui.node("canvas");
  art.width = art.height = 100;
  art.setAttribute("aria-hidden","true");
  button.type = "button";
  button.append(art);
  line.append(button);
  const slot = {button, art, pose:-1, bag:[], next:0, locked:false};
  const started = performance.now();
  const elapsed = () => (performance.now() - started) / 1000;
  function finish(reason,time=elapsed()) {
    if (failed) return;
    failed = true;
    ui.message(reason);
    ui.end(freezeTimeScore(cleared,time), cleared + "단계 · " + winterTime(time));
  }
  function advancePose(slot) {
    if (!slot.bag.length) slot.bag = poses.map((_, index) => index);
    const candidates = slot.bag.filter(item => item !== slot.pose);
    slot.pose = pick(candidates);
    slot.bag = slot.bag.filter(item => item !== slot.pose);
  }
  function draw(slot) {
    showPose(slot.art, slot.pose, true);
    slot.button.setAttribute("aria-label", "루돌프 · " + poses[slot.pose].name + (slot.locked ? " · 통과" : ""));
  }
  function begin(now) {
    selected = choice(poses.length, selected);
    targetName.textContent = poses[selected].name;
    showPose(targetArt, selected);
    endAt = now + 15;
    nextStage = 0;
    Object.assign(slot,{pose:-1,bag:[],next:now+poseInterval(stage),locked:false});
    button.disabled=false;
    delete button.dataset.result;
    advancePose(slot);
    draw(slot);
  }
  button.onclick = () => {
    if (slot.locked || failed || nextStage) return;
    const time = elapsed();
    if (time >= endAt) { finish("제한시간이 끝났어요.",endAt); return; }
    button.disabled = true;
    if (slot.pose !== selected) {
      button.dataset.result = "wrong";
      failed = true;
      ui.message("실패!");
      ui.later(420, () => { failed = false; finish("동작이 달라요.",time); });
      return;
    }
    slot.locked = true;
    button.dataset.result = "correct";
    draw(slot);
    ui.pulse(700);
    cleared = stage;
    nextStage = time + .55;
    ui.message("🎉 STAGE CLEAR!");
  };
  begin(0);
  gameLoop(ui, (_dt, time) => {
    if (failed) return;
    if (nextStage && time >= nextStage) { stage++; begin(time); ui.message(""); }
    if (!nextStage && time >= endAt) { finish("제한시간이 끝났어요.",endAt); return; }
    if (!slot.locked && time >= slot.next) {
      advancePose(slot);
      slot.next = time + poseInterval(stage);
      draw(slot);
    }
    ui.hud(["단계", stage], ["남은 시간", Math.max(0,Math.ceil(endAt - time)) + "초"], ["총 경과시간", winterTime(time)]);
  });
}


const trainColors = [
  {name:"빨강",fill:"#ff4f72",symbol:"●"},
  {name:"파랑",fill:"#48b4ff",symbol:"◆"},
  {name:"초록",fill:"#3ad989",symbol:"▲"},
  {name:"노랑",fill:"#ffca50",symbol:"★"}
];

export function santaGiftTrain(ui) {
  const [canvas,ctx] = winterCanvas(ui,"루돌프 열차와 선물을 기다리는 아이");
  ui.board.className += " train-art-board";
  const renderedHeight = Math.round(W * 9 / 16);
  canvas.height = renderedHeight;
  ctx.scale(1,renderedHeight/H);
  const origin = {x:W*.27,y:H*.68};
  let color = 0, stage = 1, score = 0, delivered = 0, chances = 3, distance = 0;
  let child, drag, gift, nextChild = 0, combo = 0;
  const launch = direction => {
    if (!child || gift) return;
    const dx = direction*Math.abs(child.x-origin.x);
    const travel = Math.hypot(dx,child.y-origin.y)/630;
    const dy = child.y-origin.y+trainSpeed()*travel;
    const length = Math.hypot(dx,dy);
    gift = {...origin,vx:dx/length*630,vy:dy/length*630,color};
  };
  const left = ui.control("🎁 왼쪽 던지기",() => launch(-1));
  const select = ui.control("",cycleColor);
  const right = ui.control("오른쪽 던지기 🎁",() => launch(1));
  left.className += " train-throw-left";
  right.className += " train-throw-right";
  select.className += " train-color";
  const progress = ui.node("progress","","train-stage-progress");
  progress.max = 5;
  progress.value = 0;
  progress.setAttribute("aria-label","다음 단계까지 배송 진행도");
  ui.board.before?.(progress);
  ui.signal.addEventListener("abort",() => progress.remove?.(),{once:true});
  const trainSpeed = () => Math.min(220,66+(stage-1)*19);
  function cycleColor() {
    color = (color+1)%trainColors.length;
    updateColor();
  }
  function updateColor() {
    const next = trainColors[color];
    select.textContent = next.symbol + " " + next.name + " 선물 · 색 바꾸기";
    select.style.setProperty("--train-gift-color",next.fill);
  }
  updateColor();
  function drawGift(x,y,index,size) {
    const giftColor = trainColors[index];
    drawBox(ctx,x-size/2,y-size/2,size,size,giftColor.fill,5);
    drawBox(ctx,x-size/2,y-3,size,6,"#fff4d2",2);
    dot(ctx,x,y,8,"#17253e");
    ctx.fillStyle="#fff";
    icon(ctx,giftColor.symbol,x,y,12);
  }
  canvas.addEventListener("pointerdown",event => {
    if (!event.isPrimary || event.button !== 0) return;
    const start = point(canvas,event);
    if (Math.hypot(start.x-origin.x,start.y-origin.y)>54) return;
    drag = {id:event.pointerId,...start};
    canvas.setPointerCapture(event.pointerId);
  },{signal:ui.signal});
  canvas.addEventListener("pointerup",event => {
    if (drag?.id !== event.pointerId) return;
    const end = point(canvas,event), dx=end.x-drag.x, dy=end.y-drag.y;
    const length = Math.hypot(dx,dy);
    drag = undefined;
    if (length<14) { cycleColor(); return; }
    if (!child || gift) return;
    gift = {...origin,vx:dx/length*630,vy:dy/length*630,color};
  },{signal:ui.signal});
  canvas.addEventListener("lostpointercapture",() => { drag = undefined; },{signal:ui.signal});
  ui.message("선물 상자의 색을 바꾸고, 열차 위 상자를 아이 쪽으로 끌어 놓으세요.");
  function resolve(delivery,time) {
    if (delivery) {
      score += 100*stage;
      delivered++;
      combo++;
      if (delivered%5 === 0) {
        stage++;
        ui.message(stage + "단계! 루돌프 열차가 더 빨라져요.");
      } else ui.message("배송 성공! +" + (100*stage) + "점");
      ui.pulse(760);
    } else {
      chances--;
      combo=0;
      ui.message("배송 실패 · 남은 기회 " + chances + "회");
    }
    child = gift = drag = undefined;
    nextChild = time+.45;
  }
  gameLoop(ui,(dt,time) => {
    if (!chances) { ui.end(score,stage+"단계 · 선물 "+delivered+"개 배송"); return; }
    const speed = trainSpeed();
    distance += speed*dt;
    if (!child && time >= nextChild) {
      child = {x:Math.random()<.5 ? 62 : W-61,y:116,color:Math.floor(Math.random()*trainColors.length)};
    }
    drawGiftTrainScene(ctx,time,distance);
    ctx.save();
    ctx.translate(origin.x,origin.y);
    ctx.rotate(.30);
    drawBox(ctx,-15,7,28,121,"#b63343",13);
    drawBox(ctx,-16,8,30,18,"#fff4e7",7);
    dot(ctx,-1,8,13,"#fff4e7");
    ctx.restore();
    drawGift(origin.x,origin.y,color,34);
    if (child) {
      child.y += speed*dt;
      const outfit = trainColors[child.color];
      diskTrainTarget(ctx,child.x,child.y,outfit.fill);
      drawBox(ctx,child.x-17,child.y-8,34,31,outfit.fill,8);
      dot(ctx,child.x,child.y-18,11,"#ffd7b4");
      ctx.fillStyle="#101b36";
      icon(ctx,outfit.symbol,child.x,child.y+7,19);
      if (gift) {
        gift.x += gift.vx*dt;
        gift.y += gift.vy*dt;
        drawGift(gift.x,gift.y,gift.color,25);
        if (Math.hypot(gift.x-child.x,gift.y-child.y)<29) resolve(gift.color===child.color,time);
        else if (gift.x<0 || gift.x>W || gift.y<0 || gift.y>H) resolve(false,time);
      }
      if (child && child.y>455) resolve(false,time);
    }
    progress.value = delivered%5;
    ui.hud(["점수",score.toLocaleString("ko-KR")],["단계",stage],["배송",delivered],["연속",combo],["기회",chances],["시간",winterTime(time).split(".")[0]]);
  });
}

function drawGiftTrainScene(ctx,time,distance) {
  stormScenery(ctx,time,false,false);
  const snow = ctx.createLinearGradient(0,130,0,H);
  snow.addColorStop(0,"#9eb5d6");
  snow.addColorStop(1,"#d9eaf8");
  ctx.fillStyle = snow;
  ctx.fillRect(0,150,W,H-150);
  const railX = p => W/2 + Math.sin((1-p)*3.4+distance*.008)*42;
  const engineX = railX(0.92);
  for (let i=0;i<18;i++) {
    const p = (i/18+distance/380)%1, y=150+p*p*286, x=railX(p);
    const width=8+p*91;
    drawBox(ctx,x-width/2,y,width,2+p*6,"#74696a",2);
  }
  for (const side of [-1,1]) {
    ctx.strokeStyle="#68768b";
    ctx.lineWidth=4;
    ctx.beginPath();
    for(let i=0;i<=25;i++) {
      const p=i/25, x=railX(p)+side*(3+40*p), y=150+p*p*287;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
    for(let i=0;i<5;i++) {
      const p=(i/5+distance/560)%1, scale=.3+p*.75;
      const x=railX(p)+side*(58+103*p), y=155+p*p*255, size=70*scale;
      drawBox(ctx,x-size/2,y-size,size,size,"#865538",5);
      ctx.beginPath();
      ctx.moveTo(x-size*.64,y-size*.86);
      ctx.lineTo(x,y-size*1.68);
      ctx.lineTo(x+size*.64,y-size*.86);
      ctx.closePath();
      ctx.fillStyle="#edf7ff";
      ctx.fill();
      for(const offset of [-.27,.16]) drawBox(ctx,x+size*offset,y-size*.66,size*.17,size*.28,"#ffd780",2);
      drawBox(ctx,x-size*.10,y-size*.32,size*.20,size*.32,"#704129",2);
      for (let light=0; light<5; light++) {
        const lx=x-size*.44+light*size*.22;
        dot(ctx,lx,y-size*.82,1+p*1.5,light%2?"#ff9da8":"#ffe695");
      }
      icon(ctx,"🎄",x-side*size*.76,y-size*.45,size*.78);
    }
  }
  ctx.save();
  ctx.translate(engineX, Math.sin(distance*.10)*2);
  for (let i=0; i<6; i++) {
    const puff=(i/6+distance/98)%1;
    dot(ctx, Math.sin(puff*4+time)*puff*36, 290-puff*110, 6+puff*17,
      "rgba(225,240,255,"+(1-puff)*.35+")");
  }
  drawBox(ctx,-74,359,148,82,"#8e3038",22);
  drawBox(ctx,-65,355,130,75,"#206653",20);
  drawBox(ctx,-35,291,70,111,"#232e43",21);
  drawBox(ctx,-42,281,84,20,"#b97d38",7);
  for (const side of [-1,1]) {
    dot(ctx,side*60,422,18,"#2c2836");
    dot(ctx,side*60,422,12,"#bd7743");
    dot(ctx,side*60+Math.cos(distance*.12)*8,422+Math.sin(distance*.12)*8,3,"#ffe7a0");
  }
  dot(ctx,0,376,49,"#c48a49");
  icon(ctx,"🦌",0,354,99);
  dot(ctx,0,375,12,"#ff3c37");
  dot(ctx,-4,371,4,"#ffe79e");
  dot(ctx,0,407,9,"#ffe19a");
  ctx.restore();
  drawTrainSnow(ctx,time);
  drawBox(ctx,-15,451,W+30,112,"#aa7140",28);
  drawBox(ctx,-4,460,W+8,96,"#3a4353",21);
  icon(ctx,"🎅",W-62,476,50);
  icon(ctx,"🧤",W/2-33,440,37);
  drawBox(ctx,164,468,113,34,"#162f47",6);
  for(let i=0;i<5;i++) dot(ctx,183+i*18,485,4,i%2?"#ffdc74":"#73edb1");
}

function drawTrainSnow(ctx,time) {
  for (let i=0;i<34;i++) {
    const x=(i*79+time*18)%W, y=(i*41+time*(22+i%4*7))%H;
    dot(ctx,x,y,1+i%3*.48,"#f4fbffb0");
  }
}

function diskTrainTarget(ctx,x,y,color) {
  ctx.save();
  ctx.strokeStyle=color;
  ctx.lineWidth=3;
  ctx.shadowBlur=12;
  ctx.shadowColor=color;
  ctx.beginPath();
  ctx.ellipse(x,y,25,37,0,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
}
