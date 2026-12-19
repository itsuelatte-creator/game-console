const width = 420;
const height = 500;
const themes = [
  ["눈 내리는 산타 마을", "#19305b", "#d9eef7", "#873d55", "🏠"],
  ["크리스마스 야시장", "#402856", "#d7dde9", "#8d4166", "🎄"],
  ["얼음 호수 광장", "#16416f", "#b4e7f6", "#4a87bc", "⛸️"],
  ["장난감 공장", "#3d325b", "#d4bee2", "#a15e76", "🧸"],
  ["오로라 북극 성곽", "#183c53", "#c0e8ef", "#357f89", "🏰"],
];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function santaSearchStage(stage, random = Math.random) {
  const count = Math.min(60, 16 + stage * 4);
  const target = Math.floor(random() * count);
  const cells = Array.from({length: 63}, (_, index) => index);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return {
    seconds: Math.max(13, 28 - stage),
    theme: themes[Math.min(themes.length - 1, Math.floor((stage - 1) / 2))],
    crowd: cells.slice(0, count).map((cell, index) => ({
      x: 31 + cell % 7 * 59,
      y: 88 + Math.floor(cell / 7) * 46,
      phase: random() * Math.PI * 2,
      speed: Math.min(3.5, 0.55 + stage * 0.19) * (0.85 + random() * 0.3),
      target: index === target,
      decoy: index !== target && stage >= 3 && index % 6 === 0,
    })),
  };
}

function position(santa, time) {
  const phase = santa.phase + santa.speed * time / 1000;
  const stride = Math.sin(time / 1000 * (5 + santa.speed * 2) + santa.phase);
  return {...santa, stride, direction: Math.cos(phase) >= 0 ? 1 : -1,
    x: clamp(santa.x + Math.sin(phase) * 49, 19, width - 19),
    y: clamp(santa.y + Math.sin(phase * 0.61 + santa.phase) * 29 + Math.abs(stride) * 2, 78, height - 22)};
}

