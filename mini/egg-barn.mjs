function fill(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function oval(ctx, color, x, y, rx, ry, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function stroke(ctx, color, width, ...points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function drawEggBarn(ctx, basket, eggY, falling, result) {
  fill(ctx, "#58371f", 0, 0, 360, 270);
  for (let x = 0; x < 360; x += 18) {
    fill(ctx, x % 36 ? "#704829" : "#7b512f", x, 0, 17, 232);
    stroke(ctx, "#a26d3b55", 1, [x + 3, 24], [x + 5, 148], [x + 3, 213]);
  }
  stroke(ctx, "#452919", 15, [0, 109], [95, 26], [266, 26], [360, 109]);
  stroke(ctx, "#ac7545", 4, [0, 105], [95, 25], [266, 25], [360, 105]);
  stroke(ctx, "#4a2d1b", 13, [0, 102], [360, 102]);
  stroke(ctx, "#946438", 3, [0, 98], [360, 98]);
  fill(ctx, "#9c6a3e", 0, 212, 360, 58);

  for (const x of [35, 287]) {
    fill(ctx, "#513422", x - 5, 117, 45, 62);
    fill(ctx, "#ffe8a4", x, 123, 35, 50);
    fill(ctx, "#9b693e", x + 15, 123, 4, 50);
    fill(ctx, "#9b693e", x, 146, 35, 4);
    oval(ctx, "#ffd77c26", x + 19, 178, 63, 22, .25);
  }
  for (const x of [23, 57, 303, 337]) {
    fill(ctx, "#ad7734", x - 15, 193, 30, 28);
    for (let i = 0; i < 8; i++) stroke(ctx, "#e3b65e", 1, [x - 15, 195 + i * 3], [x + 13, 193 + i * 3]);
  }
  for (let x = -10; x < 370; x += 20) {
    stroke(ctx, "#53311e", 7, [x, 241], [x - 6, 270]);
    stroke(ctx, "#d19551", 3, [x, 241], [x - 6, 270]);
  }
  for (const y of [247, 262]) {
    stroke(ctx, "#332e2b", 5, [0, y], [360, y]);
    stroke(ctx, "#b6a18d", 2, [0, y - 1], [360, y - 1]);
  }
  for (const x of [120, 240]) {
    stroke(ctx, "#775733", 4, [x, 0], [x, 46]);
    stroke(ctx, "#dbaf62", 1, [x - 1, 0], [x - 1, 46]);
  }
  fill(ctx, "#52301b", 105, 33, 150, 15);
  fill(ctx, "#ae7341", 105, 34, 150, 9);
  oval(ctx, "#e5b359", 180, 32, 31, 5);
  oval(ctx, "#fff4d6", 183, 20, 17, 12, -.23);
  oval(ctx, "#dbc099", 196, 15, 5, 10, .63);
  oval(ctx, "#e6a04c", 170, 14, 8, 10);
  oval(ctx, "#bf4735", 168, 5, 5, 4);
  oval(ctx, "#ffd564", 162, 15, 4, 2);
  oval(ctx, "#472b20", 167, 12, 1.5, 1.5);
  oval(ctx, "#eedcb1", 184, 21, 9, 6, -.23);

  oval(ctx, "#57371f", basket, 249, 41, 7);
  fill(ctx, "#8d552d", basket - 39, 240, 78, 10);
  for (const x of [basket - 27, basket + 27]) {
    oval(ctx, "#3d3431", x, 255, 8, 8);
    oval(ctx, "#998679", x, 255, 4, 4);
  }
  oval(ctx, "#754521", basket, 229, 30, 17);
  for (let y = 224; y < 244; y += 4) {
    const half = 28 - (y - 223) * .5;
    stroke(ctx, "#c79353", 2, [basket - half, y], [basket, y + 3], [basket + half, y]);
  }
  oval(ctx, "#dcaa5c", basket, 221, 29, 7);
  oval(ctx, "#995f33", basket, 221, 24, 4);
  for (let i = -3; i <= 3; i++) {
    stroke(ctx, "#ffe296", 1, [basket + i * 6, 220], [basket + i * 6 + 3, 216 + (i % 2)]);
  }

  if (falling && result === undefined) {
    for (const x of [175, 180, 185]) stroke(ctx, "#fff2b277", 1, [x, eggY - 20], [x, eggY - 11]);
  }
  if (result !== false) {
    oval(ctx, "#8e512e", 180, eggY, 9, 12);
    oval(ctx, "#efae72", 179.5, eggY - 1, 8, 11);
    oval(ctx, "#fff4c8", 177, eggY - 5, 3, 4, .35);
  }
  if (result === true) {
    for (const [x, y] of [[150, 196], [200, 186], [214, 202]]) {
      stroke(ctx, "#ffe28b", 2, [x - 4, y], [x + 4, y]);
      stroke(ctx, "#ffe28b", 2, [x, y - 4], [x, y + 4]);
    }
  } else if (result === false) {
    stroke(ctx, "#ffdbab", 3, [169, 224], [174, 218], [180, 224], [187, 218], [193, 224]);
  }
}

