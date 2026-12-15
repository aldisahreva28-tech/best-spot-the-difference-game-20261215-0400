// The six illustrated scenes of Twin Lanterns, painted procedurally on canvas.
//
// Each painter draws one picture inside a 604x656 panel. It receives a set of
// "variant" ids: the left panel is painted with an empty set (the original),
// the right panel with every difference id of the scene (the twin). A painter
// branches on those ids to change exactly one detail each — a sail's colour, a
// missing buoy, a lit window — so the pair is identical everywhere else.
//
// Random detail (stars, flowers, book spines) comes from a fixed per-scene
// seed and is always generated in the same order, whether or not a variant is
// active, so the random stream can never drift between the two panels.

import { makeRng, range, pick } from "./rng.js";

export const PANEL_W = 604;
export const PANEL_H = 656;

// ---------------------------------------------------------------------------
// Small painting helpers shared by every scene
// ---------------------------------------------------------------------------

function verticalSky(ctx, stops) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function fillRounded(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
}

function polygon(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function glow(ctx, x, y, r, inner, outer) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function cloud(ctx, x, y, scale, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * scale, y + 5 * scale, 30 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32 * scale, y + 5 * scale, 32 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 2 * scale, y - 11 * scale, 28 * scale, 15 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A distant gull: two shallow arcs meeting at the body. */
function bird(ctx, x, y, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x - 9 * scale, y, 9 * scale, Math.PI * 1.15, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 9 * scale, y, 9 * scale, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();
}

/** A four-point sparkle star. */
function sparkle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function starField(ctx, seed, count, maxY, colors) {
  const rng = makeRng(seed);
  for (let i = 0; i < count; i++) {
    const x = range(rng, 6, PANEL_W - 6);
    const y = range(rng, 6, maxY);
    const r = range(rng, 0.9, 2.3);
    const color = pick(rng, colors);
    circle(ctx, x, y, r, color);
    if (r > 1.9) sparkle(ctx, x, y, r * 3.2, color);
  }
}

function pineTree(ctx, x, baseY, height, dark, light) {
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(x - 4, baseY - height * 0.16, 8, height * 0.16);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const tierY = baseY - height * 0.12 - (height * 0.3) * i;
    const half = height * (0.34 - i * 0.075);
    polygon(ctx, [[x - half, tierY], [x + half, tierY], [x, tierY - height * 0.42]], i % 2 ? light : dark);
  }
}

function roundTree(ctx, x, baseY, canopyR, trunk, leafDark, leafLight, seed) {
  ctx.fillStyle = trunk;
  ctx.beginPath();
  ctx.moveTo(x - 9, baseY);
  ctx.quadraticCurveTo(x - 4, baseY - canopyR * 0.9, x - 16, baseY - canopyR * 1.35);
  ctx.lineTo(x - 4, baseY - canopyR * 1.4);
  ctx.quadraticCurveTo(x, baseY - canopyR, x + 6, baseY - canopyR * 1.45);
  ctx.lineTo(x + 18, baseY - canopyR * 1.3);
  ctx.quadraticCurveTo(x + 6, baseY - canopyR * 0.8, x + 10, baseY);
  ctx.closePath();
  ctx.fill();
  const cy = baseY - canopyR * 1.55;
  circle(ctx, x, cy, canopyR, leafDark);
  circle(ctx, x - canopyR * 0.55, cy + canopyR * 0.28, canopyR * 0.66, leafDark);
  circle(ctx, x + canopyR * 0.55, cy + canopyR * 0.28, canopyR * 0.66, leafDark);
  const rng = makeRng(seed);
  for (let i = 0; i < 46; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const dist = Math.sqrt(rng()) * canopyR * 0.92;
    const lx = x + Math.cos(angle) * dist;
    const ly = cy + Math.sin(angle) * dist * 0.92;
    circle(ctx, lx, ly, range(rng, 5, 11), rng() > 0.5 ? leafLight : leafDark);
  }
  return cy;
}

function windowPane(ctx, x, y, w, h, lit, frame) {
  fillRounded(ctx, x - 3, y - 3, w + 6, h + 6, 4, frame);
  if (lit) glow(ctx, x + w / 2, y + h / 2, w * 1.15, "rgba(255,196,92,0.5)", "rgba(255,196,92,0)");
  ctx.fillStyle = lit ? "#ffd98a" : "#33415e";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

function paperLantern(ctx, x, y, scale, body, rib) {
  glow(ctx, x, y, 34 * scale, "rgba(255,190,100,0.42)", "rgba(255,190,100,0)");
  ellipse(ctx, x, y, 17 * scale, 21 * scale, body);
  ctx.strokeStyle = rib;
  ctx.lineWidth = 1.6 * scale;
  for (const f of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(17 * scale * Math.cos(f * 1.4)) + 1, 21 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#7a4a2b";
  ctx.fillRect(x - 6 * scale, y - 25 * scale, 12 * scale, 5 * scale);
  ctx.fillRect(x - 6 * scale, y + 20 * scale, 12 * scale, 5 * scale);
  ctx.strokeStyle = "#c94f4f";
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y + 25 * scale);
  ctx.lineTo(x, y + 38 * scale);
  ctx.stroke();
}

function pennantString(ctx, x0, y0, x1, y1, sag, colors, missingIndex, seed) {
  const rng = makeRng(seed);
  const count = 9;
  ctx.strokeStyle = "rgba(40,32,54,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + sag * 2) + t * t * y1;
    const color = pick(rng, colors);
    if (i === missingIndex) continue;
    polygon(ctx, [[px - 11, py], [px + 11, py], [px, py + 24]], color);
  }
}

// ---------------------------------------------------------------------------
// Scene 1 — Harbor Dawn
// ---------------------------------------------------------------------------

function drawHarborScene(ctx, variant) {
  verticalSky(ctx, [[0, "#7fb2dd"], [0.34, "#f6c98b"], [0.55, "#f9e3b8"], [0.58, "#8fc3c9"], [1, "#2e6f8e"]]);

  // Sun with a ring of short rays (variant: bare sun).
  const sunX = 420;
  const sunY = 96;
  glow(ctx, sunX, sunY, 110, "rgba(255,214,130,0.75)", "rgba(255,214,130,0)");
  if (!variant.has("sun-rays")) {
    ctx.strokeStyle = "rgba(255,176,84,0.9)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 50, sunY + Math.sin(a) * 50);
      ctx.lineTo(sunX + Math.cos(a) * 66, sunY + Math.sin(a) * 66);
      ctx.stroke();
    }
  }
  circle(ctx, sunX, sunY, 40, "#ffd873");
  circle(ctx, sunX - 10, sunY - 10, 30, "#ffe49a");

  cloud(ctx, 120, 74, 1.05, "rgba(255,244,224,0.92)");
  cloud(ctx, 268, 128, 0.72, "rgba(255,238,214,0.85)");
  cloud(ctx, 540, 58, 0.6, "rgba(255,244,224,0.8)");

  bird(ctx, 84, 150, 1, "#40506e");
  bird(ctx, 196, 116, 0.8, "#40506e");
  bird(ctx, 330, 168, 0.9, "#4a5a7c");
  bird(ctx, 250, 196, 0.65, "#4a5a7c");
  if (variant.has("extra-bird")) bird(ctx, 150, 86, 1.05, "#35455f");

  // Far headland and the shore the houses sit on.
  polygon(ctx, [[0, 356], [150, 300], [330, 348], [470, 322], [604, 362], [604, 402], [0, 402]], "#7d9b8a");
  polygon(ctx, [[0, 392], [210, 356], [330, 396], [604, 388], [604, 430], [0, 430]], "#5d8272");

  // Sea with seeded sparkle and the sun's glitter path.
  const seaGrad = ctx.createLinearGradient(0, 396, 0, PANEL_H);
  seaGrad.addColorStop(0, "#7fb8bd");
  seaGrad.addColorStop(0.35, "#4d93a8");
  seaGrad.addColorStop(1, "#25607e");
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 396, PANEL_W, PANEL_H - 396);
  const sparkleRng = makeRng(1101);
  ctx.strokeStyle = "rgba(255,240,200,0.55)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = range(sparkleRng, 8, PANEL_W - 30);
    const y = range(sparkleRng, 408, PANEL_H - 12);
    const len = range(sparkleRng, 8, 26);
    const nearSun = Math.abs(x - sunX) < 70;
    ctx.strokeStyle = nearSun ? "rgba(255,214,130,0.8)" : "rgba(230,246,250,0.4)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  // Shore houses, left.
  const houses = [
    { x: 26, y: 318, w: 62, h: 74, wall: "#f2e2c4", roof: "#b4553f" },
    { x: 96, y: 300, w: 66, h: 92, wall: "#f7ecd4", roof: "#8c4a56" },
    { x: 170, y: 326, w: 56, h: 66, wall: "#ecd9b8", roof: "#a85f3d" },
  ];
  for (const house of houses) {
    ctx.fillStyle = house.wall;
    ctx.fillRect(house.x, house.y, house.w, house.h);
    polygon(ctx, [[house.x - 6, house.y + 2], [house.x + house.w / 2, house.y - 30], [house.x + house.w + 6, house.y + 2]], house.roof);
    ctx.fillStyle = "#6b4a33";
    ctx.fillRect(house.x + house.w / 2 - 8, house.y + house.h - 30, 16, 30);
  }
  windowPane(ctx, 42, 338, 16, 20, true, "#7a5a40");
  windowPane(ctx, 118, 332, 20, 24, variant.has("window-lit"), "#7a5a40");
  windowPane(ctx, 186, 344, 15, 18, false, "#7a5a40");
  windowPane(ctx, 104, 366, 14, 16, true, "#7a5a40");

  // Lighthouse on its rocks, right.
  ellipse(ctx, 536, 436, 62, 20, "#5c6672");
  ellipse(ctx, 512, 428, 34, 15, "#6d7885");
  ellipse(ctx, 562, 430, 30, 13, "#525c68");
  const towerX = 516;
  const towerW = 40;
  const bands = ["#e8e2d2", "#c94f4f", "#e8e2d2", variant.has("lighthouse-band") ? "#2e8f86" : "#c94f4f", "#e8e2d2"];
  bands.forEach((band, i) => {
    const y = 196 + i * 46;
    const inset = i * 1.6;
    ctx.fillStyle = band;
    ctx.beginPath();
    ctx.moveTo(towerX + inset, y + 46);
    ctx.lineTo(towerX + 4 + inset, y);
    ctx.lineTo(towerX + towerW - 4 - inset, y);
    ctx.lineTo(towerX + towerW - inset, y + 46);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = "#3c4656";
  ctx.fillRect(towerX - 4, 182, towerW + 8, 14);
  windowPane(ctx, 526, 152, 20, 30, true, "#3c4656");
  polygon(ctx, [[towerX - 6, 152], [536, 122], [towerX + towerW + 6, 152]], "#3c4656");
  ctx.strokeStyle = "#3c4656";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(536, 122);
  ctx.lineTo(536, 98);
  ctx.stroke();
  polygon(ctx, [[536, 98], [562, 106], [536, 115]], variant.has("flag-color") ? "#7b4fa6" : "#c94f4f");
  glow(ctx, 536, 167, 52, "rgba(255,220,140,0.55)", "rgba(255,220,140,0)");

  // Boats. The middle boat's sail changes colour in the twin.
  drawBoat(ctx, 118, 486, 0.92, "#f6efdd", "#8c4a3a");
  drawBoat(ctx, 300, 522, 1.12, variant.has("sail-color") ? "#2e8f86" : "#f6efdd", "#5d4a7a");
  drawBoat(ctx, 446, 478, 0.78, "#f2d492", "#3f6d8e");

  // Buoy bobbing in the foreground (variant: gone).
  if (!variant.has("buoy")) {
    ellipse(ctx, 210, 600, 26, 7, "rgba(20,50,70,0.35)");
    polygon(ctx, [[192, 596], [228, 596], [218, 566], [202, 566]], "#d95f43");
    ctx.fillStyle = "#f6efdd";
    ctx.fillRect(198, 580, 24, 7);
    circle(ctx, 210, 560, 6, "#ffd873");
    glow(ctx, 210, 560, 20, "rgba(255,216,115,0.6)", "rgba(255,216,115,0)");
  }

  // Wooden pier along the bottom right with crates (variant: one crate more).
  ctx.fillStyle = "#7a5a40";
  ctx.fillRect(392, 606, 212, 14);
  ctx.fillStyle = "#644832";
  for (let x = 400; x < 604; x += 34) ctx.fillRect(x, 620, 10, 36);
  ctx.strokeStyle = "rgba(70,48,30,0.6)";
  ctx.lineWidth = 2;
  for (let x = 392; x <= 604; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 606);
    ctx.lineTo(x, 620);
    ctx.stroke();
  }
  drawCrate(ctx, 428, 566, 40);
  drawCrate(ctx, 472, 566, 40);
  if (variant.has("crate")) drawCrate(ctx, 450, 528, 38);
  // A gull keeping watch on the pier post.
  ctx.fillStyle = "#644832";
  ctx.fillRect(566, 556, 9, 52);
  ellipse(ctx, 570, 548, 15, 10, "#f4f1e8");
  circle(ctx, 582, 540, 7, "#f4f1e8");
  polygon(ctx, [[588, 540], [598, 543], [588, 546]], "#e8a33d");
  circle(ctx, 584, 539, 1.8, "#2c3444");
  ellipse(ctx, 566, 547, 9, 5, "#c9d2dc");
}

