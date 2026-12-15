const W = 420, H = 520;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const random = (low, high) => low + Math.random() * (high - low);
const pick = items => items[Math.floor(Math.random() * items.length)];
const choice = (size, except) => pick(Array.from({length:size}, (_, i) => i).filter(i => i !== except));

export const towerScoreBase = 10000000000;
export const poseTimeBase = 10000000;
export const poseMatchBase = 10000;
export const deliveryGravity = 480;
export const towerGravity = 1060;
export const towerJumpSpeed = 565;
export const towerMoveSpeed = 210;
export const snowLanes = 6;
export const snowWaveInterval = stage => Math.max(.8, 1.48 - stage * .055);
export const snowSafeLane = previous => pick([previous - 1, previous, previous + 1].filter(lane => lane >= 0 && lane < snowLanes));

export function winterTime(seconds) {
  const ticks = Math.floor(Math.max(0, seconds) * 100);
  return String(Math.floor(ticks / 6000)).padStart(2, "0") + ":" +
    (ticks % 6000 / 100).toFixed(2).padStart(5, "0");
}

export function poseInterval(stage) {
  return [1, 1, 1, .9, .8, .7, .6, .5, .45, .4][stage - 1] ??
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
function winterSky(ctx, time, zone = 0, village = true) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  skies[zone].forEach((color, i) => sky.addColorStop(i, color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  dot(ctx, W - 62, 60, 25, "#fff1c5");
  dot(ctx, W - 50, 53, 23, skies[zone][0]);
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
      x:118 + column * 78 + (stage > 3 ? (rng() - .5) * 18 : 0),
      y:stage < 3 ? 377 - i * 17 : 384 - Math.floor(i / 4) * 112 - (column % 2) * 34 - (stage > 3 ? rng() * 22 : 0),
      width:Math.max(18, 44 - stage * 4 + (stage > 4 ? Math.round(rng() * 9) : 0)),
      delivered:false
    };
  });
}

export function giftDelivery(ui) {
  const [canvas, ctx] = winterCanvas(ui, "산타와 선물을 배달할 집");
  let stage = 1, deliveries = 0, houses = deliveryTargets(stage), gifts = [], aiming, transition = 0;
  const velocity = (x, y) => ({
    vx:clamp((x - launch.x) * 1.38, 54, 510),
    vy:clamp((y - launch.y) * 3.0, -575, -130)
  });
  const launchGift = (x, y) => {
    if (transition > 0) return;
    gifts.push({...launch, ...velocity(x, y), age:0});
  };
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || transition > 0) return;
    aiming = {...point(canvas, event), id:event.pointerId};
    canvas.setPointerCapture(event.pointerId);
  }, {signal:ui.signal});
  canvas.addEventListener("pointermove", event => {
    if (aiming?.id === event.pointerId) Object.assign(aiming, point(canvas, event));
  }, {signal:ui.signal});
  canvas.addEventListener("pointerup", event => {
    if (aiming?.id !== event.pointerId) return;
    const {x,y} = point(canvas, event);
    aiming = null;
    launchGift(x,y);
  }, {signal:ui.signal});
  canvas.addEventListener("pointercancel", () => { aiming = null; }, {signal:ui.signal});
  ui.message("선을 보며 위쪽으로 드래그한 뒤 놓으세요. 선물이 내려올 때 입구에 닿아야 해요.");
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
      return !hit && gift.y < H + 15 && gift.x < W + 18 && gift.age < 4;
    });
    ui.hud(["남은 시간", Math.ceil(left) + "초"], ["배송 성공", deliveries], ["단계", stage]);
    winterSky(ctx, time);
    for (const house of houses) {
      drawBox(ctx, house.x - 26, house.y + 11, 52, 38, house.delivered ? "#be7351" : "#724b64", 5);
      ctx.fillStyle = "#ceddf7";
      ctx.beginPath();
      ctx.moveTo(house.x - 29, house.y + 15);
      ctx.lineTo(house.x, house.y - 3);
      ctx.lineTo(house.x + 29, house.y + 15);
      ctx.fill();
      drawBox(ctx, house.x - house.width / 2, house.y - 3, house.width, 7, house.delivered ? "#7ff3b5" : "#ffdb91", 3);
      drawBox(ctx, house.x - 12, house.y + 22, 23, 14, house.delivered ? "#ffe39b" : "#352c58", 2);
      if (house.delivered) icon(ctx, "✅", house.x, house.y - 16, 17);
    }
    if (aiming) {
      const {vx,vy} = velocity(aiming.x, aiming.y);
      for (let t = .06; t < 2.5; t += .065) {
        const x = launch.x + vx * t, y = launch.y + vy * t + deliveryGravity * t * t / 2;
        if (x > W || y > H) break;
        dot(ctx, x, y, 2, "#fff1aa");
      }
    }
    for (const gift of gifts) {
      dot(ctx, gift.x - 10, gift.y + 5, 3, "#ffdf8a");
      dot(ctx, gift.x - 17, gift.y + 9, 1.5, "#fff6bd");
      icon(ctx, "🎁", gift.x, gift.y, 20);
    }
    icon(ctx, "🎅", launch.x - 10, launch.y + 2, 40);
  });
}

