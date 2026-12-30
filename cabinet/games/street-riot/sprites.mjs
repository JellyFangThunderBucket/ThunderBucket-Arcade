// Runtime atlas. Coordinates in the pose table are local to a 90-pixel fighter,
// measured from the planted foot. Interpolated keys are rasterized at 1×.
const OUT = "#15121c";
const FRAME_W = 176,
  FRAME_H = 124,
  ANCHOR_X = 82,
  ANCHOR_Y = 105;
const COLS = 8;
const idle = [
  0, 0, -12, -52, -2, -64, 13, -51, 21, -67, -16, -20, -24, 0, 14, -21, 25, 0,
];
const poses = {
  // lean and dip, rear arm, front arm, rear leg, front leg (joint then endpoint).
  idle: [
    idle,
    [
      1, -2, -10, -52, -1, -65, 14, -53, 22, -68, -15, -20, -24, 0, 15, -21, 25,
      0,
    ],
    idle,
  ],
  walk: [
    [
      -3, 0, -10, -49, 5, -54, 13, -46, 6, -53, -20, -20, -30, 0, 18, -21, 29,
      0,
    ],
    [0, -3, -9, -51, 1, -62, 11, -47, 17, -57, -6, -22, -1, -8, 8, -20, 9, 0],
    [
      0, 0, -11, -48, -17, -57, 14, -46, 24, -55, 18, -22, 27, 0, -12, -20, -23,
      0,
    ],
    [
      0, -2, -8, -49, -3, -60, 13, -48, 20, -56, 7, -20, 6, 0, -12, -21, -8,
      -12,
    ],
  ],
  crouch: [
    [
      4, 22, -12, -34, 2, -41, 12, -35, 22, -43, -18, -12, -20, 0, 20, -15, 24,
      0,
    ],
  ],
  guard: [
    [
      -5, 0, -16, -47, -6, -65, 11, -54, 14, -80, -16, -20, -23, 0, 12, -19, 21,
      0,
    ],
    [
      -6, 1, -15, -46, -6, -65, 12, -53, 15, -80, -16, -21, -23, 0, 12, -20, 21,
      0,
    ],
  ],
  lowGuard: [
    [
      -2, 22, -14, -33, -7, -45, 10, -32, 16, -54, -17, -12, -22, 0, 17, -13,
      24, 0,
    ],
  ],
  dash: [
    [
      16, 6, -18, -46, -25, -40, 17, -48, 29, -61, -20, -19, -35, -5, 21, -24,
      31, 0,
    ],
    [
      19, 2, -15, -50, -23, -49, 18, -49, 36, -64, -24, -19, -36, 0, 24, -27,
      27, -13,
    ],
  ],
  backdash: [
    [
      -14, 3, -22, -50, -17, -63, 5, -50, 12, -63, -20, -21, -30, 0, 15, -21,
      24, -10,
    ],
    [
      -18, 1, -24, -44, -29, -52, -1, -46, 12, -56, -20, -19, -32, -3, 15, -24,
      25, 0,
    ],
  ],
  jumpStart: [
    [
      5, 17, -13, -39, -2, -53, 13, -43, 24, -57, -16, -17, -25, 0, 15, -16, 25,
      0,
    ],
  ],
  rise: [
    [
      3, -2, -11, -55, -6, -70, 6, -59, 15, -77, -15, -30, -14, -8, 22, -31, 15,
      -16,
    ],
    [
      3, -3, -17, -53, -8, -68, 9, -59, 14, -73, -15, -33, -20, -14, 19, -32,
      10, -18,
    ],
  ],
  fall: [
    [
      1, 2, -19, -50, -26, -59, 18, -45, 27, -53, -15, -22, -21, -6, 18, -19,
      19, -2,
    ],
    [
      2, 3, -17, -50, -23, -62, 16, -46, 25, -55, -16, -22, -16, -4, 16, -20,
      20, -5,
    ],
  ],
  land: [
    [
      7, 13, -15, -38, -21, -47, 16, -39, 23, -51, -14, -15, -25, 0, 15, -18,
      24, 0,
    ],
    idle,
  ],
  hit: [
    [
      -16, 2, -21, -53, -29, -46, 9, -49, 20, -36, -21, -20, -28, 0, 11, -20,
      23, -5,
    ],
    [
      -9, 2, -17, -55, -25, -50, 13, -47, 24, -39, -18, -20, -25, 0, 13, -20,
      20, 0,
    ],
  ],
  down: [
    [
      -21, 41, -32, -34, -37, -29, 7, -16, 20, -10, 17, -13, 37, -9, 15, -8, 44,
      0,
    ],
  ],
  ko: [
    [
      -23, 22, -32, -42, -41, -36, 0, -44, 9, -36, -5, -21, 18, -6, 17, -21, 34,
      -2,
    ],
    [
      -29, 40, -38, -29, -45, -21, 5, -18, 22, -6, 9, -11, 34, -5, 20, -7, 41,
      0,
    ],
    [
      -32, 49, -39, -19, -46, -12, 0, -14, 16, -2, 10, -7, 34, -2, 21, -4, 43,
      0,
    ],
  ],
  wake: [
    [
      -15, 24, -22, -31, -33, -20, 7, -26, 18, -33, -18, -11, -26, 0, 18, -14,
      25, 0,
    ],
    idle,
  ],
  victory: [
    [
      1, -2, -10, -47, -11, -35, 16, -55, 15, -82, -14, -20, -22, 0, 13, -19,
      23, 0,
    ],
    [
      -1, -4, -10, -46, -12, -38, 13, -62, 13, -95, -14, -20, -22, 0, 13, -19,
      23, 0,
    ],
    [
      1, -2, -10, -47, -11, -35, 16, -56, 15, -87, -14, -20, -22, 0, 13, -19,
      23, 0,
    ],
  ],
  entrance: [
    [
      -2, -3, -13, -48, -14, -33, 14, -49, 16, -34, -13, -21, -21, 0, 13, -21,
      19, 0,
    ],
    idle,
  ],
  jab: [
    [
      -3, 1, -13, -50, -10, -65, 10, -52, 17, -63, -14, -22, -25, 0, 15, -22,
      24, 0,
    ],
    [
      12, 1, -10, -48, 3, -61, 31, -60, 55, -63, -13, -21, -24, 0, 22, -22, 31,
      0,
    ],
    idle,
  ],
  punch: [
    [
      -8, 2, -18, -50, -27, -49, 11, -56, 17, -62, -15, -21, -25, 0, 13, -21,
      26, 0,
    ],
    [
      13, 4, -7, -49, 4, -57, 33, -57, 58, -60, -14, -22, -28, 0, 22, -25, 32,
      0,
    ],
    idle,
  ],
  hook: [
    [
      -13, 4, -21, -49, -28, -58, 7, -50, 12, -60, -19, -21, -29, 0, 16, -21,
      24, 0,
    ],
    [
      16, 3, -5, -52, 8, -67, 37, -52, 51, -64, -16, -22, -28, 0, 21, -22, 31,
      0,
    ],
    [
      10, 7, 1, -52, 12, -59, 25, -45, 31, -51, -17, -22, -26, 0, 22, -21, 29,
      0,
    ],
    idle,
  ],
  hammer: [
    [
      -13, -3, -20, -48, -23, -82, 3, -56, 9, -89, -16, -21, -27, 0, 16, -21,
      24, 0,
    ],
    [
      18, 11, -6, -41, 7, -51, 36, -60, 57, -44, -16, -20, -28, 0, 24, -23, 32,
      0,
    ],
    [
      15, 15, -7, -39, 8, -48, 30, -38, 45, -26, -15, -20, -26, 0, 23, -20, 32,
      0,
    ],
    idle,
  ],
  kick: [
    [
      -11, -2, -19, -57, -23, -63, 6, -53, 13, -60, -16, -19, -24, 0, 22, -39,
      14, -27,
    ],
    [
      -12, 1, -27, -51, -37, -49, 4, -51, 13, -66, -13, -18, -14, 0, 28, -54,
      63, -57,
    ],
    [
      -4, 6, -21, -50, -24, -61, 9, -54, 20, -65, -16, -19, -23, 0, 24, -29, 23,
      -17,
    ],
    idle,
  ],
  sweep: [
    [
      10, 24, -15, -29, -27, -23, 8, -33, 19, -45, -15, -13, -25, 0, 19, -15,
      31, -9,
    ],
    [
      4, 28, -18, -26, -26, -17, 8, -34, 13, -39, -16, -8, -22, 0, 26, -16, 61,
      -18,
    ],
    idle,
  ],
  knee: [
    [
      -5, -3, -18, -51, -22, -64, 9, -59, 19, -69, -16, -23, -20, -6, 20, -28,
      17, -21,
    ],
    [
      13, -2, -12, -55, -3, -66, 16, -54, 25, -70, -11, -26, -28, -13, 37, -50,
      26, -37,
    ],
    idle,
  ],
  drive: [
    [
      -7, 7, -16, -39, -21, -46, 13, -54, 21, -64, -16, -19, -27, 0, 17, -20,
      25, 0,
    ],
    [
      20, 8, -6, -39, 7, -53, 35, -58, 46, -65, -17, -20, -32, 0, 25, -23, 34,
      0,
    ],
    [
      12, 6, -10, -41, 4, -53, 24, -51, 30, -54, -14, -20, -23, 0, 23, -20, 27,
      0,
    ],
    idle,
  ],
  throw: [
    [
      -7, 4, -12, -42, -8, -55, 8, -48, 18, -54, -18, -18, -27, 0, 16, -20, 27,
      0,
    ],
    [
      12, 7, 14, -53, 41, -52, 28, -48, 48, -49, -12, -18, -26, 0, 21, -22, 31,
      0,
    ],
    [
      -13, 14, -12, -37, -1, -26, 16, -43, 33, -28, -18, -17, -28, 0, 20, -22,
      32, 0,
    ],
    idle,
  ],
  cast: [
    [
      -12, 1, -19, -50, -27, -60, 8, -51, 5, -64, -12, -18, -28, 0, 11, -19, 25,
      0,
    ],
    [
      13, 4, 11, -49, 47, -53, 31, -54, 56, -58, -15, -22, -29, 0, 21, -21, 33,
      0,
    ],
    idle,
  ],
  super: [
    [
      -13, -4, -20, -52, -26, -64, 9, -57, 14, -68, -18, -20, -28, 0, 15, -19,
      24, 0,
    ],
    [
      13, 3, -8, -51, 9, -65, 32, -54, 58, -60, -15, -21, -28, 0, 21, -22, 31,
      0,
    ],
    [
      -9, 4, -19, -52, -24, -67, 4, -50, 16, -67, -23, -20, -29, 0, 18, -29, 24,
      -12,
    ],
    [
      15, 7, 27, -54, 60, -54, 11, -48, 23, -61, -15, -22, -29, 0, 21, -22, 32,
      0,
    ],
    [
      -5, 1, -21, -58, -21, -75, 7, -55, 9, -73, -19, -21, -26, 0, 19, -23, 25,
      0,
    ],
    [
      22, 6, -1, -44, 13, -61, 40, -51, 68, -56, -14, -20, -30, 0, 25, -23, 35,
      0,
    ],
    idle,
  ],
};