function drawBoat(ctx, x, y, scale, sail, hull) {
  ellipse(ctx, x, y + 26 * scale, 52 * scale, 8 * scale, "rgba(20,50,70,0.3)");
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y + 18 * scale);
  ctx.lineTo(x, y - 78 * scale);
  ctx.stroke();
  polygon(ctx, [[x + 4 * scale, y - 76 * scale], [x + 4 * scale, y + 10 * scale], [x + 48 * scale, y + 10 * scale]], sail);
  polygon(ctx, [[x - 4 * scale, y - 66 * scale], [x - 4 * scale, y + 10 * scale], [x - 36 * scale, y + 10 * scale]], "#e9dfc8");
  polygon(ctx, [[x - 52 * scale, y + 14 * scale], [x + 52 * scale, y + 14 * scale], [x + 36 * scale, y + 34 * scale], [x - 36 * scale, y + 34 * scale]], hull);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(x - 52 * scale, y + 14 * scale, 104 * scale, 5 * scale);
}

function drawCrate(ctx, x, y, size) {
  ctx.fillStyle = "#a87c50";
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + size, y + size);
  ctx.moveTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Scene 2 — Market Morning
// ---------------------------------------------------------------------------

function drawMarketScene(ctx, variant) {
  verticalSky(ctx, [[0, "#8fc7e8"], [0.45, "#cfe9f2"], [0.72, "#f7e8c3"], [1, "#e8d9ae"]]);
  glow(ctx, 86, 82, 90, "rgba(255,226,150,0.8)", "rgba(255,226,150,0)");
  circle(ctx, 86, 82, 34, "#ffdf8e");
  cloud(ctx, 300, 66, 0.9, "rgba(255,255,255,0.9)");
  cloud(ctx, 500, 110, 0.7, "rgba(255,255,255,0.85)");
  bird(ctx, 430, 70, 0.8, "#4a6076");
  bird(ctx, 472, 92, 0.65, "#4a6076");

  // Rooftops behind the square and the bell tower between them.
  polygon(ctx, [[0, 300], [90, 238], [190, 300], [190, 420], [0, 420]], "#d9b48c");
  polygon(ctx, [[-10, 306], [90, 232], [200, 306], [180, 322], [90, 258], [10, 322]], "#a85f3d");
  polygon(ctx, [[414, 300], [510, 240], [604, 300], [604, 420], [414, 420]], "#e2c096");
  polygon(ctx, [[404, 306], [510, 234], [614, 306], [594, 322], [510, 260], [424, 322]], "#96503e");
  windowPane(ctx, 66, 330, 20, 26, false, "#8a6a4a");
  windowPane(ctx, 118, 330, 20, 26, true, "#8a6a4a");
  windowPane(ctx, 478, 330, 20, 26, false, "#8a6a4a");
  windowPane(ctx, 530, 330, 20, 26, true, "#8a6a4a");

  // Bell tower with its clock (variant: the hands tell another hour).
  ctx.fillStyle = "#e8d3ac";
  ctx.fillRect(252, 170, 76, 250);
  ctx.fillStyle = "#d9bf92";
  ctx.fillRect(252, 170, 14, 250);
  polygon(ctx, [[242, 172], [290, 104], [338, 172]], "#7a8b6f");
  ctx.strokeStyle = "#5d6e54";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(290, 104);
  ctx.lineTo(290, 84);
  ctx.stroke();
  circle(ctx, 290, 80, 5, "#e8a33d");
  fillRounded(ctx, 272, 196, 36, 52, 16, "#4a3b2c");
  circle(ctx, 290, 214, 11, "#c9a227");
  ellipse(ctx, 290, 228, 13, 6, "#a8841f");
  circle(ctx, 290, 296, 27, "#f7efda");
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(290, 296, 27, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 290 + Math.cos(a) * 21, 296 + Math.sin(a) * 21, 1.8, "#7a5a38");
  }
  const hourAngle = variant.has("tower-clock") ? -Math.PI / 3 : Math.PI * 0.72;
  const minuteAngle = variant.has("tower-clock") ? Math.PI * 0.5 : -Math.PI / 2;
  ctx.strokeStyle = "#3c3226";
  ctx.lineCap = "round";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(290, 296);
  ctx.lineTo(290 + Math.cos(hourAngle) * 14, 296 + Math.sin(hourAngle) * 14);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(290, 296);
  ctx.lineTo(290 + Math.cos(minuteAngle) * 20, 296 + Math.sin(minuteAngle) * 20);
  ctx.stroke();
  circle(ctx, 290, 296, 3.4, "#3c3226");

  // Bunting across the square (variant: the middle pennant changes colour).
  drawBunting(ctx, variant.has("bunting-flag"));

  // Cobblestone square.
  ctx.fillStyle = "#c9b18c";
  ctx.fillRect(0, 520, PANEL_W, PANEL_H - 520);
  const cobbleRng = makeRng(2202);
  for (let i = 0; i < 90; i++) {
    const x = range(cobbleRng, 4, PANEL_W - 4);
    const y = range(cobbleRng, 528, PANEL_H - 8);
    ellipse(ctx, x, y, range(cobbleRng, 12, 24), range(cobbleRng, 4, 7), cobbleRng() > 0.5 ? "#bfa67f" : "#d6bf98");
  }

  // Three stalls. Left awning, centre apples and right sign carry differences.
  drawStall(ctx, 36, variant.has("awning-color") ? "#2e8f86" : "#c94f4f", "#f6efdd");
  drawStall(ctx, 222, "#e8a33d", "#f6efdd");
  drawStall(ctx, 408, "#5d7fa6", "#f6efdd");
  drawFruitPile(ctx, 76, 462, "#e8a33d", "#c97b2d", 3301);
  drawFruitPile(ctx, 140, 462, "#7fa653", "#5d7f3a", 3302);
  drawFruitPile(ctx, 262, 462, variant.has("apples") ? "#8fbf4d" : "#d64545", variant.has("apples") ? "#6d9c38" : "#b03030", 3303);
  drawFruitPile(ctx, 330, 462, "#e8c84d", "#c9a227", 3304);
  drawFruitPile(ctx, 448, 462, "#9b6bb5", "#7b4fa6", 3305);
  drawFruitPile(ctx, 516, 462, "#e87fa0", "#c95f82", 3306);

  // Hanging sign on the right stall (variant: sun becomes a moon).
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(488, 352);
  ctx.lineTo(488, 372);
  ctx.stroke();
  fillRounded(ctx, 460, 372, 56, 44, 8, "#7a5a38");
  fillRounded(ctx, 464, 376, 48, 36, 6, "#f2e2c4");
  if (variant.has("stall-sign")) {
    circle(ctx, 488, 394, 12, "#5d6e9e");
    circle(ctx, 495, 389, 10, "#f2e2c4");
    sparkle(ctx, 472, 384, 5, "#c9a227");
  } else {
    circle(ctx, 488, 394, 10, "#e8a33d");
    ctx.strokeStyle = "#e8a33d";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(488 + Math.cos(a) * 13, 394 + Math.sin(a) * 13);
      ctx.lineTo(488 + Math.cos(a) * 17, 394 + Math.sin(a) * 17);
      ctx.stroke();
    }
  }

  // A balloon tied to the centre stall (variant only).
  if (variant.has("balloon")) {
    ctx.strokeStyle = "rgba(90,64,48,0.8)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(398, 356);
    ctx.quadraticCurveTo(388, 308, 398, 272);
    ctx.stroke();
    ellipse(ctx, 398, 242, 24, 29, "#d64545");
    ellipse(ctx, 389, 230, 8, 12, "rgba(255,255,255,0.45)");
    polygon(ctx, [[393, 270], [403, 270], [398, 278]], "#b03030");
  }

  // The market cat, asleep by the left stall (variant: wandered off).
  if (!variant.has("cat")) drawSleepingCat(ctx, 86, 606, "#e8a33d", "#c97b2d");

  // Barrels at the right (variant: a third barrel joins them).
  drawBarrel(ctx, 452, 576);
  drawBarrel(ctx, 500, 584);
  if (variant.has("barrel")) drawBarrel(ctx, 476, 540);
  drawCrate(ctx, 150, 584, 42);
  drawCrate(ctx, 196, 592, 34);
}

