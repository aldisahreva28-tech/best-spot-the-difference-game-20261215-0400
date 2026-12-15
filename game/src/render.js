// Rendering for Twin Lanterns: the indigo room, the HUD with its remaining
// counter and clock, the two framed pictures with their found rings, hint
// pulse and particle sparks, and the menu / pause / complete overlays.
// All game rules live in state.js; this file only draws what it is given.

import { SCENES } from "./differences.js";
import { PAINTERS, PANEL_W, PANEL_H } from "./scenes.js";
import { BUTTONS, VIEW, currentScene, hintCooldownFraction, menuCardRect, remainingCount } from "./state.js";
import { clamp, easeOutBack, easeOutCubic, formatClock, makeRng, range } from "./rng.js";

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', system-ui, -apple-system, sans-serif";
const GOLD = "#ffcf7d";
const CREAM = "#f3ead2";
const INK = "#171d3d";

// The twin panel paints with every difference id active; cache the sets.
const variantSets = SCENES.map((scene) => new Set(scene.differences.map((d) => d.id)));
const EMPTY_SET = new Set();

export function renderGame(ctx, game) {
  drawRoom(ctx, game);
  if (game.mode === "menu") {
    drawMenu(ctx, game);
    return;
  }
  drawHud(ctx, game);
  const shake = shakeOffset(game);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawPanel(ctx, game, 0);
  drawPanel(ctx, game, 1);
  ctx.restore();
  if (game.message) drawMessageToast(ctx, game);
  if (game.mode === "paused") drawPauseOverlay(ctx, game);
  if (game.mode === "complete" || game.mode === "victory") drawCompleteOverlay(ctx, game);
  if (game.mode === "gameover") drawGameOverOverlay(ctx, game);
}

function shakeOffset(game) {
  const left = game.shakeUntil - game.animTime;
  if (left <= 0) return { x: 0, y: 0 };
  const strength = left * 22;
  return {
    x: Math.sin(game.animTime * 91) * strength,
    y: Math.cos(game.animTime * 113) * strength * 0.6,
  };
}