const cycle = new Set([
  "idle",
  "walk",
  "guard",
  "dash",
  "rise",
  "fall",
  "backdash",
]);
const attackAnim = new Set([
  "jab",
  "punch",
  "hook",
  "hammer",
  "kick",
  "sweep",
  "knee",
  "drive",
  "throw",
  "cast",
  "super",
]);
const atlas = new Map();
const sequence = Object.freeze({
  idle: 6,
  walk: 8,
  dash: 4,
  backdash: 4,
  rise: 4,
  fall: 4,
  guard: 3,
  lowGuard: 1,
  crouch: 1,
  jumpStart: 1,
  land: 3,
  hit: 5,
  down: 1,
  ko: 6,
  wake: 4,
  victory: 8,
  entrance: 5,
  jab: 5,
  punch: 6,
  hook: 8,
  hammer: 8,
  kick: 8,
  sweep: 6,
  knee: 6,
  drive: 8,
  throw: 8,
  cast: 6,
  super: 16,
});
const look = {
  cody: {
    top: ["#49252a", "#713232", "#a04840", "#d96e55"],
    pants: ["#1d202b", "#323647", "#444959", "#686873"],
    bare: true,
    neck: true,
    tattoo: true,
    bulk: 1,
  },
  rook: {
    top: ["#28252b", "#454344", "#66605a", "#8e795d"],
    pants: ["#221f29", "#3d373b", "#56504b", "#74706a"],
    straps: true,
    gloves: true,
    bulk: 1.23,
  },
  vesper: {
    top: ["#241f38", "#3b3152", "#584970", "#8978a0"],
    pants: ["#1b1b30", "#322c48", "#474261", "#746987"],
    scarf: true,
    fringe: true,
    bulk: 0.79,
  },
  sable: {
    top: ["#1e282e", "#2d434a", "#446269", "#648783"],
    pants: ["#1a232e", "#253846", "#3b5363", "#5e737c"],
    braid: true,
    gloves: true,
    bulk: 0.82,
  },
  ember: {
    top: ["#54282a", "#84412f", "#b75937", "#e7804c"],
    pants: ["#30252a", "#4d3432", "#694845", "#8e5849"],
    bare: true,
    straps: true,
    curls: true,
    bulk: 0.91,
  },
  glacier: {
    top: ["#313748", "#555f79", "#7f91a4", "#b0bac1"],
    pants: ["#26304a", "#3b5064", "#5b7389", "#8ba2aa"],
    coat: true,
    bulk: 1,
  },
  codex: {
    top: ["#26372e", "#415747", "#5c775e", "#859773"],
    pants: ["#22302c", "#38473d", "#4e5d51", "#747f69"],
    goggles: true,
    gloves: true,
    bulk: 1,
  },
  founder: {
    top: ["#24242c", "#393741", "#544d51", "#77706c"],
    pants: ["#21242a", "#34343c", "#4e4a4f", "#665e61"],
    coat: true,
    mask: true,
    bulk: 1.12,
  },
};