function drawBunting(ctx, middleChanged) {
  const colors = ["#c94f4f", "#e8a33d", "#5d7fa6", "#7fa653", "#e87fa0", "#9b6bb5"];
  const strings = [
    { x0: -6, y0: 128, x1: 252, y1: 158, sag: 34 },
    { x0: 328, y0: 158, x1: 610, y1: 122, sag: 34 },
  ];
  for (const s of strings) {
    ctx.strokeStyle = "rgba(90,64,48,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo((s.x0 + s.x1) / 2, Math.max(s.y0, s.y1) + s.sag * 2, s.x1, s.y1);
    ctx.stroke();
    const count = 8;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const mt = 1 - t;
      const px = mt * mt * s.x0 + 2 * mt * t * ((s.x0 + s.x1) / 2) + t * t * s.x1;
      const py = mt * mt * s.y0 + 2 * mt * t * (Math.max(s.y0, s.y1) + s.sag * 2) + t * t * s.y1;
      let color = colors[(i + (s.x0 > 0 ? 3 : 0)) % colors.length];
      // The pennant nearest the tower on the left string is the difference.
      if (middleChanged && s.x0 < 0 && i === 6) color = "#2e8f86";
      polygon(ctx, [[px - 12, py], [px + 12, py], [px, py + 26]], color);
    }
  }
}

function drawStall(ctx, x, awningA, awningB) {
  // Posts and counter.
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(x + 6, 348, 9, 176);
  ctx.fillRect(x + 145, 348, 9, 176);
  ctx.fillStyle = "#966f45";
  ctx.fillRect(x, 478, 160, 16);
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(x + 4, 494, 152, 40);
  ctx.strokeStyle = "rgba(90,64,48,0.55)";
  ctx.lineWidth = 2;
  for (let px = x + 24; px < x + 156; px += 24) {
    ctx.beginPath();
    ctx.moveTo(px, 494);
    ctx.lineTo(px, 534);
    ctx.stroke();
  }
  // Striped awning with a scalloped edge.
  const topY = 300;
  const botY = 352;
  for (let i = 0; i < 8; i++) {
    const sx = x - 8 + i * 22;
    ctx.fillStyle = i % 2 ? awningB : awningA;
    ctx.beginPath();
    ctx.moveTo(sx, botY);
    ctx.lineTo(sx + 11, topY);
    ctx.lineTo(sx + 33, topY);
    ctx.lineTo(sx + 22, botY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 11, botY, 11, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(90,64,48,0.18)";
  ctx.fillRect(x - 8, botY + 8, 176, 6);
}

function drawFruitPile(ctx, cx, baseY, bright, deep, seed) {
  const rng = makeRng(seed);
  // Wooden crate the pile sits in.
  ctx.fillStyle = "#a87c50";
  ctx.fillRect(cx - 30, baseY, 60, 18);
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(cx - 30, baseY, 60, 18);
  const rows = [5, 4, 3];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const x = cx + (i - (count - 1) / 2) * 15 + range(rng, -1.5, 1.5);
      const y = baseY - 6 - row * 12;
      circle(ctx, x, y, 8.6, rng() > 0.45 ? bright : deep);
      circle(ctx, x - 2.6, y - 2.8, 2.6, "rgba(255,255,255,0.5)");
    }
  });
}

function drawSleepingCat(ctx, x, y, fur, stripe) {
  ellipse(ctx, x, y + 16, 44, 10, "rgba(90,64,48,0.25)");
  ellipse(ctx, x, y, 38, 20, fur);
  circle(ctx, x - 30, y - 8, 15, fur);
  polygon(ctx, [[x - 42, y - 18], [x - 38, y - 32], [x - 30, y - 20]], fur);
  polygon(ctx, [[x - 26, y - 21], [x - 18, y - 32], [x - 14, y - 18]], fur);
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  for (const dx of [-8, 6, 20]) {
    ctx.beginPath();
    ctx.arc(x + dx, y - 4, 12, Math.PI * 1.15, Math.PI * 1.7);
    ctx.stroke();
  }
  // Tail curled around the front, closed eye, whiskers.
  ctx.strokeStyle = fur;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x + 6, y + 8, 34, Math.PI * 0.05, Math.PI * 0.75);
  ctx.stroke();
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x - 34, y - 8, 5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  circle(ctx, x - 44, y - 3, 2.4, "#c95f82");
}