export function towerPlatforms() {
  let x = W / 2, height = 0;
  return Array.from({length:100}, (_, i) => {
    const floor = i + 1, band = Math.floor(i / 10);
    if (i) {
      x = clamp(x + random(-61, 61), 76, W - 76);
      height += 56 + Math.max(0, band - 4) * 5;
    }
    const checkpoint = floor === 1 || floor % 10 === 0;
    return {x, y:-height, width:checkpoint ? 132 : Math.max(67, 142 - band * 8),
      ax:!checkpoint && (band === 1 || band >= 3) ? 13 + band * 3 : 0,
      ay:!checkpoint && (band === 2 || band >= 3 && floor % 2 === 0) ? 8 + band * 1.5 : 0,
      rate:1 + band * .17, phase:random(0, Math.PI * 2), checkpoint, floor};
  });
}

function platformPosition(platform, time) {
  const sway = Math.sin(time * platform.rate + platform.phase);
  return {x:platform.x + platform.ax * sway, y:platform.y + platform.ay * sway};
}

export function santaTower(ui) {
  const [, ctx] = winterCanvas(ui, "산타의 100층 점프 발판");
  const platforms = towerPlatforms(), held = new Set();
  let x = W / 2, y = 0, speed = 0, camera = -H + 50, highest = 1, checkpoint = 1, standing = 1;
  let finishTime;
  function jump() {
    if (standing) { standing = 0; speed = -towerJumpSpeed; ui.pulse(460); }
  }
  for (const [label, direction] of [["◀ 왼쪽", "ArrowLeft"], ["오른쪽 ▶", "ArrowRight"]]) {
    const button = ui.control(label, () => {});
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      held.add(direction);
    }, {signal:ui.signal});
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
      button.addEventListener(type, () => held.delete(direction), {signal:ui.signal});
    }
  }
  ui.control("점프", jump);
  window.addEventListener("keydown", event => {
    if (event.target.closest?.("button") && event.code === "Space") return;
    if (!["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(event.code)) return;
    event.preventDefault();
    if (event.code === "ArrowUp" || event.code === "Space") { if (!event.repeat) jump(); }
    else held.add(event.code);
  }, {signal:ui.signal});
  window.addEventListener("keyup", event => held.delete(event.code), {signal:ui.signal});
  window.addEventListener("blur", () => held.clear(), {signal:ui.signal});
  ui.message("발판 위에서 점프하세요. 10층마다 체크포인트를 활성화합니다.");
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
      if (age >= .65) ui.end(Math.max(1,towerScoreBase-Math.floor(finishTime*100)), "100층 도착 · " + winterTime(finishTime));
      return;
    }
    const direction = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    x = clamp(x + direction * towerMoveSpeed * dt, 13, W - 13);
    if (standing) {
      const platform = platforms[standing - 1], pos = platformPosition(platform, time);
      x = clamp(x + pos.x - platformPosition(platform, time - dt).x, 13, W - 13);
      if (Math.abs(x - pos.x) <= platform.width / 2 + 8) y = pos.y;
      else standing = 0;
    }
    if (!standing) {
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
          highest = Math.max(highest, standing);
          const reachedCheckpoint = Math.floor(standing / 10) * 10;
          if (reachedCheckpoint > checkpoint) {
            checkpoint = reachedCheckpoint;
            ui.message(checkpoint + "층 체크포인트 도착!");
          }
          break;
        }
      }
    }
    if (highest === 100) {
      finishTime = time;
      ui.message("🎆 루돌프와 썰매가 기다리는 100층에 도착했어요!");
      ui.hud(["경과 시간", winterTime(time)], ["현재 층", "100 / 100층"], ["체크포인트", "100층"]);
      return;
    }
    if (y - camera > H + 25) {
      const safe = platformPosition(platforms[checkpoint - 1], time);
      x = safe.x; y = safe.y; speed = 0; standing = checkpoint; camera = y - H + 50;
      ui.message(checkpoint + "층 체크포인트로 돌아왔어요. 시간은 계속 흘러요.");
    }
    camera += (Math.min(-H + 50, y - H * .48) - camera) * Math.min(1, dt * 7);
    winterSky(ctx, time, highest <= 30 ? 0 : highest <= 60 ? 1 : highest <= 90 ? 2 : 3, false);
    if (highest <= 60) icon(ctx, highest <= 30 ? "🏘️" : "🎄", W / 2, H - 84, 108);
    for (const platform of platforms) {
      const pos = platformPosition(platform, time), py = pos.y - camera;
      if (py < -25 || py > H + 20) continue;
      drawBox(ctx, pos.x - platform.width / 2, py, platform.width, 12, platform.checkpoint ? "#dcb35d" : "#828cd0", 5);
      drawBox(ctx, pos.x - platform.width / 2, py, platform.width, 4, "#edf5ff", 3);
      if (platform.floor === 100) icon(ctx, "🦌🛷", pos.x, py - 25, 28);
    }
    icon(ctx, "🎅", x, y - camera - 19, 34);
    const currentFloor = standing || platforms.findLast(platform => y <= platform.y)?.floor || 1;
    ui.hud(["경과 시간", winterTime(time)], ["현재 층", currentFloor + " / 100층"], ["체크포인트", checkpoint + "층"]);
  });
}