function drawRoom(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, "#1d2450");
  grad.addColorStop(0.55, "#171d3d");
  grad.addColorStop(1, "#10142e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Quiet stars in the room's wallpaper, seeded so they never twinkle-shift.
  const rng = makeRng(4242);
  for (let i = 0; i < 70; i++) {
    const x = range(rng, 0, VIEW.width);
    const y = range(rng, 0, VIEW.height);
    const r = range(rng, 0.8, 1.9);
    ctx.fillStyle = "rgba(243,234,210,0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  void game;
}

// ---------------------------------------------------------------------------
// HUD: scene name, the big remaining counter, score, clock, buttons
// ---------------------------------------------------------------------------

function drawHud(ctx, game) {
  const scene = currentScene(game);
  const bar = ctx.createLinearGradient(0, 0, 0, VIEW.hudHeight);
  bar.addColorStop(0, "#232b5c");
  bar.addColorStop(1, "#1a2048");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = "rgba(255,207,125,0.65)";
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 2);

  // Left: game name over scene name.
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255,207,125,0.85)";
  ctx.font = "700 13px " + SANS;
  ctx.fillText("T W I N   L A N T E R N S", 28, 30);
  ctx.fillStyle = CREAM;
  ctx.font = "700 34px " + SERIF;
  ctx.fillText(scene.name, 26, 68);
  ctx.fillStyle = "rgba(243,234,210,0.62)";
  ctx.font = "15px " + SANS;
  ctx.fillText("Scene " + (game.sceneIndex + 1) + " of " + SCENES.length + "  ·  " + scene.tagline, 28, 92);

  // Centre: how many differences remain, impossible to miss.
  const left = remainingCount(game);
  const total = scene.differences.length;
  const pillX = 468;
  const pillW = 344;
  roundedPath(ctx, pillX, 12, pillW, 56, 28);
  ctx.fillStyle = left === 0 ? "#2e7d5b" : "#2c3468";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,207,125,0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "800 38px " + SANS;
  const numberText = String(left);
  ctx.fillText(numberText, 640 - 108, 54);
  ctx.fillStyle = CREAM;
  ctx.font = "800 20px " + SANS;
  ctx.textAlign = "left";
  ctx.fillText(left === 1 ? "DIFFERENCE LEFT" : "DIFFERENCES LEFT", 640 - 82, 50);
  // Pips: one per difference, gold once found.
  const pipGap = 26;
  const pipsWidth = (total - 1) * pipGap;
  for (let i = 0; i < total; i++) {
    const x = 640 - pipsWidth / 2 + i * pipGap;
    const found = i < game.found.size;
    ctx.beginPath();
    ctx.arc(x, 86, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = found ? GOLD : "rgba(243,234,210,0.22)";
    ctx.fill();
    if (found) {
      ctx.strokeStyle = "#fff3cf";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Right of centre: score over the clock bar.
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(243,234,210,0.62)";
  ctx.font = "700 12px " + SANS;
  ctx.fillText("SCORE", 996, 28);
  ctx.fillStyle = CREAM;
  ctx.font = "800 30px " + SANS;
  ctx.fillText(String(game.score), 996, 58);
  if (game.streak >= 2) {
    ctx.fillStyle = "#ffb35c";
    ctx.font = "700 13px " + SANS;
    ctx.fillText("streak x" + game.streak, 996, 76);
  }
  drawClockBar(ctx, game, 830, 84, 166, 13);

  drawHintButton(ctx, game);
  drawButton(ctx, BUTTONS.pause, game.mode === "paused" ? "RESUME" : "PAUSE", "P", false);
}

function drawClockBar(ctx, game, x, y, w, h) {
  const fraction = clamp(game.timeLeft / game.totalTime, 0, 1);
  const urgent = game.timeLeft <= 20 && game.mode === "play";
  const pulse = urgent ? 0.72 + 0.28 * Math.sin(game.animTime * 7) : 1;
  roundedPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = "rgba(10,13,34,0.75)";
  ctx.fill();
  if (fraction > 0) {
    roundedPath(ctx, x, y, Math.max(h, w * fraction), h, h / 2);
    ctx.fillStyle = urgent ? "rgba(232,84,84," + pulse + ")" : fraction < 0.35 ? "#f2a65a" : "#7fc97f";
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(243,234,210,0.35)";
  ctx.lineWidth = 1.4;
  roundedPath(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = urgent ? "#ffb3b3" : CREAM;
  ctx.font = "800 12px " + SANS;
  ctx.fillText(formatClock(game.timeLeft), x + w / 2, y + h - 2.5);
}

function drawHintButton(ctx, game) {
  const rect = BUTTONS.hint;
  const cooling = hintCooldownFraction(game);
  drawButton(ctx, rect, "HINT", cooling > 0 ? Math.ceil(cooling * 20) + "s" : "H · -50", cooling > 0);
  if (cooling > 0) {
    ctx.save();
    roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.clip();
    ctx.fillStyle = "rgba(10,13,34,0.55)";
    ctx.fillRect(rect.x, rect.y, rect.w * cooling, rect.h);
    ctx.restore();
  }
  // Little lantern glyph left of the label.
  const lx = rect.x + 22;
  const ly = rect.y + rect.h / 2;
  const glowGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, 17);
  glowGrad.addColorStop(0, cooling > 0 ? "rgba(255,207,125,0.12)" : "rgba(255,207,125,0.55)");
  glowGrad.addColorStop(1, "rgba(255,207,125,0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(lx, ly, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cooling > 0 ? "#8a7a5c" : GOLD;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 7.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a2b";
  ctx.fillRect(lx - 3.4, ly - 12.4, 6.8, 3.4);
  ctx.fillRect(lx - 3.4, ly + 9, 6.8, 3.4);
}

export function drawButton(ctx, rect, label, sublabel, dimmed) {
  const grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  grad.addColorStop(0, dimmed ? "#333a6e" : "#3d478a");
  grad.addColorStop(1, dimmed ? "#262d5c" : "#2c3468");
  roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = dimmed ? "rgba(255,207,125,0.35)" : "rgba(255,207,125,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = dimmed ? "rgba(243,234,210,0.6)" : CREAM;
  ctx.font = "800 " + (rect.h > 54 ? 21 : 17) + "px " + SANS;
  const labelLift = sublabel ? (rect.h > 54 ? 1 : -3) : 7;
  ctx.fillText(label, rect.x + rect.w / 2 + (label === "HINT" ? 10 : 0), rect.y + rect.h / 2 + labelLift);
  if (sublabel) {
    ctx.fillStyle = "rgba(255,207,125,0.8)";
    ctx.font = "600 12px " + SANS;
    const subDrop = rect.h > 54 ? 19 : 14;
    ctx.fillText(sublabel, rect.x + rect.w / 2 + (label === "HINT" ? 10 : 0), rect.y + rect.h / 2 + subDrop);
  }
}

// ---------------------------------------------------------------------------
// The two pictures and everything marked on them
// ---------------------------------------------------------------------------

function drawPanel(ctx, game, panel) {
  const scene = currentScene(game);
  const originX = panel === 0 ? VIEW.leftX : VIEW.rightX;
  const originY = VIEW.panelY;

  // Frame shadow and gilt edge.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundedPath(ctx, originX - 3, originY - 3, VIEW.panelW + 6, VIEW.panelH + 6, 16);
  ctx.fillStyle = "#0d1130";
  ctx.fill();
  ctx.restore();
  roundedPath(ctx, originX - 3, originY - 3, VIEW.panelW + 6, VIEW.panelH + 6, 16);
  ctx.strokeStyle = "rgba(255,207,125,0.55)";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.save();
  roundedPath(ctx, originX, originY, VIEW.panelW, VIEW.panelH, 13);
  ctx.clip();
  ctx.translate(originX, originY);
  PAINTERS[scene.id](ctx, panel === 0 ? EMPTY_SET : variantSets[game.sceneIndex]);

  if (game.hintTarget) drawHintPulse(ctx, game);
  for (const diff of scene.differences) {
    if (game.found.has(diff.id)) drawFoundRing(ctx, game, diff);
  }
  for (const mark of game.wrongMarks) {
    if (mark.panel === panel) drawWrongMark(ctx, game, mark);
  }
  drawParticles(ctx, game, panel);
  if (game.mode === "play") {
    drawMouseRing(ctx, game, panel, originX, originY);
    if (game.cursor.visible) drawMagnifier(ctx, game.cursor.x, game.cursor.y);
  }
  ctx.restore();

  // Picture label tab.
  const label = panel === 0 ? "PICTURE 1" : "PICTURE 2";
  ctx.font = "800 13px " + SANS;
  const labelW = ctx.measureText(label).width + 26;
  roundedPath(ctx, originX + 12, originY + 12, labelW, 28, 14);
  ctx.fillStyle = "rgba(13,17,48,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,207,125,0.6)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.fillText(label, originX + 12 + labelW / 2, originY + 30.5);
}

function drawFoundRing(ctx, game, diff) {
  const born = game.ringBornAt.get(diff.id) ?? 0;
  const age = game.animTime - born;
  const pop = easeOutBack(clamp(age / 0.38, 0, 1));
  const radius = diff.r * 0.8 * (0.55 + 0.45 * pop);
  // Soft halo, white keyline, gold ring: readable on any scene colour.
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius + 5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,207,125,0.35)";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 7.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffb02e";
  ctx.lineWidth = 4.6;
  ctx.stroke();
  // Check badge at the ring's shoulder.
  const bx = diff.x + radius * 0.72;
  const by = diff.y - radius * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = "#2e9e6b";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(bx - 5.4, by + 0.4);
  ctx.lineTo(bx - 1.4, by + 4.6);
  ctx.lineTo(bx + 5.8, by - 4.4);
  ctx.stroke();
}

function drawHintPulse(ctx, game) {
  const hint = game.hintTarget;
  const age = game.animTime - hint.startedAt;
  const glowGrad = ctx.createRadialGradient(hint.x, hint.y, 0, hint.x, hint.y, 92);
  glowGrad.addColorStop(0, "rgba(255,220,140,0.4)");
  glowGrad.addColorStop(1, "rgba(255,220,140,0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(hint.x, hint.y, 92, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const phase = ((age * 0.85 + i / 3) % 1 + 1) % 1;
    const radius = 26 + phase * 74;
    ctx.beginPath();
    ctx.arc(hint.x, hint.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,220,140," + (0.95 * (1 - phase)).toFixed(3) + ")";
    ctx.lineWidth = 4.4 - phase * 2;
    ctx.setLineDash([12, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // A small lantern floating at the pulse centre.
  const bob = Math.sin(age * 5) * 3;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(hint.x, hint.y + bob, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a2b";
  ctx.fillRect(hint.x - 4.6, hint.y + bob - 16.6, 9.2, 4.4);
  ctx.fillRect(hint.x - 4.6, hint.y + bob + 12.4, 9.2, 4.4);
}

function drawWrongMark(ctx, game, mark) {
  const age = game.animTime - mark.startedAt;
  const alpha = clamp(1 - age / 0.9, 0, 1);
  const size = 17 * (0.7 + 0.3 * easeOutCubic(age / 0.16));
  ctx.lineCap = "round";
  for (const [color, width] of [["rgba(255,255,255," + alpha + ")", 10], ["rgba(220,60,60," + alpha + ")", 6]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mark.x - size, mark.y - size);
    ctx.lineTo(mark.x + size, mark.y + size);
    ctx.moveTo(mark.x + size, mark.y - size);
    ctx.lineTo(mark.x - size, mark.y + size);
    ctx.stroke();
  }
}

function drawParticles(ctx, game, panel) {
  for (const particle of game.particles) {
    if (particle.panel !== panel) continue;
    ctx.globalAlpha = clamp(particle.alpha ?? 1, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMouseRing(ctx, game, panel, originX, originY) {
  const x = game.mouse.x - originX;
  const y = game.mouse.y - originY;
  if (x < 0 || y < 0 || x > PANEL_W || y > PANEL_H) return;
  void panel;
  ctx.beginPath();
  ctx.arc(x, y, 27, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 27, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,207,125,0.55)";
  ctx.setLineDash([7, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255,207,125,0.9)";
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The keyboard magnifier, mirrored on both pictures. */
function drawMagnifier(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 31, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,240,200,0.1)";
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, 35.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 22);
  ctx.lineTo(x + 40, y + 40);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawMessageToast(ctx, game) {
  const message = game.message;
  ctx.font = "700 21px " + SANS;
  const textW = ctx.measureText(message.text).width;
  const w = Math.min(920, textW + 64);
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 72;
  roundedPath(ctx, x, y, w, 50, 25);
  ctx.fillStyle = message.kind === "wrong" ? "rgba(90,26,34,0.92)" : message.kind === "found" ? "rgba(24,74,52,0.92)" : "rgba(13,17,48,0.9)";
  ctx.fill();
  ctx.strokeStyle = message.kind === "wrong" ? "rgba(255,150,150,0.8)" : "rgba(255,207,125,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = CREAM;
  ctx.fillText(message.text, VIEW.width / 2, y + 33);
}

export function roundedPath(ctx, x, y, w, h, r) {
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

export { GOLD, CREAM, INK, SERIF, SANS };

// ---------------------------------------------------------------------------
// Menu and end-of-scene overlays
// ---------------------------------------------------------------------------

function drawMenu(ctx, game) {
  // Two lanterns hanging either side of the title.
  drawMenuLantern(ctx, 150, 66, 1.15, game.animTime);
  drawMenuLantern(ctx, VIEW.width - 150, 66, 1.15, game.animTime + 1.7);
  drawMenuLantern(ctx, 268, 40, 0.8, game.animTime + 0.9);
  drawMenuLantern(ctx, VIEW.width - 268, 40, 0.8, game.animTime + 2.6);

  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 72px " + SERIF;
  ctx.fillText("Twin Lanterns", VIEW.width / 2, 118);
  ctx.fillStyle = CREAM;
  ctx.font = "600 23px " + SANS;
  ctx.fillText("Spot the differences hiding between two pictures", VIEW.width / 2, 156);
  ctx.fillStyle = "rgba(243,234,210,0.66)";
  ctx.font = "16.5px " + SANS;
  ctx.fillText("Click a difference in either picture to ring it. Wrong marks cost 5 seconds — the lantern hint recharges slowly.", VIEW.width / 2, 186);
  if (game.score > 0) {
    ctx.fillStyle = GOLD;
    ctx.font = "800 18px " + SANS;
    ctx.fillText("Campaign score: " + game.score, VIEW.width / 2, 216);
  }

  SCENES.forEach((scene, index) => {
    const rect = menuCardRect(index);
    const hovered = pointInRect(game.mouse.x, game.mouse.y, rect);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = hovered ? 30 : 18;
    ctx.shadowOffsetY = 8;
    roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fillStyle = "#20275a";
    ctx.fill();
    ctx.restore();
    roundedPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
    ctx.strokeStyle = hovered ? GOLD : "rgba(255,207,125,0.4)";
    ctx.lineWidth = hovered ? 3.2 : 2;
    ctx.stroke();

    // A live miniature of the scene, centre-cropped into the card.
    ctx.save();
    roundedPath(ctx, rect.x + 8, rect.y + 8, rect.w - 16, 138, 11);
    ctx.clip();
    const scale = (rect.w - 16) / PANEL_W;
    ctx.translate(rect.x + 8, rect.y + 8 - (PANEL_H * scale - 138) / 2);
    ctx.scale(scale, scale);
    PAINTERS[scene.id](ctx, EMPTY_SET);
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = CREAM;
    ctx.font = "700 22px " + SERIF;
    ctx.fillText((index + 1) + ". " + scene.name, rect.x + 16, rect.y + 176);
    ctx.fillStyle = "rgba(243,234,210,0.68)";
    ctx.font = "15px " + SANS;
    ctx.fillText(scene.differences.length + " differences · " + formatClock(scene.seconds), rect.x + 16, rect.y + 202);
    drawStars(ctx, rect.x + rect.w - 76, rect.y + 196, 12, game.stars[index]);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(243,234,210,0.62)";
  ctx.font = "16px " + SANS;
  ctx.fillText("Mouse: click a difference   ·   Keyboard: arrows move the magnifier, Enter marks, H hint, P pause, R restart, 1–6 pick a scene", VIEW.width / 2, 772);
}

function drawMenuLantern(ctx, x, y, scale, phase) {
  const sway = Math.sin(phase * 1.4) * 4;
  ctx.strokeStyle = "rgba(243,234,210,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x + sway, y - 30 * scale);
  ctx.stroke();
  const glowGrad = ctx.createRadialGradient(x + sway, y, 0, x + sway, y, 62 * scale);
  glowGrad.addColorStop(0, "rgba(255,205,110,0.5)");
  glowGrad.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(x + sway, y, 62 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2a65a";
  ctx.beginPath();
  ctx.ellipse(x + sway, y, 21 * scale, 26 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(160,90,40,0.6)";
  ctx.lineWidth = 1.8;
  for (const f of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(x + sway, y, Math.abs(21 * scale * Math.cos(f * 1.4)) + 1, 26 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#7a4a2b";
  ctx.fillRect(x + sway - 8 * scale, y - 31 * scale, 16 * scale, 6 * scale);
  ctx.fillRect(x + sway - 8 * scale, y + 25 * scale, 16 * scale, 6 * scale);
}

export function drawStars(ctx, cx, cy, radius, earned) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * radius * 2.35;
    starPath(ctx, x, cy, radius);
    ctx.fillStyle = i < earned ? GOLD : "rgba(243,234,210,0.18)";
    ctx.fill();
    ctx.strokeStyle = i < earned ? "#fff3cf" : "rgba(243,234,210,0.35)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function starPath(ctx, cx, cy, radius) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * 0.46;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function dimScene(ctx, alpha) {
  ctx.fillStyle = "rgba(9,11,30," + alpha + ")";
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
}

function overlayCard(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 + 26;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  roundedPath(ctx, x, y, w, h, 22);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#2a3170");
  grad.addColorStop(1, "#1d2450");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  roundedPath(ctx, x, y, w, h, 22);
  ctx.strokeStyle = "rgba(255,207,125,0.8)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  return { x, y, w, h };
}

function drawCompleteOverlay(ctx, game) {
  const scene = currentScene(game);
  const victory = game.mode === "victory";
  dimScene(ctx, 0.52);
  const card = overlayCard(ctx, 560, 512);
  const cx = VIEW.width / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 46px " + SERIF;
  ctx.fillText(victory ? "Every Lantern Lit!" : "Scene Complete!", cx, card.y + 74);
  ctx.fillStyle = "rgba(243,234,210,0.78)";
  ctx.font = "18px " + SANS;
  ctx.fillText(
    victory
      ? "All " + SCENES.length + " scenes solved — sharp eyes."
      : scene.name + " solved with " + formatClock(game.timeLeft) + " to spare",
    cx,
    card.y + 106,
  );
  drawStars(ctx, cx, card.y + 158, 34, game.stars[game.sceneIndex]);

  const lines = [
    ["Time bonus", "+" + game.lastBonus],
    ["Scene score", String(game.lastSceneScore)],
    ["Mistakes · hints", game.mistakes + " · " + game.hintsUsed],
    ["Campaign score", String(game.score)],
  ];
  ctx.font = "600 20px " + SANS;
  lines.forEach(([label, value], i) => {
    const y = card.y + 218 + i * 38;
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(243,234,210,0.72)";
    ctx.fillText(label, card.x + 84, y);
    ctx.textAlign = "right";
    ctx.fillStyle = i === lines.length - 1 ? GOLD : CREAM;
    ctx.font = "800 21px " + SANS;
    ctx.fillText(value, card.x + card.w - 84, y);
    ctx.font = "600 20px " + SANS;
  });

  drawButton(ctx, BUTTONS.next, victory ? "BACK TO MENU" : "NEXT SCENE", victory ? "Enter" : "Enter", false);
  if (!victory) drawButton(ctx, BUTTONS.menuFromOverlay, "MENU", "M", false);
}

function drawGameOverOverlay(ctx, game) {
  const scene = currentScene(game);
  dimScene(ctx, 0.58);
  const card = overlayCard(ctx, 560, 512);
  const cx = VIEW.width / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb3b3";
  ctx.font = "700 48px " + SERIF;
  ctx.fillText("Time's Up", cx, card.y + 84);
  ctx.fillStyle = CREAM;
  ctx.font = "600 22px " + SANS;
  ctx.fillText(
    "You found " + game.found.size + " of " + scene.differences.length + " differences in " + scene.name + ".",
    cx,
    card.y + 132,
  );
  ctx.fillStyle = "rgba(243,234,210,0.72)";
  ctx.font = "18px " + SANS;
  ctx.fillText("The rings stay where you left them — study, then retry.", cx, card.y + 166);
  ctx.fillStyle = GOLD;
  ctx.font = "800 24px " + SANS;
  ctx.fillText("Campaign score: " + game.score, cx, card.y + 228);
  drawButton(ctx, BUTTONS.retry, "RETRY SCENE", "R", false);
  drawButton(ctx, BUTTONS.menuFromOverlay, "MENU", "M", false);
}

function drawPauseOverlay(ctx, game) {
  dimScene(ctx, 0.66);
  const card = overlayCard(ctx, 480, 360);
  const cx = VIEW.width / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 44px " + SERIF;
  ctx.fillText("Paused", cx, card.y + 80);
  ctx.fillStyle = "rgba(243,234,210,0.78)";
  ctx.font = "18px " + SANS;
  ctx.fillText(currentScene(game).name + " · " + remainingCount(game) + " differences left · " + formatClock(game.timeLeft), cx, card.y + 118);
  drawButton(ctx, BUTTONS.resume, "RESUME", "P", false);
  drawButton(ctx, BUTTONS.menuFromPause, "MENU", "M", false);
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