function drawBarrel(ctx, x, y) {
  ellipse(ctx, x + 22, y + 58, 28, 7, "rgba(90,64,48,0.28)");
  ctx.fillStyle = "#966f45";
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x - 4, y + 28, x + 4, y + 56);
  ctx.lineTo(x + 40, y + 56);
  ctx.quadraticCurveTo(x + 48, y + 28, x + 40, y);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x + 22, y + 2, 18, 6, "#b98d5a");
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 3.4;
  for (const yy of [y + 12, y + 44]) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.quadraticCurveTo(x + 22, yy + 5, x + 44, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(90,64,48,0.5)";
  ctx.lineWidth = 2;
  for (const dx of [12, 22, 32]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + 2);
    ctx.quadraticCurveTo(x + dx + (dx - 22) * 0.24, y + 28, x + dx, y + 54);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Scene 3 — Garden Cottage
// ---------------------------------------------------------------------------

function drawGardenScene(ctx, variant) {
  verticalSky(ctx, [[0, "#7ec3e8"], [0.4, "#bfe6f2"], [0.62, "#eaf6da"], [1, "#8fbf6a"]]);
  glow(ctx, 530, 78, 86, "rgba(255,230,150,0.85)", "rgba(255,230,150,0)");
  circle(ctx, 530, 78, 32, "#ffe28e");
  cloud(ctx, 130, 70, 0.95, "rgba(255,255,255,0.94)");
  cloud(ctx, 340, 112, 0.66, "rgba(255,255,255,0.88)");
  bird(ctx, 238, 66, 0.8, "#4a6076");
  bird(ctx, 282, 92, 0.62, "#4a6076");

  // Rolling lawn with mowing stripes.
  ctx.fillStyle = "#7fb45c";
  ctx.fillRect(0, 430, PANEL_W, PANEL_H - 430);
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  for (let i = 0; i < 6; i += 2) {
    polygon(ctx, [[i * 110 - 40, 430], [i * 110 + 70, 430], [i * 110 + 130, PANEL_H], [i * 110 - 100, PANEL_H]], "rgba(255,255,255,0.07)");
  }
  ellipse(ctx, 302, 452, 330, 42, "#8fc46a");

  // Cottage: walls, thatch roof, chimney with smoke (variant: fewer puffs).
  ctx.fillStyle = "#f4e8ce";
  ctx.fillRect(196, 306, 212, 196);
  ctx.fillStyle = "rgba(160,120,80,0.16)";
  ctx.fillRect(196, 306, 26, 196);
  polygon(ctx, [[176, 312], [302, 208], [428, 312]], "#b07a45");
  polygon(ctx, [[176, 312], [302, 208], [428, 312], [404, 312], [302, 232], [200, 312]], "#96683a");
  const thatchRng = makeRng(4404);
  ctx.strokeStyle = "rgba(120,82,44,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const t = thatchRng();
    const x = 196 + t * 212;
    const y = 300 - Math.abs(t - 0.5) * 150 + range(thatchRng, -6, 10);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + range(thatchRng, -3, 3), y + 16);
    ctx.stroke();
  }
  ctx.fillStyle = "#a85846";
  ctx.fillRect(366, 196, 34, 74);
  ctx.fillStyle = "#8c4636";
  ctx.fillRect(362, 188, 42, 12);
  const puffCount = variant.has("smoke") ? 2 : 4;
  const puffs = [
    { x: 386, y: 168, r: 13 },
    { x: 398, y: 140, r: 17 },
    { x: 416, y: 108, r: 22 },
    { x: 440, y: 74, r: 27 },
  ];
  puffs.forEach((puff, i) => {
    if (i < puffCount) circle(ctx, puff.x, puff.y, puff.r, "rgba(255,255,255,0.88)");
  });

  // Door (variant: plum instead of teal), step and lantern beside it.
  fillRounded(ctx, 284, 392, 56, 110, 26, "#7a5a38");
  fillRounded(ctx, 290, 398, 44, 104, 22, variant.has("door-color") ? "#7b4fa6" : "#2e8f86");
  circle(ctx, 312, 428, 11, "#f2e2c4");
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(301, 428);
  ctx.lineTo(323, 428);
  ctx.moveTo(312, 417);
  ctx.lineTo(312, 439);
  ctx.stroke();
  circle(ctx, 326, 458, 4.4, "#e8c84d");
  ctx.fillStyle = "#b8a888";
  ctx.fillRect(282, 502, 60, 10);
  paperLantern(ctx, 366, 452, 0.72, "#f2a65a", "rgba(160,90,40,0.55)");

  // Windows; the left one's curtains change colour in the twin.
  drawCurtainWindow(ctx, 216, 348, variant.has("curtain") ? "#e87fa0" : "#7fa653");
  drawCurtainWindow(ctx, 356, 348, "#e8a33d");
  // Flower boxes under both windows.
  for (const bx of [212, 352]) {
    ctx.fillStyle = "#8c5a3a";
    ctx.fillRect(bx, 402, 52, 13);
    const boxRng = makeRng(bx);
    for (let i = 0; i < 7; i++) {
      circle(ctx, bx + 6 + i * 7, 400 + range(boxRng, -3, 1), 5, pick(boxRng, ["#e87fa0", "#e8c84d", "#d64545", "#f6efdd"]));
    }
  }

  // Apple tree on the right (variant: the apples turn gold).
  const canopyY = roundTree(ctx, 498, 520, 74, "#6b4a33", "#4d7f3a", "#6da653", 4505);
  const appleRng = makeRng(4606);
  const appleSpots = [];
  for (let i = 0; i < 14; i++) {
    const angle = range(appleRng, 0, Math.PI * 2);
    const dist = Math.sqrt(appleRng()) * 62;
    appleSpots.push([498 + Math.cos(angle) * dist, canopyY + Math.sin(angle) * dist * 0.9]);
  }
  for (const [ax, ay] of appleSpots) {
    circle(ctx, ax, ay, 7, variant.has("tree-apples") ? "#e8c84d" : "#d64545");
    circle(ctx, ax - 2, ay - 2.4, 2.2, "rgba(255,255,255,0.55)");
  }
  // Birdhouse on a post near the tree.
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(428, 470, 7, 64);
  fillRounded(ctx, 412, 428, 40, 44, 5, "#5d7fa6");
  polygon(ctx, [[406, 430], [432, 406], [458, 430]], "#8c4a3a");
  circle(ctx, 432, 446, 8, "#33415e");
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(426, 458, 12, 4);

  // Sunflowers on the left (variant: one more blooms).
  drawSunflower(ctx, 52, 500, 168);
  drawSunflower(ctx, 128, 512, 138);
  if (variant.has("sunflower")) drawSunflower(ctx, 92, 506, 196);

  // Picket fence across the front garden.
  ctx.fillStyle = "#f2ead8";
  for (let x = 8; x < PANEL_W - 10; x += 34) {
    if (x > 262 && x < 356) continue; // the gate gap
    polygon(ctx, [[x, 548], [x + 7, 536], [x + 14, 548], [x + 14, 596], [x, 596]], "#f2ead8");
  }
  ctx.fillRect(0, 560, 262, 7);
  ctx.fillRect(356, 560, PANEL_W - 356, 7);
  ctx.fillRect(0, 582, 262, 7);
  ctx.fillRect(356, 582, PANEL_W - 356, 7);

  // Stepping-stone path from the gate to the door.
  const stones = [[312, 640], [306, 606], [314, 574], [308, 544], [312, 520]];
  for (const [sx, sy] of stones) ellipse(ctx, sx, sy, 30, 11, "#cbbfa4");

  // Flower beds along the fence (variant: one patch changes colour).
  drawFlowerBed(ctx, 26, 612, 216, "#e87fa0", 4707);
  drawFlowerBed(ctx, 380, 612, 200, "#9b6bb5", 4808);
  if (variant.has("flower-patch")) drawFlowerBed(ctx, 74, 600, 96, "#7b4fa6", 4707);
  else drawFlowerBed(ctx, 74, 600, 96, "#e87fa0", 4707);

  // Butterfly over the path (variant only).
  if (variant.has("butterfly")) drawButterfly(ctx, 330, 520);

  // Watering can by the right bed (variant: its colour).
  drawWateringCan(ctx, 430, 592, variant.has("watering-can") ? "#c94f4f" : "#2e8f86");
}

function drawCurtainWindow(ctx, x, y, curtain) {
  fillRounded(ctx, x - 4, y - 4, 52, 60, 5, "#7a5a38");
  ctx.fillStyle = "#bfe0ee";
  ctx.fillRect(x, y, 44, 52);
  ctx.fillStyle = curtain;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 16, y);
  ctx.quadraticCurveTo(x + 8, y + 26, x + 14, y + 52);
  ctx.lineTo(x, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 44, y);
  ctx.lineTo(x + 28, y);
  ctx.quadraticCurveTo(x + 36, y + 26, x + 30, y + 52);
  ctx.lineTo(x + 44, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 22, y);
  ctx.lineTo(x + 22, y + 52);
  ctx.stroke();
}

function drawSunflower(ctx, x, baseY, height) {
  const headY = baseY - height;
  ctx.strokeStyle = "#4d7f3a";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + 6, baseY - height * 0.55, x, headY + 16);
  ctx.stroke();
  ellipse(ctx, x - 16, baseY - height * 0.42, 17, 8, "#5d9448");
  ellipse(ctx, x + 16, baseY - height * 0.62, 17, 8, "#5d9448");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 21, headY + Math.sin(a) * 21, 12, 6.5, "#f2c14e");
  }
  circle(ctx, x, headY, 16, "#7a4a2b");
  const seedRng = makeRng(x * 7 + height);
  for (let i = 0; i < 16; i++) {
    const a = range(seedRng, 0, Math.PI * 2);
    const d = Math.sqrt(seedRng()) * 12;
    circle(ctx, x + Math.cos(a) * d, headY + Math.sin(a) * d, 1.9, "#5d3820");
  }
}

function drawFlowerBed(ctx, x, y, w, mainColor, seed) {
  ellipse(ctx, x + w / 2, y + 16, w / 2, 22, "#5d9448");
  const rng = makeRng(seed);
  const colors = [mainColor, "#f6efdd", "#e8c84d", mainColor];
  for (let i = 0; i < 34; i++) {
    const fx = x + range(rng, 8, w - 8);
    const fy = y + range(rng, -2, 26);
    circle(ctx, fx, fy, range(rng, 4.4, 7), pick(rng, colors));
    circle(ctx, fx, fy, 1.9, "#e8a33d");
  }
}