export function snowballStorm(ui) {
  const [canvas, ctx] = winterCanvas(ui, "눈덩이가 떨어지는 크리스마스 광장");
  const laneX = lane => (lane + .5) * W / snowLanes;
  const playerY = H - 50, held = new Set();
  let x = W / 2, target = x, safe = 2, next = 1.25, objects = [], powder = [], pointer = null;
  const effects = {shield:0, boots:0};
  for (const type of ["pointerdown","pointermove"]) {
    canvas.addEventListener(type, event => {
      if (type === "pointerdown") {
        if (!event.isPrimary || event.button !== 0) return;
        pointer = event.pointerId;
        canvas.setPointerCapture(pointer);
      }
      if (pointer === event.pointerId) target = clamp(point(canvas,event).x, 16, W - 16);
    }, {signal:ui.signal});
  }
  for (const type of ["pointerup","pointercancel"]) canvas.addEventListener(type, () => { pointer = null; }, {signal:ui.signal});
  window.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight"].includes(event.code)) return;
    held.add(event.code); event.preventDefault();
  }, {signal:ui.signal});
  window.addEventListener("keyup", event => held.delete(event.code), {signal:ui.signal});
  window.addEventListener("blur", () => held.clear(), {signal:ui.signal});
  ui.message("좌우로 움직여 피하세요. ☂️ 보호막 · 👢 이동속도 +50%");
  gameLoop(ui, (dt, time) => {
    const stage = Math.floor(time / 10) + 1;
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
      if (Math.random() < .24) objects.push({x:laneX(safe), speed, arrival, radius:12, kind:pick(["shield","boots"])});
    }
    const direction = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    const speed = effects.boots > time ? 345 : 230;
    if (direction) { x = clamp(x + direction * speed * dt, 16, W - 16); target = x; }
    else x += clamp(target - x, -speed * dt, speed * dt);
    winterSky(ctx, time, 2);
    icon(ctx, "🎄", W / 2, H - 70, 100);
    let hit = false;
    objects = objects.filter(item => {
      const y = playerY + (time - item.arrival) * item.speed;
      if (item.kind === "snow" && item.radius > 21 && y > 90) dot(ctx, item.x, H - 20, item.radius * .7, "#24264980");
      if (Math.hypot(x - item.x, playerY - y) <= item.radius + 11) {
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
        dot(ctx, item.x, y, item.radius, "#d2e7ff");
        dot(ctx, item.x - item.radius / 4, y - item.radius / 4, item.radius * .54, "#fff");
      } else icon(ctx, item.kind === "shield" ? "☂️" : "👢", item.x, y, 26);
      return true;
    });
    powder = powder.filter(p => {
      if (p.until < time) return false;
      for (let i = 0; i < 6; i++) dot(ctx, p.x + Math.cos(i) * (15 + 80 * (.24 - (p.until - time))), p.y + Math.sin(i) * 12, 2, "#eaf9ff");
      return true;
    });
    if (effects.boots > time) icon(ctx, "🔥", x, playerY + 16, 21);
    icon(ctx, "🎅", x, playerY, 35);
    if (effects.shield > time) icon(ctx, "☂️", x, playerY - 23, 32);
    ui.hud(["생존 시간", winterTime(time)], ["단계", stage],
      ["☂️ 보호막", Math.ceil(Math.max(0,effects.shield - time)) + "초"],
      ["👢 부츠", Math.ceil(Math.max(0,effects.boots - time)) + "초"]);
    if (hit) ui.end(Math.max(1,Math.floor(time * 100)), stage + "단계 · " + winterTime(time) + " 생존");
  });
}