function disk(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function shape(ctx, color, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function cabin(ctx, x, y, size, trim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = "#764e58";
  ctx.fillRect(-22, -22, 44, 24);
  ctx.fillStyle = trim;
  ctx.fillRect(10, -39, 7, 15);
  shape(ctx, trim, [[-29,-22], [0,-47], [29,-22]]);
  shape(ctx, "#fdfeff", [[-30,-24], [0,-49], [30,-24], [23,-23], [0,-42], [-23,-23]]);
  ctx.fillStyle = "#fff0ac";
  ctx.fillRect(-15,-15,9,9);
  ctx.fillRect(7,-15,9,9);
  ctx.fillStyle = "#503951";
  ctx.fillRect(-4,-10,8,12);
  disk(ctx,3,-4,0.8,"#ffd287");
  ctx.restore();
}

function pine(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  ctx.fillStyle="#765046";
  ctx.fillRect(-3,-7,6,10);
  for(let tier=0;tier<3;tier++) {
    const base=tier*8;
    shape(ctx, "#36717a", [[-10-tier*2,-22+base], [0,-43+base], [10+tier*2,-22+base]]);
    shape(ctx, "#edfaff", [[-5-tier,-30+base], [0,-43+base], [5+tier,-30+base], [0,-34+base]]);
  }
  ctx.restore();
}

function drawSanta(ctx, santa) {
  ctx.save();
  ctx.translate(santa.x, santa.y);
  const coat = santa.decoy ? "#932758" : "#c93548";
  for (const side of [-1,1]) {
    const swing = santa.stride * side * santa.direction;
    const footX=side*6+swing*5;
    const footY=17-Math.max(0,swing)*4;
    const handX=side*15-swing*3;
    const handY=6+swing*5;
    ctx.strokeStyle=coat;
    ctx.lineWidth=6;
    ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(side*6,9);
    ctx.lineTo(footX,footY);
    ctx.moveTo(side*8,1);
    ctx.lineTo(handX,handY);
    ctx.stroke();
    disk(ctx,footX,footY,4,"#2f2541");
    disk(ctx,handX,handY,3.5,"#fff1dc");
  }
  disk(ctx, 0, 7, 11, coat);
  ctx.fillStyle = "#432939";
  ctx.fillRect(-11, 9, 22, 4);
  ctx.fillStyle = "#ffd477";
  ctx.fillRect(-3, 9, 6, 4);
  disk(ctx, 0, -2, santa.decoy ? 7 : 10, "#fff5e8");
  disk(ctx, 0, -10, 8, "#ffc49e");
  disk(ctx, -2, -19, 9, "#d7414f");
  disk(ctx, -11, -21, 4, "#fff4ed");
  ctx.fillStyle = "#fff4ed";
  ctx.fillRect(-10, -16, 20, 4);
  if (santa.target) {
    ctx.strokeStyle = "#30213e";
    ctx.lineWidth = 1.7;
    for (const x of [-4, 4]) {
      ctx.beginPath();
      ctx.arc(x, -10, 3.1, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#30213e";
    ctx.fillRect(-1.5, -11, 3, 1.5);
  } else {
    disk(ctx, -3, -10, 0.9, "#583647");
    disk(ctx, 3, -10, 0.9, "#583647");
  }
  ctx.restore();
}

export function findSanta(ui) {
  const canvas = ui.node("canvas", "", "santa-search-field");
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "산타 마을 탐색 지도. 방향키로 이동할 수 있어요.");
  ui.board.append(canvas);
  const ctx = canvas.getContext("2d");
  let stage = 1;
  let scene = santaSearchStage(stage);
  let start = null;
  let penalty = 0;
  let hints = 2;
  let markedUntil = 0;
  let visible = [];
  let zoom = 1;
  let cameraX = 0;
  let cameraY = 0;
  let gesture;
  let finished = false;
  let seconds = scene.seconds;
  let lastHud = "";
  const initialMessage = "둥근 안경을 쓴 산타를 한 명 찾아 터치하세요.";
  ui.message(initialMessage);

  function camera(x, y) {
    cameraX = clamp(x, 0, width - width / zoom);
    cameraY = clamp(y, 0, height - height / zoom);
  }

  function changeZoom(value, x = cameraX + width / zoom / 2, y = cameraY + height / zoom / 2) {
    zoom = clamp(value, 1, 2.5);
    camera(x - width / zoom / 2, y - height / zoom / 2);
  }

  ui.control("− 축소", () => changeZoom(zoom - 0.5));
  ui.control("+ 확대", () => changeZoom(zoom + 0.5));
  const hint = ui.control("🔍 힌트", () => {
    if (finished || hints === 0 || seconds > 12 || !visible.length) return;
    const target = visible.find(santa => santa.target);
    hints--;
    markedUntil = performance.now() + 2200;
    changeZoom(2, target.x, target.y);
    ui.message("빛나는 원 안에서 안경 쓴 산타를 찾으세요.");
  });

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {x: (event.clientX - rect.left) * width / rect.width,
      y: (event.clientY - rect.top) * height / rect.height};
  }

  function select(x, y) {
    if (finished || start === null) return;
    const time = performance.now();
    if (time - start + penalty >= scene.seconds * 1000) return;
    const santa = visible.findLast(item => Math.abs(item.x - x) <= 14 && y >= item.y - 26 && y <= item.y + 20);
    if (!santa) return;
    if (santa.target) {
      stage++;
      scene = santaSearchStage(stage);
      seconds = scene.seconds;
      start = time;
      penalty = markedUntil = 0;
      visible = [];
      changeZoom(1);
      ui.message(stage + "단계 · " + scene.theme[0] + " · 안경 쓴 산타를 다시 찾아보세요.");
    } else {
      penalty += 2000;
      ui.message("다른 산타예요. 남은 시간 −2초");
    }
  }

  const options = {signal: ui.signal};
  canvas.addEventListener("pointerdown", event => {
    if (gesture || (event.pointerType === "mouse" && event.button !== 0)) return;
    const p = point(event);
    gesture = {id: event.pointerId, ...p, cameraX, cameraY, moved: false};
    canvas.setPointerCapture(event.pointerId);
  }, options);
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== gesture?.id) return;
    const p = point(event);
    const dx = p.x - gesture.x;
    const dy = p.y - gesture.y;
    gesture.moved ||= Math.hypot(dx, dy) > 6;
    if (gesture.moved) camera(gesture.cameraX - dx / zoom, gesture.cameraY - dy / zoom);
  }, options);
  canvas.addEventListener("pointerup", event => {
    if (event.pointerId !== gesture?.id) return;
    const p = point(event);
    const moved = gesture.moved || Math.hypot(p.x - gesture.x, p.y - gesture.y) > 6;
    gesture = null;
    if (!moved) select(cameraX + p.x / zoom, cameraY + p.y / zoom);
  }, options);
  for (const eventName of ["pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(eventName, event => {
      if (event.pointerId === gesture?.id) gesture = null;
    }, options);
  }
  canvas.addEventListener("keydown", event => {
    const offsets = {ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32]};
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const [x, y] = offsets[event.key];
    camera(cameraX + x, cameraY + y);
  }, options);

  function draw(time, elapsed) {
    const [, sky, snow, trim, landmark] = scene.theme;
    ctx.setTransform(zoom * 2, 0, 0, zoom * 2, -cameraX * zoom * 2, -cameraY * zoom * 2);
    ctx.fillStyle = snow;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, 66);
    disk(ctx, 345, 29, 14, "#fff0bd");
    for (let i = 0; i < 26; i++) {
      const y = (i * 41 + elapsed * 0.012) % height;
      disk(ctx, (i * 73 + 13) % width, y, i % 3 + 1, "#ffffffba");
    }
    shape(ctx, "#749ab7", [[0,65], [54,18], [105,66], [158,29], [215,66], [286,21], [351,66], [420,35], [420,85], [0,85]]);
    for (let i = 0; i < 7; i++) {
      const x=17+i*66;
      cabin(ctx,x,64+(i%2)*4,0.85,trim);
      pine(ctx,x+29,64,0.72);
    }
    for (let i = 0; i < 8; i++) {
      const y = 108 + i * 54;
      ctx.fillStyle = trim + "26";
      ctx.fillRect(0, y, width, 24);
      for (let j=0;j<4;j++) {
        const x=83+j*83;
        if ((i+j)%3===0) cabin(ctx,x,y+9,0.55,trim);
        else pine(ctx,x,y+8,0.59);
        if (i%2===1) disk(ctx,x+13,y-7,2,"#ffda89");
      }
    }
    ctx.font="23px system-ui";
    ctx.fillText(landmark, 189, 39);
    visible = scene.crowd.map(santa => position(santa, elapsed)).sort((a, b) => Number(a.target) - Number(b.target) || a.y - b.y);
    for (const santa of visible) {
      if (santa.target && time < markedUntil) {
        ctx.beginPath();
        ctx.arc(santa.x, santa.y - 3, 28, 0, 2 * Math.PI);
        ctx.strokeStyle = "#b36c11";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawSanta(ctx, santa);
    }
  }

  ui.loop((time = performance.now()) => {
    if (finished) return;
    start ??= time;
    const elapsed = time - start;
    seconds = Math.max(0, Math.ceil((scene.seconds * 1000 - elapsed - penalty) / 1000));
    const hud = [stage, seconds, hints].join("/");
    if (hud !== lastHud) {
      ui.hud(["단계", stage], ["남은 시간", seconds + "초"], ["힌트", hints + "회"]);
      hint.disabled = hints === 0 || seconds > 12;
      lastHud = hud;
    }
    draw(time, elapsed);
    if (!seconds) {
      finished = true;
      ui.end(stage - 1, "시간 종료 · 안경 쓴 산타 " + (stage - 1) + "명 발견");
    }
  });
}