function drawButterfly(ctx, x, y) {
  ellipse(ctx, x - 13, y - 8, 14, 9, "#9b6bb5");
  ellipse(ctx, x + 13, y - 8, 14, 9, "#9b6bb5");
  ellipse(ctx, x - 10, y + 7, 10, 7, "#e87fa0");
  ellipse(ctx, x + 10, y + 7, 10, 7, "#e87fa0");
  ellipse(ctx, x, y, 3.6, 13, "#3c3226");
  ctx.strokeStyle = "#3c3226";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.quadraticCurveTo(x - 8, y - 22, x - 12, y - 24);
  ctx.moveTo(x, y - 12);
  ctx.quadraticCurveTo(x + 8, y - 22, x + 12, y - 24);
  ctx.stroke();
  circle(ctx, x - 13, y - 9, 3, "#f6efdd");
  circle(ctx, x + 13, y - 9, 3, "#f6efdd");
}

function drawWateringCan(ctx, x, y, body) {
  ellipse(ctx, x + 4, y + 34, 34, 6, "rgba(60,90,40,0.3)");
  fillRounded(ctx, x - 22, y, 46, 34, 7, body);
  polygon(ctx, [[x - 22, y + 8], [x - 48, y - 12], [x - 42, y - 18], [x - 20, y + 2]], body);
  ellipse(ctx, x - 47, y - 15, 8, 5, body);
  ctx.strokeStyle = body;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x + 2, y - 2, 17, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 30, y + 16, 13, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(x - 16, y + 5, 8, 24);
}

// ---------------------------------------------------------------------------
// Scene 4 — Library Corner
// ---------------------------------------------------------------------------

function drawLibraryScene(ctx, variant) {
  // Warm wall and wooden floor.
  verticalSky(ctx, [[0, "#5e4a5e"], [0.62, "#6e5560"], [0.8, "#7a5a48"], [1, "#5d4232"]]);
  const wallRng = makeRng(5505);
  for (let i = 0; i < 26; i++) {
    const x = range(wallRng, 0, PANEL_W);
    const y = range(wallRng, 0, 500);
    circle(ctx, x, y, range(wallRng, 1.4, 2.6), "rgba(243,234,210,0.14)");
  }
  ctx.fillStyle = "#6e4f36";
  ctx.fillRect(0, 522, PANEL_W, PANEL_H - 522);
  ctx.strokeStyle = "rgba(60,40,24,0.55)";
  ctx.lineWidth = 2;
  for (let x = 20; x < PANEL_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 522);
    ctx.lineTo(x - 26, PANEL_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 522);
  ctx.lineTo(PANEL_W, 522);
  ctx.stroke();

  // Rug with a border pattern.
  fillRounded(ctx, 128, 548, 348, 92, 14, "#8c3f4a");
  fillRounded(ctx, 142, 560, 320, 68, 10, "#a34a55");
  ctx.strokeStyle = "#e8c84d";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  roundedRectPath(ctx, 154, 570, 296, 48, 8);
  ctx.stroke();
  ctx.setLineDash([]);
  polygon(ctx, [[302, 574], [330, 594], [302, 614], [274, 594]], "#e8c84d");
  polygon(ctx, [[302, 584], [318, 594], [302, 604], [286, 594]], "#8c3f4a");

  // Bookshelves either side (one spine changes colour in the twin).
  drawBookshelf(ctx, 22, 66, 148, 456, 6101, variant.has("book-spine") ? { shelf: 1, index: 4 } : null);
  drawBookshelf(ctx, 434, 66, 148, 456, 6202, null);

  // Arched window with the night outside (variant: crescent moon).
  drawLibraryWindow(ctx, variant.has("window-moon"));
  // Plant on the sill (variant: it has flowered).
  drawSillPlant(ctx, 248, 308, variant.has("sill-plant"));

  // Wall clock above the window (variant: another time).
  circle(ctx, 302, 52, 30, "#f2e2c4");
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(302, 52, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 302 + Math.cos(a) * 23, 52 + Math.sin(a) * 23, 1.9, "#7a5a38");
  }
  const hourA = variant.has("wall-clock") ? Math.PI * 0.25 : -Math.PI * 0.62;
  const minA = variant.has("wall-clock") ? -Math.PI / 2 : Math.PI * 0.42;
  ctx.strokeStyle = "#3c3226";
  ctx.lineCap = "round";
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(302, 52);
  ctx.lineTo(302 + Math.cos(hourA) * 15, 52 + Math.sin(hourA) * 15);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(302, 52);
  ctx.lineTo(302 + Math.cos(minA) * 21, 52 + Math.sin(minA) * 21);
  ctx.stroke();
  circle(ctx, 302, 52, 3.4, "#3c3226");

  // Ladder against the left shelves (variant: a scarf hangs from it).
  ctx.strokeStyle = "#8c5a3a";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(138, 522);
  ctx.lineTo(168, 120);
  ctx.moveTo(178, 522);
  ctx.lineTo(202, 120);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const y = 492 - t * 340;
    ctx.beginPath();
    ctx.moveTo(142 + t * 28, y);
    ctx.lineTo(180 + t * 20, y);
    ctx.stroke();
  }
  if (variant.has("ladder-scarf")) {
    ctx.fillStyle = "#2e8f86";
    fillRounded(ctx, 158, 300, 17, 74, 7, "#2e8f86");
    fillRounded(ctx, 178, 300, 15, 54, 7, "#257a72");
    ctx.fillStyle = "#e8c84d";
    ctx.fillRect(158, 356, 17, 7);
    ctx.fillRect(178, 338, 15, 6);
  }

  // Armchair with a cushion; the cat may or may not be asleep on it.
  drawArmchair(ctx, 196, 470);
  if (!variant.has("chair-cat")) drawSleepingCat(ctx, 216, 452, "#8a8fa3", "#6d7288");

  // Floor lamp (variant: switched off).
  const lampOn = !variant.has("lamp");
  ctx.strokeStyle = "#3c3226";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(404, 522);
  ctx.lineTo(404, 372);
  ctx.stroke();
  ellipse(ctx, 404, 526, 24, 7, "#3c3226");
  if (lampOn) glow(ctx, 404, 338, 118, "rgba(255,205,110,0.55)", "rgba(255,205,110,0)");
  polygon(ctx, [[374, 366], [386, 308], [422, 308], [434, 366]], lampOn ? "#f2c14e" : "#9a8a72");
  polygon(ctx, [[374, 366], [386, 308], [398, 308], [390, 366]], lampOn ? "#ffd98a" : "#ab9c84");
  if (lampOn) circle(ctx, 404, 356, 9, "#fff3cf");

  // Globe on its stand before the right shelves (variant: greener lands).
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(496, 486, 10, 40);
  ellipse(ctx, 501, 530, 30, 8, "#5a4030");
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(501, 448, 44, Math.PI * 0.72, Math.PI * 1.78);
  ctx.stroke();
  circle(ctx, 501, 448, 40, "#5d8fc9");
  const land = variant.has("globe") ? "#4d9c4d" : "#d9b96a";
  ellipse(ctx, 484, 430, 17, 12, land);
  ellipse(ctx, 518, 462, 14, 10, land);
  ellipse(ctx, 512, 424, 9, 7, land);
  ellipse(ctx, 480, 466, 8, 6, land);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(501, 448, 40, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(501, 448, 15, 40, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Side table with a teapot and cups (variant: one cup more).
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(300, 500, 92, 9);
  ctx.fillRect(308, 509, 8, 34);
  ctx.fillRect(376, 509, 8, 34);
  ellipse(ctx, 332, 486, 19, 14, "#b4553f");
  circle(ctx, 332, 472, 5, "#8c4230");
  polygon(ctx, [[350, 482], [364, 474], [352, 492]], "#b4553f");
  ctx.strokeStyle = "#8c4230";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(314, 486, 10, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  drawTeacup(ctx, 372, 492);
  if (variant.has("teacup")) drawTeacup(ctx, 308, 492);
}

function drawBookshelf(ctx, x, y, w, h, seed, changedSpine) {
  ctx.fillStyle = "#4a3423";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#5d4230";
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  const shelfCount = 4;
  const shelfH = (h - 18) / shelfCount;
  const spineColors = ["#b4553f", "#5d7fa6", "#7fa653", "#c9a227", "#8c4a6e", "#2e8f86", "#d97b4f", "#6e5560", "#a34a55"];
  for (let shelf = 0; shelf < shelfCount; shelf++) {
    const shelfY = y + 12 + shelf * shelfH;
    const rng = makeRng(seed + shelf * 131);
    let bx = x + 12;
    let index = 0;
    while (bx < x + w - 24) {
      const bw = range(rng, 11, 19);
      const bh = shelfH - range(rng, 18, 34);
      let color = pick(rng, spineColors);
      if (changedSpine && changedSpine.shelf === shelf && changedSpine.index === index) color = "#f2e2c4";
      ctx.fillStyle = color;
      ctx.fillRect(bx, shelfY + shelfH - 12 - bh, bw, bh);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(bx + 2, shelfY + shelfH - 12 - bh + 6, bw - 4, 3);
      ctx.fillRect(bx + 2, shelfY + shelfH - 24, bw - 4, 3);
      bx += bw + range(rng, 1.5, 4);
      index++;
    }
    ctx.fillStyle = "#4a3423";
    ctx.fillRect(x + 4, shelfY + shelfH - 12, w - 8, 9);
  }
}

function drawLibraryWindow(ctx, crescent) {
  const x = 222;
  const y = 92;
  const w = 160;
  const h = 238;
  // Night sky clipped to the arch.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 70);
  ctx.arc(x + w / 2, y + 70, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#1d2a52");
  sky.addColorStop(1, "#3a4a7a");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const rng = makeRng(6606);
  for (let i = 0; i < 42; i++) {
    circle(ctx, x + range(rng, 4, w - 4), y + range(rng, 4, h - 30), range(rng, 0.9, 2), "#f3ead2");
  }
  // Hills and a lit cottage far below.
  polygon(ctx, [[x, y + h], [x, y + h - 44], [x + 60, y + h - 70], [x + 116, y + h - 48], [x + w, y + h - 64], [x + w, y + h]], "#26335c");
  ctx.fillStyle = "#1a2444";
  ctx.fillRect(x + 96, y + h - 58, 30, 24);
  polygon(ctx, [[x + 92, y + h - 58], [x + 111, y + h - 74], [x + 130, y + h - 58]], "#141c36");
  windowPane(ctx, x + 106, y + h - 50, 10, 12, true, "#141c36");
  // The moon, full or crescent.
  glow(ctx, x + 108, y + 52, 52, "rgba(243,234,210,0.4)", "rgba(243,234,210,0)");
  circle(ctx, x + 108, y + 52, 23, "#f3ead2");
  circle(ctx, x + 100, y + 44, 4.6, "#ddd2b8");
  circle(ctx, x + 116, y + 60, 3.6, "#ddd2b8");
  if (crescent) circle(ctx, x + 121, y + 44, 20, "#22305c");
  ctx.restore();
  // Frame and mullions over the glass.
  ctx.strokeStyle = "#4a3423";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 70);
  ctx.arc(x + w / 2, y + 70, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - 6);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + 150);
  ctx.lineTo(x + w, y + 150);
  ctx.stroke();
  ctx.fillStyle = "#4a3423";
  ctx.fillRect(x - 10, y + h, w + 20, 12);
  // Curtains tied back either side.
  for (const side of [0, 1]) {
    const cx = side ? x + w - 6 : x + 6;
    const dir = side ? 1 : -1;
    ctx.fillStyle = "#8c3f4a";
    ctx.beginPath();
    ctx.moveTo(cx, y + 6);
    ctx.quadraticCurveTo(cx + dir * 30, y + 90, cx + dir * 12, y + 168);
    ctx.quadraticCurveTo(cx + dir * 26, y + 210, cx + dir * 18, y + h);
    ctx.lineTo(cx - dir * 8, y + h);
    ctx.quadraticCurveTo(cx - dir * 4, y + 120, cx, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c9a227";
    ctx.fillRect(cx + (dir > 0 ? 2 : -14), y + 164, 12, 8);
  }
}

function drawSillPlant(ctx, x, y, flowered) {
  polygon(ctx, [[x - 17, y], [x + 17, y], [x + 12, y + 26], [x - 12, y + 26]], "#b4553f");
  ctx.fillStyle = "#8c4230";
  ctx.fillRect(x - 19, y - 6, 38, 9);
  const leafRng = makeRng(6707);
  for (let i = 0; i < 11; i++) {
    const angle = range(leafRng, -Math.PI * 0.92, -Math.PI * 0.08);
    const len = range(leafRng, 26, 46);
    const lx = x + Math.cos(angle) * len;
    const ly = y - 6 + Math.sin(angle) * len;
    ellipse(ctx, lx, ly, 10, 5, i % 2 ? "#5d9448" : "#4d7f3a");
  }
  if (flowered) {
    for (const [fx, fy] of [[x - 24, y - 34], [x + 4, y - 46], [x + 26, y - 30]]) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        circle(ctx, fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 5, "#e87fa0");
      }
      circle(ctx, fx, fy, 3.6, "#e8c84d");
    }
  }
}