function box(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function shape(g, color, pts) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++)
    g.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  g.closePath();
  g.fill();
}
function strip(g, a, b, start, end, colors, back = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy) || 1,
    nx = -dy / length,
    ny = dx / length;
  const p = (point, r) => [point[0] + nx * r, point[1] + ny * r];
  const q = (aa, bb) => [a[0] + dx * aa + nx * bb, a[1] + dy * aa + ny * bb];
  shape(g, OUT, [
    p(a, -start - 1),
    p(a, start + 1),
    p(b, end + 1),
    p(b, -end - 1),
  ]);
  shape(g, colors[back ? 0 : 1], [
    p(a, -start),
    p(a, start),
    p(b, end),
    p(b, -end),
  ]);
  shape(g, colors[2], [
    p(a, -start * 0.82),
    p(a, start * 0.16),
    p(b, end * 0.28),
    p(b, -end * 0.76),
  ]);
  if (!back) {
    shape(g, colors[3], [
      q(0.1, -start * 0.72),
      q(0.16, -start * 0.29),
      q(0.7, -end * 0.23),
      q(0.9, -end * 0.57),
    ]);
    shape(g, colors[0], [
      q(0.57, start * 0.35),
      q(0.65, start * 0.74),
      q(0.88, end * 0.8),
    ]);
  }
}
function rounded(g, color, x, y, w, h) {
  shape(g, color, [
    [x + 2, y],
    [x + w - 2, y],
    [x + w, y + 2],
    [x + w, y + h - 2],
    [x + w - 2, y + h],
    [x + 2, y + h],
    [x, y + h - 2],
    [x, y + 2],
  ]);
}
function blend(keys, phase) {
  if (keys.length === 1) return keys[0];
  const t = Math.min(keys.length - 1, phase * (keys.length - 1));
  const prev = keys[Math.floor(t)],
    next = keys[Math.min(keys.length - 1, Math.ceil(t))];
  return prev.map((x, i) => x + (next[i] - x) * (t % 1));
}
function poseFor(key, phase) {
  if (key === "block") key = "guard";
  if (key === "back") key = "walk";
  const keys = poses[key] ?? poses.idle;
  return blend(cycle.has(key) ? [...keys, keys[0]] : keys, phase);
}
function skinTattoo(g, x, y, c) {
  shape(g, c, [
    [x - 6, y],
    [x - 3, y + 1],
    [x - 1, y + 5],
    [x + 5, y + 1],
    [x + 6, y - 1],
    [x + 2, y + 1],
    [x + 1, y + 3],
    [x - 1, y + 1],
  ]);
  box(g, c, x - 1, y + 5, 2, 5);
  box(g, c, x - 4, y + 7, 3, 1);
  box(g, c, x + 1, y + 8, 4, 1);
}