const poses = [
  {name:"만세", arms:[[-21,-31],[21,-31]], legs:[[-12,37],[12,37]]},
  {name:"디스코", arms:[[-31,-26],[20,10]], legs:[[-19,37],[9,37]]},
  {name:"점프", arms:[[-30,-17],[30,-17]], legs:[[-28,27],[28,27]]},
  {name:"인사", arms:[[-20,25],[21,25]], legs:[[-14,35],[14,35]], lean:true},
  {name:"발차기", arms:[[-23,9],[23,-6]], legs:[[-13,36],[30,1]]}
];

function showPose(canvas, index) {
  const ctx = canvas.getContext("2d"), pose = poses[index];
  ctx.clearRect(0, 0, 100, 100);
  ctx.save();
  ctx.translate(50, 53);
  function limb(x, y, end, color) {
    ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(...end); ctx.stroke();
  }
  pose.legs.forEach((end,i) => {
    limb((i ? 1 : -1) * 8, 12, end, "#d84664");
    dot(ctx, ...end, 5, "#232743");
  });
  pose.arms.forEach((end,i) => {
    limb((i ? 1 : -1) * 9, -5, end, "#f26b80");
    dot(ctx, ...end, 5, "#fbf4dc");
  });
  drawBox(ctx, -13, -11, 26, 28, "#d84664", 8);
  drawBox(ctx, -13, 8, 26, 5, "#2a2741", 2);
  icon(ctx, "🎅", pose.lean ? 14 : 0, pose.lean ? 2 : -23, 29);
  ctx.restore();
}