function drawArmchair(ctx, cx, baseY) {
  ellipse(ctx, cx, baseY + 56, 86, 13, "rgba(40,24,16,0.4)");
  fillRounded(ctx, cx - 66, baseY - 96, 132, 118, 30, "#7a4a5e");
  fillRounded(ctx, cx - 54, baseY - 84, 108, 96, 24, "#8c5a6e");
  fillRounded(ctx, cx - 78, baseY - 44, 34, 86, 15, "#7a4a5e");
  fillRounded(ctx, cx + 44, baseY - 44, 34, 86, 15, "#7a4a5e");
  fillRounded(ctx, cx - 52, baseY - 8, 104, 40, 14, "#96687c");
  fillRounded(ctx, cx - 34, baseY - 52, 44, 44, 10, "#e8a33d");
  ctx.fillStyle = "#5d4230";
  ctx.fillRect(cx - 60, baseY + 40, 12, 18);
  ctx.fillRect(cx + 48, baseY + 40, 12, 18);
  // Button tufts on the back.
  for (const [bx, by] of [[-30, -66], [0, -72], [30, -66], [-16, -42], [16, -42]]) {
    circle(ctx, cx + bx, baseY + by, 3.4, "rgba(60,32,44,0.55)");
  }
}

function drawTeacup(ctx, x, y) {
  ctx.fillStyle = "#f2e2c4";
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 10);
  ctx.lineTo(x + 11, y - 10);
  ctx.quadraticCurveTo(x + 9, y + 2, x, y + 3);
  ctx.quadraticCurveTo(x - 9, y + 2, x - 11, y - 10);
  ctx.fill();
  ellipse(ctx, x, y - 10, 11, 3.4, "#b47a4a");
  ctx.strokeStyle = "#f2e2c4";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x + 13, y - 5, 5.4, -Math.PI * 0.45, Math.PI * 0.5);
  ctx.stroke();
  ellipse(ctx, x, y + 5, 14, 3.4, "#e2d2ae");
}

// ---------------------------------------------------------------------------
// Scene 5 — Night Festival
// ---------------------------------------------------------------------------

function drawFestivalScene(ctx, variant) {
  verticalSky(ctx, [[0, "#141b3d"], [0.5, "#2c2a5e"], [0.78, "#4a3566"], [1, "#2a2344"]]);
  starField(ctx, 7707, 110, 380, ["#f3ead2", "#cdd8ff", "#ffe9b8"]);
  if (variant.has("bright-star")) {
    glow(ctx, 250, 70, 34, "rgba(255,233,184,0.8)", "rgba(255,233,184,0)");
    sparkle(ctx, 250, 70, 17, "#ffe9b8");
    circle(ctx, 250, 70, 4, "#fff7dd");
  }

  // Moon over the rooftops (variant: crescent).
  glow(ctx, 512, 92, 84, "rgba(243,234,210,0.42)", "rgba(243,234,210,0)");
  circle(ctx, 512, 92, 36, "#f3ead2");
  circle(ctx, 500, 80, 7, "#ddd2b8");
  circle(ctx, 524, 104, 5.4, "#ddd2b8");
  circle(ctx, 506, 108, 4, "#e6dcC4");
  if (variant.has("moon-phase")) circle(ctx, 532, 80, 31, "#1b2247");

  // Firework burst (variant: pink instead of gold).
  drawFirework(ctx, 392, 96, variant.has("firework") ? "#e87fa0" : "#f2c14e", 7808);
  drawFirework(ctx, 96, 210, "#7fc9d9", 7909);

  // Distant rooftops with lit windows (one window is a difference).
  polygon(ctx, [[330, 470], [330, 356], [404, 316], [478, 356], [478, 470]], "#241f42");
  polygon(ctx, [[478, 470], [478, 382], [544, 348], [604, 382], [604, 470]], "#1e1a38");
  windowPane(ctx, 362, 386, 17, 22, true, "#171331");
  windowPane(ctx, 412, 386, 17, 22, false, "#171331");
  windowPane(ctx, 386, 428, 17, 22, true, "#171331");
  windowPane(ctx, 548, 402, 17, 22, variant.has("festival-window"), "#14102c");
  windowPane(ctx, 508, 428, 15, 20, true, "#14102c");

  // Ferris wheel, left of centre (variant: one cabin changes colour).
  drawFerrisWheel(ctx, 188, 306, 168, variant.has("cabin-color"));

  // Strings of bulbs sagging across the top right (one bulb is a difference).
  drawBulbString(ctx, 318, 138, 612, 108, 52, -1, 8001);
  drawBulbString(ctx, 300, 226, 612, 196, 46, variant.has("bulb-color") ? 4 : -1, 8102);

  // Paper lanterns drifting up (variant: one more lantern).
  paperLantern(ctx, 424, 326, 0.92, "#f2a65a", "rgba(160,90,40,0.55)");
  paperLantern(ctx, 540, 262, 0.72, "#e87fa0", "rgba(150,70,100,0.55)");
  paperLantern(ctx, 366, 352, 0.66, "#7fc9d9", "rgba(60,110,130,0.55)");
  if (variant.has("lantern")) paperLantern(ctx, 118, 108, 0.98, "#d64545", "rgba(140,50,50,0.55)");

  // Festival ground.
  ctx.fillStyle = "#241f42";
  ctx.fillRect(0, 520, PANEL_W, PANEL_H - 520);
  const groundRng = makeRng(8203);
  for (let i = 0; i < 40; i++) {
    ellipse(ctx, range(groundRng, 0, PANEL_W), range(groundRng, 532, PANEL_H - 6), range(groundRng, 14, 30), 4.6, "rgba(120,100,180,0.16)");
  }

  // Food stall, bottom right; its sign loses a star in the twin.
  drawFestivalStall(ctx, variant.has("stall-stars"));

  // Pennant fence along the bottom left (variant: one pennant missing).
  ctx.fillStyle = "#171331";
  ctx.fillRect(0, 540, 360, 8);
  for (let x = 14; x <= 350; x += 84) ctx.fillRect(x, 520, 9, 96);
  pennantString(ctx, 18, 548, 354, 548, 16, ["#c94f4f", "#e8a33d", "#5d7fa6", "#7fa653", "#e87fa0"], variant.has("pennant") ? 4 : -1, 8304);

  // Silhouetted festival-goers watching the wheel.
  drawCrowdFigure(ctx, 84, 640, 1.0, "#171331");
  drawCrowdFigure(ctx, 140, 646, 0.82, "#1e1a38");
  drawCrowdFigure(ctx, 232, 642, 0.94, "#171331");
  drawCrowdFigure(ctx, 306, 648, 0.76, "#1e1a38");
}

