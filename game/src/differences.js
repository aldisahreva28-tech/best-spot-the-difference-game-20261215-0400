// The campaign: six scenes in rising difficulty, and every difference that
// hides between each pair of pictures. Coordinates are in panel space
// (604x656, origin at a panel's top-left) and match the painters in
// scenes.js, where each id switches exactly one painted detail. The radius
// is the forgiving click target around that detail; the label is what the
// game congratulates you with when you find it.

export const SCENES = [
  {
    id: "harbor",
    name: "Harbor Dawn",
    tagline: "First light over the boats",
    seconds: 150,
    differences: [
      { id: "sun-rays", x: 420, y: 96, r: 54, label: "The sun lost its rays" },
      { id: "extra-bird", x: 150, y: 86, r: 36, label: "One gull too many" },
      { id: "flag-color", x: 549, y: 106, r: 32, label: "The lighthouse flag changed colour" },
      { id: "window-lit", x: 128, y: 344, r: 34, label: "A cottage window lit up" },
      { id: "lighthouse-band", x: 536, y: 357, r: 42, label: "A lighthouse stripe turned teal" },
      { id: "sail-color", x: 322, y: 492, r: 46, label: "The middle sail changed colour" },
      { id: "buoy", x: 210, y: 578, r: 38, label: "The buoy drifted away" },
      { id: "crate", x: 469, y: 547, r: 40, label: "An extra crate on the pier" },
    ],
  },
  {
    id: "market",
    name: "Market Morning",
    tagline: "Stalls, bunting and one sleepy cat",
    seconds: 150,
    differences: [
      { id: "bunting-flag", x: 204, y: 190, r: 34, label: "A pennant changed colour" },
      { id: "balloon", x: 398, y: 242, r: 40, label: "A balloon appeared" },
      { id: "tower-clock", x: 290, y: 296, r: 36, label: "The tower clock tells another hour" },
      { id: "awning-color", x: 116, y: 330, r: 44, label: "The left awning changed colour" },
      { id: "stall-sign", x: 488, y: 394, r: 36, label: "The sign's sun became a moon" },
      { id: "apples", x: 262, y: 446, r: 40, label: "The apples turned green" },
      { id: "cat", x: 86, y: 600, r: 44, label: "The market cat wandered off" },
      { id: "barrel", x: 498, y: 566, r: 40, label: "A third barrel joined the stack" },
    ],
  },
  {
    id: "garden",
    name: "Garden Cottage",
    tagline: "Thatch, sunflowers and smoke",
    seconds: 145,
    differences: [
      { id: "smoke", x: 428, y: 92, r: 46, label: "The chimney smoke thinned out" },
      { id: "sunflower", x: 92, y: 310, r: 42, label: "Another sunflower bloomed" },
      { id: "curtain", x: 238, y: 374, r: 36, label: "The curtains changed colour" },
      { id: "tree-apples", x: 498, y: 405, r: 54, label: "The tree's apples turned gold" },
      { id: "door-color", x: 312, y: 450, r: 42, label: "The cottage door changed colour" },
      { id: "butterfly", x: 330, y: 520, r: 36, label: "A butterfly came to visit" },
      { id: "watering-can", x: 424, y: 604, r: 42, label: "The watering can changed colour" },
      { id: "flower-patch", x: 122, y: 614, r: 42, label: "A flower patch changed colour" },
    ],
  },
  {
    id: "library",
    name: "Library Corner",
    tagline: "Lamplight, ladders and a quiet cat",
    seconds: 150,
    differences: [
      { id: "wall-clock", x: 302, y: 52, r: 38, label: "The wall clock tells another time" },
      { id: "window-moon", x: 330, y: 144, r: 40, label: "The moon waned to a crescent" },
      { id: "book-spine", x: 110, y: 240, r: 42, label: "One book spine turned cream" },
      { id: "sill-plant", x: 248, y: 282, r: 44, label: "The sill plant flowered" },
      { id: "ladder-scarf", x: 175, y: 336, r: 42, label: "A scarf hangs on the ladder" },
      { id: "lamp", x: 404, y: 337, r: 46, label: "The lamp went out" },
      { id: "globe", x: 501, y: 448, r: 50, label: "The globe's lands turned green" },
      { id: "chair-cat", x: 216, y: 450, r: 44, label: "The chair cat slipped away" },
      { id: "teacup", x: 308, y: 486, r: 30, label: "An extra teacup appeared" },
    ],
  },
  {
    id: "festival",
    name: "Night Festival",
    tagline: "Ferris wheel, lanterns and fireworks",
    seconds: 145,
    differences: [
      { id: "bright-star", x: 250, y: 70, r: 34, label: "A bright star appeared" },
      { id: "moon-phase", x: 512, y: 92, r: 46, label: "The moon waned to a crescent" },
      { id: "firework", x: 392, y: 96, r: 56, label: "The firework changed colour" },
      { id: "lantern", x: 118, y: 108, r: 42, label: "Another lantern drifted up" },
      { id: "cabin-color", x: 307, y: 218, r: 40, label: "A Ferris cabin changed colour" },
      { id: "bulb-color", x: 456, y: 280, r: 32, label: "One bulb turned violet" },
      { id: "festival-window", x: 556, y: 413, r: 32, label: "A window lit up" },
      { id: "stall-stars", x: 492, y: 482, r: 38, label: "The stall sign lost a star" },
      { id: "pennant", x: 186, y: 576, r: 34, label: "A pennant is missing" },
    ],
  },
  {
    id: "mountain",
    name: "Mountain Village",
    tagline: "Aurora over the frozen lake",
    seconds: 150,
    differences: [
      { id: "north-star", x: 90, y: 70, r: 34, label: "The north star appeared" },
      { id: "aurora", x: 310, y: 150, r: 50, label: "A second aurora band appeared" },
      { id: "snowcap", x: 486, y: 248, r: 42, label: "The right peak lost its snow cap" },
      { id: "cabin-smoke", x: 540, y: 352, r: 42, label: "The cabin smoke thinned out" },
      { id: "roof-snow", x: 478, y: 420, r: 46, label: "The roof snow melted away" },
      { id: "pine-tree", x: 320, y: 440, r: 50, label: "A pine tree is missing" },
      { id: "cabin-window", x: 166, y: 466, r: 34, label: "A cabin window went dark" },
      { id: "snowman-scarf", x: 262, y: 522, r: 36, label: "The snowman's scarf changed colour" },
      { id: "path-lantern", x: 386, y: 584, r: 36, label: "An extra path lantern appeared" },
      { id: "sled", x: 452, y: 606, r: 42, label: "The sled changed colour" },
    ],
  },
];

/** Total differences across the whole campaign. */
export const TOTAL_DIFFERENCES = SCENES.reduce((sum, scene) => sum + scene.differences.length, 0);