export function freezeSanta(ui) {
  ui.board.className = "mini-board winter-board pose-board";
  const target = ui.node("div", "", "pose-target");
  const targetArt = ui.node("canvas"), targetName = ui.node("strong");
  targetArt.width = targetArt.height = 100;
  targetArt.setAttribute("aria-hidden","true");
  target.append(ui.node("span", "정답 동작"), targetArt, targetName);
  const line = ui.node("div", "", "pose-line");
  ui.board.append(target, line);
  let stage = 1, cleared = 0, matches = 0, endAt = 0, nextStage = 0, failed = false;
  let selected, slots = [], lastMatchTime = 0;
  const started = performance.now();
  const elapsed = () => (performance.now() - started) / 1000;
  function finish(reason) {
    if (failed) return;
    failed = true;
    ui.message(reason);
    const time = elapsed();
    const score = cleared || matches ? poseScore(cleared, matches, lastMatchTime) : 0;
    ui.end(score, cleared + "단계 통과 · " + matches + "명 정답 · " + winterTime(matches ? lastMatchTime : time));
  }
  function advancePose(slot) {
    if (!slot.bag.length) slot.bag = poses.map((_, index) => index);
    const candidates = slot.bag.filter(item => item !== slot.pose);
    slot.pose = pick(candidates);
    slot.bag = slot.bag.filter(item => item !== slot.pose);
  }
  function draw(slot) {
    showPose(slot.art, slot.pose);
    slot.label.textContent = poses[slot.pose].name + (slot.locked ? " · 통과!" : "");
  }
  function begin(now) {
    selected = choice(poses.length, selected);
    targetName.textContent = poses[selected].name;
    showPose(targetArt, selected);
    endAt = now + 15;
    nextStage = 0;
    slots = [];
    line.replaceChildren();
    for (let i = 0; i < Math.min(stage,3); i++) {
      const button = ui.node("button", "", "pose-santa mini-button");
      const art = ui.node("canvas"), label = ui.node("strong");
      art.width = art.height = 100;
      art.setAttribute("aria-hidden","true");
      button.type = "button";
      button.append(art,label);
      const slot = {button, art, label, pose:-1, bag:[], next:now + poseInterval(stage) * (1 + i * .16), locked:false};
      advancePose(slot);
      draw(slot);
      button.onclick = () => {
        if (slot.locked || failed || nextStage) return;
        const time = elapsed();
        if (time >= endAt) { finish("제한시간이 끝났어요."); return; }
        if (slot.pose !== selected) {
          button.dataset.result = "wrong";
          slots.forEach(other => { other.button.disabled = true; });
          failed = true;
          ui.message("실패!");
          ui.later(420, () => { failed = false; finish("동작이 달라요."); });
          return;
        }
        slot.locked = true;
        matches++;
        lastMatchTime = time;
        button.dataset.result = "correct";
        button.disabled = true;
        draw(slot);
        ui.pulse(700);
        if (slots.every(other => other.locked)) {
          cleared = stage;
          nextStage = time + .55;
          ui.message("🎉 STAGE CLEAR!");
        }
      };
      line.append(button);
      slots.push(slot);
    }
  }
  begin(0);
  gameLoop(ui, (_dt, time) => {
    if (failed) return;
    if (nextStage && time >= nextStage) { stage++; begin(time); ui.message("정답 동작과 같은 산타를 멈추세요."); }
    if (!nextStage && time >= endAt) { finish("제한시간이 끝났어요."); return; }
    for (const slot of slots) {
      if (slot.locked || time < slot.next) continue;
      advancePose(slot);
      slot.next = time + poseInterval(stage);
      draw(slot);
    }
    ui.hud(["단계", stage], ["남은 시간", Math.max(0,Math.ceil(endAt - time)) + "초"], ["정답", matches + "명"]);
  });
}