function drawFirework(ctx, cx, cy, color, seed) {
  const rng = makeRng(seed);
  glow(ctx, cx, cy, 58, "rgba(255,220,150,0.28)", "rgba(255,220,150,0)");
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + range(rng, -0.06, 0.06);
    const inner = range(rng, 14, 24);
    const outer = range(rng, 40, 58);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
    circle(ctx, cx + Math.cos(angle) * (outer + 4), cy + Math.sin(angle) * (outer + 4), 2.4, "#fff3cf");
  }
  circle(ctx, cx, cy, 4.4, "#fff7dd");
}

function drawFerrisWheel(ctx, cx, cy, radius, cabinChanged) {
  // Support legs and hub.
  ctx.strokeStyle = "#3a3468";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - radius * 0.62, cy + radius + 66);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + radius * 0.62, cy + radius + 66);
  ctx.stroke();
  // Rim and spokes, strung with bulbs.
  ctx.strokeStyle = "#574e8f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
  ctx.stroke();
  const cabinColors = ["#c94f4f", "#e8a33d", "#5d7fa6", "#7fa653", "#e87fa0", "#9b6bb5", "#2e8f86", "#d97b4f"];
  for (let i = 0; i < 8; i++) {
    const angle = -Math.PI / 2 + (i / 8) * Math.PI * 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    ctx.strokeStyle = "rgba(120,110,190,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();
    // Cabin hanging from the rim point; cabin 1 is the difference.
    let color = cabinColors[i];
    if (cabinChanged && i === 1) color = "#f2e2c4";
    ctx.strokeStyle = "#3a3468";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + 14);
    ctx.stroke();
    fillRounded(ctx, px - 21, py + 14, 42, 34, 9, color);
    fillRounded(ctx, px - 15, py + 20, 30, 16, 5, "#ffe9b8");
    ctx.fillStyle = "rgba(40,32,70,0.35)";
    ctx.fillRect(px - 21, py + 40, 42, 8);
  }
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const bx = cx + Math.cos(angle) * radius;
    const by = cy + Math.sin(angle) * radius;
    circle(ctx, bx, by, 3.2, i % 2 ? "#ffd98a" : "#e87fa0");
  }
  glow(ctx, cx, cy, 44, "rgba(255,217,138,0.5)", "rgba(255,217,138,0)");
  circle(ctx, cx, cy, 15, "#e8c84d");
  circle(ctx, cx, cy, 8, "#fff3cf");
}

function drawBulbString(ctx, x0, y0, x1, y1, sag, changedIndex, seed) {
  const rng = makeRng(seed);
  const colors = ["#ffd98a", "#e87fa0", "#7fc9d9", "#a8d98a", "#f2a65a"];
  ctx.strokeStyle = "rgba(20,16,44,0.9)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag * 2, x1, y1);
  ctx.stroke();
  const count = 9;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + sag * 2) + t * t * y1;
    let color = colors[Math.floor(rng() * colors.length) % colors.length];
    if (i === changedIndex) color = "#b48ce8";
    ctx.strokeStyle = "rgba(20,16,44,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + 9);
    ctx.stroke();
    glow(ctx, px, py + 16, 17, "rgba(255,217,138,0.4)", "rgba(255,217,138,0)");
    circle(ctx, px, py + 16, 6.4, color);
    circle(ctx, px - 2, py + 13.6, 2, "rgba(255,255,255,0.75)");
  }
}

function drawFestivalStall(ctx, starMissing) {
  const x = 404;
  // Counter and posts.
  ctx.fillStyle = "#3a2a4a";
  ctx.fillRect(x, 540, 176, 76);
  ctx.fillStyle = "#4a3560";
  ctx.fillRect(x - 4, 528, 184, 14);
  ctx.fillStyle = "#2c2140";
  ctx.fillRect(x + 6, 448, 9, 92);
  ctx.fillRect(x + 161, 448, 9, 92);
  // Striped canopy.
  for (let i = 0; i < 8; i++) {
    const sx = x - 12 + i * 25;
    ctx.fillStyle = i % 2 ? "#f2e2c4" : "#c94f4f";
    ctx.beginPath();
    ctx.moveTo(sx, 452);
    ctx.lineTo(sx + 12, 402);
    ctx.lineTo(sx + 37, 402);
    ctx.lineTo(sx + 25, 452);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 12.5, 452, 12.5, 0, Math.PI);
    ctx.fill();
  }
  // Sign board with three stars (variant: two).
  fillRounded(ctx, x + 38, 462, 100, 40, 9, "#f2e2c4");
  ctx.strokeStyle = "#b47a4a";
  ctx.lineWidth = 3;
  roundedRectPath(ctx, x + 38, 462, 100, 40, 9);
  ctx.stroke();
  const starXs = starMissing ? [x + 62, x + 114] : [x + 58, x + 88, x + 118];
  for (const sx of starXs) sparkle(ctx, sx, 482, 13, "#e8a33d");
  // Jars and treats on the counter.
  const jarColors = ["#e87fa0", "#7fc9d9", "#a8d98a", "#f2c14e"];
  jarColors.forEach((color, i) => {
    const jx = x + 22 + i * 40;
    fillRounded(ctx, jx, 492, 26, 36, 6, "rgba(220,235,250,0.28)");
    fillRounded(ctx, jx + 3, 504, 20, 21, 5, color);
    ctx.fillStyle = "#8c5a3a";
    ctx.fillRect(jx + 2, 488, 22, 7);
  });
  // String of bulbs under the canopy edge.
  for (let i = 0; i < 7; i++) {
    const bx = x + 8 + i * 27;
    glow(ctx, bx, 474, 14, "rgba(255,217,138,0.42)", "rgba(255,217,138,0)");
    circle(ctx, bx, 474, 4.6, "#ffd98a");
  }
}