function raster(g, f, costume, key, phase) {
  const detail = look[f.id];
  const color = costume ? f.alt : f.color;
  const skin = f.skin,
    pants = detail.pants,
    top = detail.bare ? skin : detail.top;
  const sc = f.height / 86,
    bulk = detail.bulk;
  let [
    lean,
    dip,
    ex,
    ey,
    hx,
    hy,
    fx,
    fy,
    gx,
    gy,
    kx,
    ky,
    tx,
    ty,
    lx,
    ly,
    ux,
    uy,
  ] = poseFor(key, phase);
  if (key === "idle" && f.id === "rook") {
    gx += 5;
    hy += 7;
  }
  if (key === "idle" && f.id === "glacier") {
    gx += 7;
    gy += 4;
  }
  if (key === "idle" && f.id === "vesper") {
    lean += 3;
    ey += 5;
    hy += 4;
  }
  if (key === "ko") dip += 3;
  const head = [lean - 2, -76 + dip];
  const shoulder = [lean, -61 + dip];
  const hip = [lean * 0.34, -39 + dip * 0.64];
  const waist = [lean * 0.66, -49 + dip * 0.84];
  const handPal =
    detail.gloves || detail.coat
      ? ["#242633", "#3e4351", color, "#d9c2a8"]
      : skin;
  const trouser = costume ? [pants[0], pants[1], color, pants[3]] : pants;
  g.save();
  g.translate(ANCHOR_X, ANCHOR_Y);
  g.scale(sc, sc);

  function leg(start, knee, ankle, back) {
    strip(g, start, knee, 10 * bulk, 7 * bulk, trouser, back);
    strip(g, knee, ankle, 7 * bulk, 4.5 * bulk, trouser, back);
    shape(g, pants[0], [
      [knee[0] - 3, knee[1] - 4],
      [knee[0] + 6, knee[1] - 1],
      [knee[0] + 2, knee[1] + 2],
      [knee[0] - 5, knee[1] + 1],
    ]);
    const [x, y] = ankle;
    const foot = f.id === "rook" ? 15 : f.id === "sable" ? 11 : 13;
    shape(g, OUT, [
      [x - 7, y - 9],
      [x + 3, y - 9],
      [x + 4, y - 6],
      [x + foot - 2, y - 5],
      [x + foot, y - 2],
      [x + foot, y],
      [x - 8, y],
    ]);
    shape(g, back ? "#30313a" : "#51505a", [
      [x - 6, y - 8],
      [x + 2, y - 8],
      [x + 4, y - 5],
      [x + foot - 2, y - 4],
      [x + foot - 1, y - 2],
      [x - 6, y - 2],
    ]);
    box(g, back ? "#655b5b" : "#a29481", x - 5, y - 2, foot + 4, 1);
    if (!back) {
      box(g, color, x - 4, y - 7, 5, 2);
      box(g, "#beb4a0", x + 4, y - 4, 4, 1);
    }
  }
  function arm(start, elbow, hand, back) {
    const clothed = detail.coat || detail.goggles;
    const sleeve = clothed ? detail.top : skin;
    strip(g, start, elbow, 8.5 * bulk, 6 * bulk, sleeve, back);
    strip(
      g,
      elbow,
      hand,
      6.5 * bulk,
      4.4 * bulk,
      clothed ? sleeve : skin,
      back,
    );
    const [x, y] = hand;
    const size = Math.round(10 * bulk);
    rounded(g, OUT, x - 5, y - 5, size + 2, size);
    rounded(g, handPal[back ? 1 : 2], x - 4, y - 4, size, size - 1);
    box(g, handPal[3], x - 2, y - 4, size - 4, 2);
    box(g, handPal[0], x + 3, y, 2, size - 5);
    box(g, detail.goggles ? color : "#dbbf9a", x - 6, y + 2, 3, 4);
    if (!back && detail.tattoo)
      skinTattoo(g, elbow[0], elbow[1] - 8, "#573a39");
  }

  if (detail.scarf || detail.coat) {
    const [x, y] = shoulder;
    const drift = Math.sin(phase * 6.28) * 4;
    shape(g, OUT, [
      [x - 10, y - 2],
      [x - 19, y + 2],
      [x - 26 - drift, y + 14],
      [x - 34 - drift, y + 25],
      [x - 15, y + 17],
      [x + 1, y + 2],
    ]);
    shape(g, detail.top[1], [
      [x - 10, y],
      [x - 21, y + 7],
      [x - 30 - drift, y + 22],
      [x - 17, y + 15],
    ]);
    shape(g, color, [
      [x - 10, y],
      [x - 23, y + 8],
      [x - 26 - drift, y + 17],
      [x - 20, y + 15],
    ]);
  }
  leg([hip[0] - 6, hip[1]], [kx, ky], [tx, ty], true);
  arm([shoulder[0] - 11 * bulk, shoulder[1] - 2], [ex, ey], [hx, hy], true);

  const sw = 17 * bulk,
    hw = 12 * bulk;
  const [sx, sy] = shoulder,
    [wx, wy] = waist,
    [bx, by] = hip;
  shape(g, OUT, [
    [sx - sw - 1, sy - 5],
    [head[0] - 6, head[1] + 5],
    [sx + sw + 1, sy - 5],
    [sx + sw, sy + 7],
    [wx + hw, wy + 4],
    [bx + hw + 2, by + 2],
    [bx + hw - 1, by + 8],
    [bx - hw - 4, by + 7],
    [wx - hw - 3, wy + 3],
    [sx - sw - 2, sy + 6],
  ]);
  shape(g, top[1], [
    [sx - sw, sy - 4],
    [head[0] - 5, head[1] + 8],
    [sx + sw, sy - 4],
    [sx + sw - 1, sy + 5],
    [wx + hw - 1, wy + 4],
    [bx + hw, by + 3],
    [bx - hw - 3, by + 4],
    [wx - hw - 1, wy + 1],
    [sx - sw, sy + 5],
  ]);
  shape(g, top[2], [
    [sx - sw + 4, sy - 4],
    [head[0] - 5, head[1] + 9],
    [head[0] + 6, head[1] + 9],
    [sx + sw - 3, sy - 3],
    [sx + sw - 5, sy + 4],
    [wx + 7, wy + 2],
    [bx + 6, by + 3],
    [bx - hw + 2, by + 3],
    [wx - hw + 1, wy - 1],
  ]);
  shape(g, top[3], [
    [sx - sw + 4, sy - 3],
    [sx - 4, sy - 1],
    [sx - 4, sy + 3],
    [sx - sw + 2, sy + 3],
  ]);
  shape(g, top[3], [
    [sx + 2, sy - 3],
    [sx + sw - 2, sy - 4],
    [sx + sw - 5, sy + 1],
    [sx + 5, sy + 4],
  ]);
  shape(g, top[0], [
    [sx - 2, sy + 6],
    [sx + 2, sy + 6],
    [wx + 1, wy - 2],
    [wx - 2, wy + 2],
    [wx - 5, wy - 1],
  ]);
  box(g, top[1], wx - 7, wy - 4, 5, 1);
  box(g, top[3], wx - 6, wy - 3, 4, 2);
  box(g, top[1], wx - 7, wy + 1, 5, 1);

  if (detail.tattoo) {
    skinTattoo(g, sx - 7, sy + 4, "#493034");
    skinTattoo(g, sx + 8, sy + 4, "#533436");
    box(g, "#593a39", wx - 2, wy + 2, 3, 4);
  }
  if (detail.straps || detail.coat || detail.goggles) {
    for (const sign of [-1, 1]) {
      shape(g, color, [
        [sx + sign * (sw - 5), sy - 4],
        [sx + sign * (sw - 2), sy - 2],
        [bx + sign * 7, by + 3],
        [bx + sign * 4, by + 3],
      ]);
      box(g, "#bdb1a0", sx + sign * (sw - 6), sy + 5, 3, 2);
    }
  } else if (!detail.bare) {
    shape(g, color, [
      [head[0] + 3, head[1] + 9],
      [head[0] + 7, head[1] + 7],
      [sx + 15, sy + 4],
      [wx - 6, wy + 4],
      [wx - 9, wy + 3],
    ]);
  }
  box(g, pants[0], bx - hw - 1, by, hw * 2 + 3, 6);
  box(g, color, bx - hw, by + 1, hw * 2 + 1, 2);
  box(g, "#cbb893", bx + 4, by + 2, 4, 3);
  leg([hip[0] + 7, hip[1] + 1], [lx, ly], [ux, uy], false);

  const [x, y] = head;
  const hxw = f.id === "rook" ? 12 : 10;
  shape(g, OUT, [
    [x - hxw, y - 13],
    [x - hxw + 5, y - 17],
    [x + 5, y - 17],
    [x + 11, y - 13],
    [x + 12, y - 6],
    [x + 15, y - 4],
    [x + 15, y],
    [x + 11, y + 1],
    [x + 11, y + 6],
    [x + 5, y + 9],
    [x - 5, y + 7],
    [x - hxw, y + 3],
    [x - hxw - 1, y - 5],
  ]);
  shape(g, skin[1], [
    [x - hxw + 1, y - 12],
    [x - hxw + 5, y - 15],
    [x + 6, y - 15],
    [x + 10, y - 11],
    [x + 11, y - 5],
    [x + 14, y - 3],
    [x + 13, y],
    [x + 10, y + 1],
    [x + 10, y + 5],
    [x + 5, y + 8],
    [x - 5, y + 6],
    [x - hxw + 1, y + 2],
  ]);
  shape(g, skin[2], [
    [x - 4, y - 14],
    [x + 5, y - 15],
    [x + 10, y - 10],
    [x + 10, y - 4],
    [x + 13, y - 2],
    [x + 9, y],
    [x + 9, y + 4],
    [x + 5, y + 6],
    [x - 3, y + 3],
    [x - 4, y - 2],
  ]);
  box(g, skin[3], x + 3, y - 8, 5, 2);
  box(g, skin[3], x + 7, y - 2, 5, 1);
  const blink = key === "idle" && phase > 0.82;
  box(g, OUT, x + 3, y - 7, 6, 1);
  if (!blink) {
    box(g, "#f5dfcb", x + 4, y - 6, 5, 2);
    box(g, OUT, x + 7, y - 6, 2, 2);
  }
  box(g, skin[0], x + 6, y + 3, 5, 1);
  box(g, skin[3], x + 5, y + 5, 4, 1);
  rounded(g, skin[2], x - 7, y - 5, 5, 6);
  box(g, skin[1], x - 5, y - 3, 2, 2);

  if (f.id !== "rook") {
    shape(g, f.hair, [
      [x - hxw - 1, y - 5],
      [x - hxw - 2, y - 13],
      [x - 7, y - 18],
      [x + 3, y - 19],
      [x + 10, y - 15],
      [x + 12, y - 11],
      [x + 4, y - 12],
      [x, y - 9],
      [x - 1, y - 13],
      [x - 6, y - 6],
    ]);
    const edge = f.id === "glacier" ? "#e7e5db" : detail.top[2];
    shape(g, edge, [
      [x - 9, y - 15],
      [x - 5, y - 17],
      [x + 5, y - 17],
      [x + 8, y - 15],
      [x, y - 16],
      [x - 5, y - 13],
    ]);
    if (detail.fringe || detail.braid || detail.curls) {
      shape(g, f.hair, [
        [x - 10, y - 11],
        [x - 6, y - 11],
        [x - 5, y + 1],
        [x - 10, y + 10],
        [x - 13, y + 10],
        [x - 12, y - 4],
      ]);
      box(g, edge, x - 11, y + 1, 2, 6);
    }
  } else {
    shape(g, "#352628", [
      [x - 8, y - 2],
      [x - 3, y + 2],
      [x + 5, y + 4],
      [x + 10, y + 2],
      [x + 10, y + 6],
      [x + 4, y + 9],
      [x - 7, y + 5],
    ]);
    box(g, skin[3], x - 4, y - 13, 9, 2);
  }
  if (detail.goggles) {
    box(g, OUT, x - 1, y - 9, 13, 6);
    box(g, color, x + 1, y - 8, 9, 3);
    box(g, "#e4e0b7", x + 2, y - 8, 3, 1);
  }
  if (detail.mask) {
    shape(g, OUT, [
      [x - 4, y - 4],
      [x + 7, y - 3],
      [x + 13, y - 2],
      [x + 11, y + 5],
      [x + 5, y + 8],
      [x - 3, y + 4],
    ]);
    shape(g, "#66584e", [
      [x - 2, y - 3],
      [x + 11, y - 1],
      [x + 9, y + 3],
      [x + 5, y + 6],
      [x - 2, y + 3],
    ]);
    box(g, color, x + 5, y, 4, 1);
  }
  if (detail.neck) {
    shape(g, color, [
      [x - 8, y + 5],
      [x - 4, y + 7],
      [x + 6, y + 8],
      [x + 6, y + 10],
      [x - 4, y + 11],
      [x - 11, y + 8],
    ]);
  }
  arm([shoulder[0] + 12 * bulk, shoulder[1] - 1], [fx, fy], [gx, gy], false);
  g.restore();
}

