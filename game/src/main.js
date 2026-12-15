// Twin Lanterns — a spot-the-difference campaign in six illustrated scenes.
//
// Two near-identical pictures sit side by side; a handful of details differ
// between them. Click a difference in either picture to ring it on both,
// before the clock runs out. Wrong marks cost five seconds, a streak of
// finds climbs the score, and the hint lantern glows near one hiding
// difference while it recharges.
//
// This file wires the pieces together: state.js holds the rules, scenes.js
// paints the pictures, differences.js lists what hides in them, render.js
// draws the frame, input.js listens, audio.js synthesises the cues, and
// shots.js composes the deterministic screenshot states.

import { VIEW, createGame, updateGame } from "./state.js";
import { renderGame } from "./render.js";
import { attachInput } from "./input.js";
import { applyShotFromUrl } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const game = createGame();

// A ?shot= visit composes a frozen screenshot state; a plain visit opens
// on the menu of scenes.
applyShotFromUrl(game);
attachInput(canvas, game);

// Crisp lines on high-density displays: the backing store grows with the
// device pixel ratio while every drawing coordinate stays logical.
function fitCanvasToDisplay() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(VIEW.width * ratio);
  canvas.height = Math.round(VIEW.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
fitCanvasToDisplay();
window.addEventListener("resize", fitCanvasToDisplay);

// Never let the clock run while the player cannot see the pictures.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.mode === "play" && !game.shotMode) {
    game.mode = "paused";
  }
});

let lastTimestamp = performance.now();

function frame(now) {
  // Clamp long gaps (tab switches) so the clock never leaps.
  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;
  // Screenshot states stay frozen at their composed moment.
  if (!game.shotMode) updateGame(game, dt);
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
canvas.focus();