function drawCrowdFigure(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  circle(ctx, x, baseY - 62 * scale, 13 * scale, color);
  ctx.beginPath();
  ctx.moveTo(x - 17 * scale, baseY);
  ctx.quadraticCurveTo(x - 19 * scale, baseY - 44 * scale, x - 8 * scale, baseY - 50 * scale);
  ctx.lineTo(x + 8 * scale, baseY - 50 * scale);
  ctx.quadraticCurveTo(x + 19 * scale, baseY - 44 * scale, x + 17 * scale, baseY);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Scene 6 — Mountain Village
// ---------------------------------------------------------------------------

function drawMountainScene(ctx, variant) {
  verticalSky(ctx, [[0, "#1c2a52"], [0.42, "#3a4a7a"], [0.66, "#7a6a9e"], [0.8, "#c9a0a8"], [1, "#e8eef4"]]);
  starField(ctx, 9909, 90, 300, ["#f3ead2", "#cdd8ff"]);
  if (variant.has("north-star")) {
    glow(ctx, 90, 70, 36, "rgba(255,247,221,0.85)", "rgba(255,247,221,0)");
    sparkle(ctx, 90, 70, 18, "#fff7dd");
    circle(ctx, 90, 70, 4.2, "#ffffff");
  }

  // Aurora ribbons (variant: a second, greener band appears).
  drawAuroraBand(ctx, 0, "rgba(110,230,190,0.34)");
  if (variant.has("aurora")) drawAuroraBand(ctx, 58, "rgba(140,255,170,0.42)");

  // Far peaks with snow caps (variant: the right peak loses its cap).
  polygon(ctx, [[-20, 430], [120, 210], [260, 430]], "#4a5a86");
  polygon(ctx, [[150, 430], [320, 168], [490, 430]], "#3f4f7c");
  polygon(ctx, [[360, 430], [486, 226], [624, 430]], "#4a5a86");
  polygon(ctx, [[92, 256], [120, 210], [148, 256], [132, 246], [120, 260], [106, 246]], "#eef4fa");
  polygon(ctx, [[282, 222], [320, 168], [358, 222], [338, 210], [320, 228], [300, 210]], "#f4f8fc");
  if (!variant.has("snowcap")) {
    polygon(ctx, [[458, 268], [486, 226], [514, 268], [498, 258], [486, 272], [472, 258]], "#eef4fa");
  }

  // Snowy valley floor and the frozen lake.
  ctx.fillStyle = "#e8eef4";
  ctx.fillRect(0, 428, PANEL_W, PANEL_H - 428);
  ellipse(ctx, 302, 452, 340, 40, "#f2f6fa");
  ellipse(ctx, 190, 612, 190, 44, "#bcd9ea");
  ellipse(ctx, 190, 608, 172, 38, "#cfe6f2");
  ctx.strokeStyle = "rgba(120,170,200,0.65)";
  ctx.lineWidth = 2;
  const crackRng = makeRng(10101);
  for (let i = 0; i < 9; i++) {
    const x = range(crackRng, 60, 320);
    const y = range(crackRng, 588, 632);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + range(crackRng, 18, 44), y + range(crackRng, -6, 6));
    ctx.lineTo(x + range(crackRng, 44, 70), y + range(crackRng, -10, 10));
    ctx.stroke();
  }

  // Pine forest edges (variant: one pine is missing).
  pineTree(ctx, 36, 520, 150, "#2e4a4a", "#3a5e52");
  pineTree(ctx, 84, 540, 118, "#33524a", "#40685a");
  pineTree(ctx, 560, 526, 142, "#2e4a4a", "#3a5e52");
  pineTree(ctx, 512, 548, 104, "#33524a", "#40685a");
  if (!variant.has("pine-tree")) pineTree(ctx, 320, 512, 128, "#2e4a4a", "#3a5e52");
  pineTree(ctx, 252, 496, 88, "#3a5e52", "#47705f");
  pineTree(ctx, 392, 500, 94, "#3a5e52", "#47705f");

  // Left cabin (variant: its window goes dark).
  drawCabin(ctx, 96, 428, 1.0, "#7a4a3a");
  windowPane(ctx, 154, 452, 24, 28, !variant.has("cabin-window"), "#4a3423");
  windowPane(ctx, 182, 452, 20, 24, true, "#4a3423");
  // Right cabin (variant: smoke and roof snow).
  drawCabin(ctx, 404, 440, 1.08, "#6e4234");
  windowPane(ctx, 448, 466, 24, 28, true, "#4a3423");
  windowPane(ctx, 496, 466, 20, 24, false, "#4a3423");
  if (!variant.has("roof-snow")) {
    polygon(ctx, [[404, 446], [478, 392], [552, 446], [528, 446], [478, 408], [428, 446]], "#f4f8fc");
  }
  const smokePuffs = variant.has("cabin-smoke") ? 1 : 3;
  const cabinPuffs = [
    { x: 522, y: 384, r: 10 },
    { x: 534, y: 360, r: 14 },
    { x: 550, y: 332, r: 18 },
  ];
  cabinPuffs.forEach((puff, i) => {
    if (i < smokePuffs) circle(ctx, puff.x, puff.y, puff.r, "rgba(240,244,250,0.85)");
  });

  // Snowman with a scarf (variant: the scarf changes colour).
  ellipse(ctx, 262, 606, 42, 10, "rgba(140,170,200,0.4)");
  circle(ctx, 262, 578, 30, "#f7fafc");
  circle(ctx, 262, 532, 21, "#f7fafc");
  circle(ctx, 262, 500, 15, "#ffffff");
  circle(ctx, 257, 497, 2.4, "#2c3444");
  circle(ctx, 267, 497, 2.4, "#2c3444");
  polygon(ctx, [[262, 501], [280, 505], [262, 508]], "#e87f3d");
  ctx.strokeStyle = "#5a4030";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(244, 528);
  ctx.lineTo(214, 506);
  ctx.moveTo(214, 506);
  ctx.lineTo(204, 496);
  ctx.moveTo(280, 528);
  ctx.lineTo(308, 512);
  ctx.stroke();
  ctx.fillStyle = variant.has("snowman-scarf") ? "#2e8f86" : "#c94f4f";
  fillRounded(ctx, 244, 510, 37, 11, 5, variant.has("snowman-scarf") ? "#2e8f86" : "#c94f4f");
  fillRounded(ctx, 268, 518, 13, 30, 5, variant.has("snowman-scarf") ? "#257a72" : "#a83e3e");
  circle(ctx, 262, 536, 3, "#2c3444");
  circle(ctx, 262, 552, 3, "#2c3444");

  // Sled by the lake (variant: its colour).
  drawSled(ctx, 420, 596, variant.has("sled") ? "#5d7fa6" : "#c94f4f");

  // Path lanterns through the snow (variant: one more lantern).
  drawPathLantern(ctx, 330, 590);
  drawPathLantern(ctx, 470, 556);
  if (variant.has("path-lantern")) drawPathLantern(ctx, 386, 622);

  // Falling snow, seeded so both panels share every flake.
  const snowRng = makeRng(10202);
  for (let i = 0; i < 90; i++) {
    circle(ctx, range(snowRng, 2, PANEL_W - 2), range(snowRng, 2, PANEL_H - 2), range(snowRng, 1.2, 3), "rgba(255,255,255,0.8)");
  }
}

function drawAuroraBand(ctx, drop, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, 120 + drop);
  ctx.bezierCurveTo(140, 40 + drop, 300, 150 + drop, 460, 66 + drop);
  ctx.bezierCurveTo(540, 30 + drop, 600, 70 + drop, 624, 52 + drop);
  ctx.lineTo(624, 108 + drop);
  ctx.bezierCurveTo(520, 140 + drop, 420, 96 + drop, 300, 196 + drop);
  ctx.bezierCurveTo(180, 120 + drop, 60, 190 + drop, -20, 176 + drop);
  ctx.closePath();
  ctx.fill();
}

function drawCabin(ctx, x, y, scale, wall) {
  const w = 136 * scale;
  const h = 96 * scale;
  ellipse(ctx, x + w / 2, y + h + 8, w * 0.62, 13, "rgba(140,170,200,0.35)");
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(60,36,24,0.5)";
  ctx.lineWidth = 2.4;
  for (let ly = y + 16 * scale; ly < y + h; ly += 16 * scale) {
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.lineTo(x + w, ly);
    ctx.stroke();
  }
  polygon(ctx, [[x - 14 * scale, y + 6 * scale], [x + w / 2, y - 54 * scale], [x + w + 14 * scale, y + 6 * scale]], "#5d3a2c");
  // Chimney.
  ctx.fillStyle = "#8c5a4a";
  ctx.fillRect(x + w - 34 * scale, y - 44 * scale, 20 * scale, 36 * scale);
  // Door with a wreath.
  fillRounded(ctx, x + 16 * scale, y + h - 58 * scale, 34 * scale, 58 * scale, 8, "#4a3423");
  ctx.strokeStyle = "#4d7f3a";
  ctx.lineWidth = 5 * scale;
  ctx.beginPath();
  ctx.arc(x + 33 * scale, y + h - 40 * scale, 9 * scale, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, x + 33 * scale, y + h - 49 * scale, 3.4 * scale, "#c94f4f");
  circle(ctx, x + 44 * scale, y + h - 28 * scale, 3.2 * scale, "#e8c84d");
}

function drawSled(ctx, x, y, color) {
  ellipse(ctx, x + 30, y + 30, 52, 8, "rgba(140,170,200,0.4)");
  ctx.strokeStyle = "#7a5a38";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 26);
  ctx.lineTo(x + 74, y + 26);
  ctx.quadraticCurveTo(x + 92, y + 24, x + 90, y + 8);
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    fillRounded(ctx, x + 2 + i * 19, y + 8, 15, 10, 3, color);
  }
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(x + 8, y + 18, 7, 9);
  ctx.fillRect(x + 58, y + 18, 7, 9);
  // A wrapped parcel riding on the sled.
  fillRounded(ctx, x + 22, y - 18, 34, 26, 4, "#5d7fa6");
  ctx.fillStyle = "#e8c84d";
  ctx.fillRect(x + 36, y - 18, 6, 26);
  ctx.fillRect(x + 22, y - 8, 34, 5);
}

function drawPathLantern(ctx, x, y) {
  ctx.fillStyle = "#4a3423";
  ctx.fillRect(x - 3, y - 34, 6, 40);
  glow(ctx, x, y - 46, 34, "rgba(255,205,110,0.55)", "rgba(255,205,110,0)");
  fillRounded(ctx, x - 11, y - 60, 22, 28, 5, "#3c3226");
  fillRounded(ctx, x - 7, y - 56, 14, 20, 4, "#ffd98a");
  polygon(ctx, [[x - 14, y - 60], [x, y - 72], [x + 14, y - 60]], "#3c3226");
  ellipse(ctx, x, y + 8, 18, 5, "rgba(140,170,200,0.4)");
}

/** Every scene painter, keyed by the scene id used in differences.js. */
export const PAINTERS = {
  harbor: drawHarborScene,
  market: drawMarketScene,
  garden: drawGardenScene,
  library: drawLibraryScene,
  festival: drawFestivalScene,
  mountain: drawMountainScene,
};