function spriteCell(f, color, key, frame) {
  const id = f.id + ":" + color;
  let page = atlas.get(id);
  if (!page) {
    if (atlas.size >= 5) atlas.delete(atlas.keys().next().value);
    const canvas = document.createElement("canvas"),
      count = Object.values(sequence).reduce((sum, n) => sum + n, 0);
    canvas.width = FRAME_W * COLS;
    canvas.height = FRAME_H * Math.ceil(count / COLS);
    page = { canvas, context: canvas.getContext("2d"), done: new Set() };
    atlas.set(id, page);
  }
  let index = 0;
  for (const state of Object.keys(sequence)) {
    if (state === key) break;
    index += sequence[state];
  }
  index += frame;
  const x = (index % COLS) * FRAME_W,
    y = Math.floor(index / COLS) * FRAME_H;
  if (!page.done.has(index)) {
    const g = page.context;
    g.save();
    g.translate(x, y);
    raster(g, f, color, key, frame / Math.max(1, sequence[key] - 1));
    g.restore();
    page.done.add(index);
  }
  return { canvas: page.canvas, x, y };
}

export function spriteState(f) {
  let key = f.attack?.move.pose ?? f.state;
  if (key === "back") key = "walk";
  if (key === "block") key = f.crouch ? "lowGuard" : "guard";
  if (!Object.hasOwn(sequence, key)) key = "idle";
  let ratio;
  if (f.attack && attackAnim.has(key)) {
    const { age, move } = f.attack;
    ratio =
      age < move.startup
        ? (0.29 * age) / Math.max(1, move.startup)
        : age < move.startup + move.active
          ? 0.37 + (0.32 * (age - move.startup)) / Math.max(1, move.active)
          : 0.7 +
            (0.29 * (age - move.startup - move.active)) /
              Math.max(1, move.recovery);
    if (
      key === "super" &&
      age >= move.startup &&
      age < move.startup + move.active
    )
      ratio = 0.19 + (0.64 * (age - move.startup)) / move.active;
  } else if (cycle.has(key))
    ratio =
      (f.stateTime % (key === "idle" ? 54 : 24)) / (key === "idle" ? 54 : 24);
  else ratio = Math.min(0.99, f.stateTime / (key === "victory" ? 66 : 20));
  return [key, Math.min(sequence[key] - 1, Math.floor(ratio * sequence[key]))];
}

export function drawSprite(g, fighter, x, y, scale = 1) {
  const [key, frame] = spriteState(fighter);
  const {
    canvas,
    x: sx,
    y: sy,
  } = spriteCell(fighter.def, fighter.color, key, frame);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(fighter.face * scale, scale);
  g.imageSmoothingEnabled = false;
  g.drawImage(
    canvas,
    sx,
    sy,
    FRAME_W,
    FRAME_H,
    -ANCHOR_X,
    -ANCHOR_Y,
    FRAME_W,
    FRAME_H,
  );
  g.restore();
}
export function releaseSprites() {
  atlas.clear();
}
