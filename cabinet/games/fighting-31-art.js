(() => {
  "use strict";

  const A = globalThis.ThunderBucket;
  const INK = "#10131c";
  const EDGE = "#42475a";
  const CREAM = "#fff1cd";
  const GOLD = "#efc455";
  const HOT = "#ef7541";
  const TAU = Math.PI * 2;

  function shape(g, color, points) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(...points[0]);
    for (const point of points.slice(1)) g.lineTo(...point);
    g.closePath();
    g.fill();
  }

  function oval(g, color, x, y, rx, ry) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fill();
  }

  function box(g, color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function stroke(g, color, width, route) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    route(g);
    g.stroke();
  }

  function label(g, text, x, y, color = CREAM, size = 10, align = "left") {
    g.fillStyle = color;
    g.font = `bold ${size}px monospace`;
    g.textAlign = align;
    g.fillText(text, Math.round(x), Math.round(y));
  }

  function bitmap(w, h, paint) {
    const image = document.createElement("canvas");
    image.width = w;
    image.height = h;
    const context = image.getContext("2d");
    paint(context);
    return image;
  }

  // Each tuple is a pose on an original 48×48 cell: bob, lean, left/right
  // paw, left/right shoe, tail lift, and expression.
  const POSES = {
    idle: [
      [0, 0, -3, 2, -2, 4, 0, "grin"],
      [1, 0, -2, 2, -2, 4, 2, "grin"],
      [0, 0, -3, 1, -2, 4, 3, "grin"],
      [0, 0, -3, 2, -2, 4, 1, "blink"],
    ],
    run: [
      [0, 2, -8, 8, -9, 10, 2, "grin"],
      [1, 3, 0, 4, -4, 6, 0, "grin"],
      [-2, 3, 7, -6, 10, -8, -2, "grin"],
      [0, 2, 4, -1, 5, -3, 3, "grin"],
      [1, 3, -3, 5, -5, 4, 2, "grin"],
      [-1, 3, -7, 7, -10, 11, 0, "grin"],
    ],
    jump: [
      [-3, 1, 5, 7, -6, 8, -2, "wide"],
      [-4, 1, 6, 9, -4, 7, 1, "wide"],
      [-3, 2, 8, 7, -3, 10, 4, "grin"],
    ],
    fall: [
      [0, -1, -6, 8, -6, 10, 4, "wide"],
      [1, -1, -4, 9, -4, 8, 2, "wide"],
      [0, 0, -7, 7, -2, 6, 5, "wide"],
    ],
    climb: [
      [0, -2, 4, 4, 2, 5, -3, "grin"],
      [-2, -2, 2, 9, 4, 2, -1, "grin"],
      [-1, -2, 5, 6, 5, 1, 1, "grin"],
      [0, -2, 9, 1, 1, 5, -3, "grin"],
    ],
    carry: [
      [0, 1, 5, 7, -3, 4, 1, "squint"],
      [1, 1, 5, 7, -8, 8, 0, "squint"],
      [0, 2, 5, 8, 6, -3, 2, "squint"],
      [-1, 1, 5, 7, 3, -3, 3, "squint"],
    ],
    throw: [
      [0, -1, 4, 4, -5, 5, 5, "squint"],
      [-2, 2, 3, 12, -7, 8, -1, "grin"],
      [0, 3, -3, 8, -6, 6, 1, "grin"],
    ],
    kick: [
      [0, -2, -6, 7, -4, 4, 0, "squint"],
      [-2, -2, -6, 6, -6, 14, 5, "grin"],
      [1, 0, -3, 3, -3, 8, 2, "grin"],
    ],
    hurt: [
      [-2, -2, -6, 7, -7, 7, 3, "ouch"],
      [-3, -2, -8, 10, -8, 8, 1, "ouch"],
      [0, -1, -4, 6, -5, 5, 0, "ouch"],
    ],
    victory: [
      [0, -1, -6, 6, -2, 4, 1, "grin"],
      [-3, 0, 1, 7, -4, 6, 4, "grin"],
      [-1, 0, 3, 8, -2, 5, 2, "blink"],
      [0, 0, 0, 6, -2, 4, 2, "grin"],
    ],
    sleep: [[0], [1], [2], [1]],
  };

  function paintMelix(g, state, pose, frame) {
    if (state === "sleep") {
      const y = 38 - (frame === 1 ? 1 : 0);
      stroke(g, EDGE, 5, (p) => {
        p.moveTo(32, 39);
        p.bezierCurveTo(45, 38, 45, 28, 37, 30);
      });
      stroke(g, INK, 3, (p) => {
        p.moveTo(32, 39);
        p.bezierCurveTo(45, 38, 45, 28, 37, 30);
      });
      oval(g, EDGE, 25, y - 2, 15, 7);
      oval(g, INK, 25, y, 15, 7);
      oval(g, INK, 12, y - 2, 9, 7);
      shape(g, INK, [
        [5, y - 5],
        [6, y - 13],
        [11, y - 9],
        [16, y - 10],
        [20, y - 12],
        [20, y - 4],
      ]);
      oval(g, CREAM, 11, y + 1, 7, 4);
      box(g, INK, 7, y, 4, 1);
      box(g, INK, 13, y, 3, 1);
      box(g, GOLD, 17, y + 4, 7, 2);
      return;
    }
    const [bob, lean, leftHand, rightHand, leftFoot, rightFoot, tail, face] =
      pose;
    const x = 21 + lean,
      y = 16 + bob;
    const shoulder = y + 13;
    const jump =
      state === "jump" || state === "fall" ? 5 : state === "climb" ? 3 : 0;
    const handLift =
      state === "climb" || state === "victory"
        ? 18
        : state === "throw" || state === "carry"
          ? 8
          : 1;
    const armY = shoulder + 7 - handLift;
    const shoeY = 43 - jump;
    const tailPath = (p) => {
      p.moveTo(20 + lean, 33 + bob);
      p.bezierCurveTo(12, 40, 7, 34 - tail, 6, 30 - tail);
      p.bezierCurveTo(5, 25 - tail, 8, 22 - tail, 10, 25 - tail);
    };
    stroke(g, EDGE, 5, tailPath);
    stroke(g, INK, 3.6, tailPath);

    for (const [offset, shade, shift] of [
      [leftFoot, "#242432", 0],
      [rightFoot, INK, 3],
    ]) {
      const foot = 24 + offset;
      const rise =
        state === "kick" && offset > 12 ? 9 : Math.abs(offset) > 7 ? 2 : 0;
      stroke(g, shade, 5, (p) => {
        p.moveTo(x + shift - 2, shoulder + 3);
        p.quadraticCurveTo(foot - 4, shoeY - 7 - rise, foot, shoeY - 2 - rise);
      });
      oval(g, EDGE, foot + 2, shoeY - 1 - rise, 6, 3.8);
      oval(g, shade, foot + 2, shoeY - rise, 6, 3.4);
      box(g, "#5f6270", foot, shoeY + 2 - rise, 5, 1);
    }

    oval(g, EDGE, x + 1, shoulder + 3, 9, 10);
    oval(g, INK, x + 1, shoulder + 4, 8.5, 9.5);
    oval(g, "#e5d6b8", x + 4, shoulder + 3, 4.5, 6.5);
    oval(g, CREAM, x + 5, shoulder + 1, 4, 4.5);

    for (const [offset, back] of [
      [leftHand, true],
      [rightHand, false],
    ]) {
      const hx = x + offset + (back ? -5 : 5);
      const hy = armY + (back ? 2 : 0);
      stroke(g, back ? "#32333f" : INK, 4.3, (p) => {
        p.moveTo(x + (back ? -4 : 5), shoulder);
        p.quadraticCurveTo(hx - 3, shoulder + (back ? 6 : 2), hx, hy);
      });
      oval(g, INK, hx, hy, 4, 3.7);
      oval(g, back ? "#c3bcae" : CREAM, hx, hy - 0.4, 3, 2.6);
      box(g, "#b1a897", hx + 1, hy + 1, 2, 1);
    }

    // The neckerchief, uneven cream cheek patches and heavy brows are Melix's
    // own silhouette. The patch inspires the palette and attitude.
    shape(g, "#9f6535", [
      [x - 7, shoulder - 3],
      [x + 9, shoulder - 2],
      [x + 6, shoulder + 5],
      [x - 3, shoulder + 2],
      [x - 10, shoulder + 7],
    ]);
    shape(g, GOLD, [
      [x - 8, shoulder - 4],
      [x + 9, shoulder - 3],
      [x + 5, shoulder + 3],
      [x - 3, shoulder],
      [x - 11, shoulder + 5],
    ]);
    shape(g, "#ffe39a", [
      [x - 6, shoulder - 4],
      [x + 7, shoulder - 3],
      [x + 4, shoulder - 1],
      [x - 5, shoulder - 2],
    ]);
    shape(g, EDGE, [
      [x - 12, y - 3],
      [x - 10, y - 14],
      [x - 3, y - 10],
      [x + 6, y - 11],
      [x + 12, y - 15],
      [x + 13, y - 4],
      [x + 17, y + 1],
      [x + 16, y + 8],
      [x + 10, y + 13],
      [x - 4, y + 12],
      [x - 12, y + 6],
    ]);
    shape(g, INK, [
      [x - 12, y - 2],
      [x - 9, y - 13],
      [x - 3, y - 8],
      [x + 5, y - 9],
      [x + 11, y - 14],
      [x + 12, y - 3],
      [x + 16, y + 2],
      [x + 15, y + 8],
      [x + 9, y + 13],
      [x - 4, y + 11],
      [x - 12, y + 5],
    ]);
    shape(g, "#707086", [
      [x - 9, y - 9],
      [x - 5, y - 6],
      [x - 10, y - 4],
    ]);
    shape(g, "#828092", [
      [x + 10, y - 10],
      [x + 11, y - 5],
      [x + 6, y - 6],
    ]);
    shape(g, "#303341", [
      [x - 10, y - 2],
      [x - 6, y - 5],
      [x - 4, y - 4],
      [x - 8, y],
      [x - 10, y + 5],
    ]);
    oval(g, "#dad1bc", x + 7, y + 6, 9, 6);
    oval(g, CREAM, x + 8, y + 5, 8, 6);
    oval(g, "#e6dec8", x + 2, y + 1, 4, 6);
    oval(g, CREAM, x + 9, y, 4.2, 6.1);
    const eyeY = face === "wide" ? y + 1 : y + 0.4;
    if (face === "blink" || face === "ouch") {
      stroke(g, INK, 1.3, (p) => {
        p.moveTo(x - 1, y + 1);
        p.lineTo(x + 5, y + 2);
        p.moveTo(x + 6, y + 2);
        p.lineTo(x + 12, y);
      });
    } else {
      oval(g, INK, x + 3, eyeY, 1.55, face === "squint" ? 2.1 : 3.5);
      oval(g, INK, x + 10, eyeY, 1.75, face === "squint" ? 2.1 : 4);
      box(g, "#fff9eb", x + 10, eyeY - 2, 1, 1);
    }
    shape(g, INK, [
      [x - 1, y - 5],
      [x + 3, y - 6],
      [x + 6, y - 4],
      [x + 3, y - 4],
    ]);
    shape(g, INK, [
      [x + 6, y - 5],
      [x + 10, y - 7],
      [x + 13, y - 5],
      [x + 10, y - 5],
    ]);
    oval(g, INK, x + 14, y + 4, 2.8, 1.75);
    box(g, "#b7b3b3", x + 14, y + 3, 1, 1);
    if (face === "ouch") oval(g, INK, x + 10, y + 9, 2, 2.6);
    else {
      shape(g, INK, [
        [x + 3, y + 6],
        [x + 7, y + 8],
        [x + 14, y + 6],
        [x + 12, y + 10],
        [x + 7, y + 11],
      ]);
      shape(g, "#fff9ed", [
        [x + 5, y + 8],
        [x + 9, y + 8],
        [x + 13, y + 7],
        [x + 11, y + 9],
        [x + 7, y + 9],
      ]);
    }
    box(g, "#8a7773", x + 13, y + 8, 1, 1);
    box(g, "#8a7773", x + 15, y + 7, 1, 1);
  }

  const atlas = new Map();
  function melix(g, state, time, x, y, facing) {
    const frames = POSES[state] ?? POSES.idle;
    const hz =
      {
        idle: 3.5,
        run: 13,
        jump: 9,
        fall: 7,
        climb: 10,
        carry: 9,
        throw: 13,
        kick: 13,
        hurt: 13,
        victory: 7,
        sleep: 3,
      }[state] ?? 8;
    const frame = Math.floor(time * hz) % frames.length;
    const key = state + frame;
    if (!atlas.has(key))
      atlas.set(
        key,
        bitmap(48, 48, (c) => paintMelix(c, state, frames[frame], frame)),
      );
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(facing, 1);
    g.drawImage(atlas.get(key), -24, -46);
    g.restore();
  }

  const illustrations = new Map();
  function fixture(style, kind, p) {
    const id = style + kind;
    if (!illustrations.has(id))
      illustrations.set(
        id,
        bitmap(128, 154, (g) => {
          const [dark, wall, iron, edge, light, brass] = p;
          const base = 151;
          if (kind === "fan" || kind === "wheel") {
            oval(g, dark, 65, 112, 37, 37);
            oval(g, edge, 63, 110, 34, 34);
            oval(g, iron, 63, 110, 30, 30);
            oval(g, dark, 63, 110, 25, 25);
            for (let i = 0; i < 5; i++) {
              g.save();
              g.translate(63, 110);
              g.rotate((i * TAU) / 5);
              shape(g, edge, [
                [0, 0],
                [4, -22],
                [16, -19],
                [13, -13],
              ]);
              box(g, light, 3, -22, 7, 1);
              g.restore();
            }
            oval(g, light, 63, 110, 7, 7);
            oval(g, iron, 63, 110, 4, 4);
            for (const x of [40, 85])
              for (const y of [87, 133]) box(g, brass, x, y, 2, 2);
            return;
          }
          if (kind === "tank" || kind === "boiler" || kind === "pump") {
            for (const x of [30, 84]) {
              box(g, dark, x - 4, 38, 14, 111);
              box(g, edge, x, 40, 4, 106);
              for (let y = 50; y < 148; y += 27) {
                box(g, dark, x - 5, y, 15, 6);
                box(g, light, x - 3, y, 9, 1);
              }
            }
            oval(g, dark, 62, 64, 35, 23);
            box(g, dark, 27, 62, 71, 79);
            oval(g, dark, 62, 141, 35, 12);
            oval(g, edge, 61, 65, 31, 18);
            box(g, iron, 31, 66, 62, 73);
            oval(g, iron, 62, 138, 31, 11);
            box(g, wall, 76, 68, 14, 72);
            box(g, edge, 36, 67, 9, 70);
            box(g, light, 39, 69, 2, 64);
            for (const y of [78, 121]) {
              box(g, dark, 27, y, 72, 8);
              box(g, edge, 28, y + 1, 69, 3);
            }
            oval(g, dark, 63, 96, 11, 11);
            oval(g, brass, 63, 96, 8, 8);
            oval(g, light, 63, 96, 6, 6);
            stroke(g, dark, 1, (p) => {
              p.moveTo(63, 97);
              p.lineTo(67, 91);
            });
            box(g, edge, 48, 112, 31, 6);
            for (let x = 50; x < 77; x += 5) box(g, dark, x, 114, 3, 2);
            return;
          }
          if (kind === "bunks") {
            for (const y of [63, 97, 131]) {
              box(g, dark, 10, y, 106, 17);
              box(g, edge, 14, y - 1, 96, 3);
              box(g, iron, 15, y + 3, 91, 10);
              box(g, light, 18, y + 3, 23, 6);
              box(g, wall, 55, y + 3, 3, 9);
              box(g, wall, 67, y + 3, 3, 9);
              box(g, brass, 98, y + 6, 5, 2);
            }
            for (const x of [8, 113]) {
              box(g, dark, x, 53, 7, 99);
              box(g, edge, x + 1, 55, 2, 91);
            }
            box(g, edge, 104, 59, 3, 81);
            return;
          }
          if (kind === "cargo") {
            for (let i = 0; i < 4; i++) {
              const x = 8 + (i % 2) * 55 + (i > 1 ? 10 : 0),
                y = base - 29 - Math.floor(i / 2) * 28;
              box(g, dark, x, y, 53, 29);
              box(g, iron, x + 2, y + 2, 49, 24);
              box(g, edge, x + 3, y + 2, 47, 2);
              stroke(g, edge, 3, (p) => {
                p.moveTo(x + 5, y + 22);
                p.lineTo(x + 46, y + 6);
              });
              box(g, wall, x + 22, y + 8, 13, 9);
              box(g, brass, x + 24, y + 10, 9, 1);
              for (let j = 5; j < 51; j += 8) box(g, wall, x + j, y + 24, 1, 1);
            }
            return;
          }
          if (kind === "crane") {
            box(g, dark, 38, 13, 52, 14);
            box(g, edge, 39, 13, 49, 3);
            box(g, iron, 44, 19, 37, 4);
            stroke(g, edge, 3, (p) => {
              p.moveTo(62, 27);
              p.lineTo(62, 96);
              p.lineTo(70, 103);
              p.lineTo(76, 100);
            });
            for (let y = 30; y < 94; y += 4) box(g, light, 62, y, 1, 1);
            return;
          }
          if (kind === "galley") {
            box(g, dark, 8, 100, 108, 51);
            box(g, edge, 12, 103, 101, 45);
            box(g, iron, 14, 115, 96, 30);
            for (const x of [18, 63]) {
              box(g, dark, x, 118, 42, 23);
              box(g, wall, x + 3, 120, 36, 18);
              box(g, edge, x + 4, 121, 34, 2);
            }
            for (const x of [25, 43, 66, 84, 102]) oval(g, brass, x, 109, 3, 3);
            oval(g, dark, 41, 97, 20, 5);
            box(g, edge, 25, 82, 32, 15);
            oval(g, light, 41, 82, 17, 4);
            box(g, dark, 36, 76, 9, 4);
            box(g, brass, 36, 75, 9, 1);
            return;
          }
          if (kind === "hangar" || kind === "vehicle") {
            shape(g, dark, [
              [5, 138],
              [18, 126],
              [46, 124],
              [56, 102],
              [91, 102],
              [100, 122],
              [122, 128],
              [126, 144],
              [5, 144],
            ]);
            shape(g, iron, [
              [11, 137],
              [21, 130],
              [47, 128],
              [57, 106],
              [88, 106],
              [94, 126],
              [117, 129],
              [119, 139],
            ]);
            box(g, edge, 22, 130, 87, 3);
            box(g, wall, 60, 108, 25, 16);
            box(g, light, 62, 108, 21, 2);
            for (const x of [28, 101]) {
              oval(g, dark, x, 141, 10, 9);
              oval(g, edge, x, 142, 4, 4);
            }
            box(g, brass, 110, 132, 8, 4);
            return;
          }
          if (kind === "beacon") {
            box(g, dark, 57, 99, 11, 51);
            box(g, edge, 59, 101, 4, 46);
            box(g, dark, 51, 91, 23, 11);
            box(g, brass, 53, 93, 19, 5);
            box(g, light, 55, 93, 15, 1);
            return;
          }
          box(g, dark, 12, 74, 105, 78);
          box(g, iron, 17, 79, 95, 69);
          for (let y = 83; y < 148; y += 7) {
            box(g, edge, 19, y, 91, 1);
            box(g, wall, 19, y + 2, 91, 2);
          }
          box(g, edge, 18, 79, 3, 68);
          box(g, wall, 107, 80, 3, 68);
          for (let x = 20; x < 111; x += 12)
            shape(g, brass, [
              [x, 140],
              [x + 5, 140],
              [x + 1, 146],
              [x - 4, 146],
            ]);
        }),
      );
    return illustrations.get(id);
  }

  function insignia(g, x, y) {
    oval(g, "#302e38", x + 2, y + 3, 49, 40);
    oval(g, "#bc9245", x, y, 46, 38);
    oval(g, "#574539", x, y, 42, 34);
    oval(g, "#252a34", x, y, 39, 31);
    shape(g, GOLD, [
      [x - 26, y - 3],
      [x - 18, y - 6],
      [x - 11, y - 3],
      [x - 11, y + 1],
      [x - 26, y + 2],
    ]);
    shape(g, GOLD, [
      [x + 26, y - 3],
      [x + 18, y - 6],
      [x + 11, y - 3],
      [x + 11, y + 1],
      [x + 26, y + 2],
    ]);
    label(g, "FIGHTING", x, y - 12, GOLD, 8, "center");
    label(g, "31", x, y + 17, CREAM, 25, "center");
  }

  function hullDetail(g, deck, index) {
    const [dark, wall, iron, edge, light, brass] = deck.palette;
    switch (deck.style) {
      case "engine":
        for (let x = 21; x < 110; x += 20) {
          oval(g, dark, x + 4, 59, 9, 15);
          box(g, dark, x - 5, 58, 18, 124);
          box(g, iron, x - 2, 55, 11, 126);
          box(g, edge, x, 57, 3, 118);
          box(g, light, x + 1, 58, 1, 57);
          for (const y of [68, 108, 157]) {
            box(g, dark, x - 5, y, 18, 6);
            box(g, brass, x - 4, y, 15, 1);
          }
        }
        stroke(g, dark, 9, (p) => {
          p.moveTo(20, 187);
          p.lineTo(100, 187);
          p.quadraticCurveTo(113, 187, 113, 173);
        });
        box(g, edge, 22, 183, 76, 2);
        break;
      case "cargo":
        for (const y of [49, 184]) {
          box(g, dark, 4, y, 119, 9);
          box(g, edge, 5, y, 116, 2);
        }
        stroke(g, dark, 11, (p) => {
          p.moveTo(12, 176);
          p.lineTo(116, 60);
        });
        stroke(g, edge, 4, (p) => {
          p.moveTo(13, 172);
          p.lineTo(111, 63);
        });
        box(g, dark, 35, 139, 61, 26);
        box(g, iron, 38, 141, 55, 21);
        label(g, index % 2 ? "CARGO" : "TIE DOWN", 65, 154, brass, 7, "center");
        for (let y = 59; y < 105; y += 4)
          box(g, y % 8 === 3 ? brass : dark, 92, y, 2, 3);
        break;
      case "vehicle":
        box(g, dark, 14, 55, 100, 92);
        box(g, edge, 16, 57, 96, 3);
        box(g, iron, 19, 61, 90, 60);
        for (let x = 25; x < 107; x += 10) {
          for (let y = 66; y < 114; y += 9) box(g, dark, x, y, 2, 2);
        }
        stroke(g, light, 4, (p) => {
          p.moveTo(36, 74);
          p.lineTo(36, 100);
          p.lineTo(40, 104);
          p.lineTo(44, 101);
        });
        stroke(g, wall, 5, (p) => {
          p.moveTo(81, 72);
          p.lineTo(70, 93);
          p.lineTo(62, 104);
        });
        oval(g, wall, 81, 71, 6, 5);
        oval(g, dark, 81, 71, 3, 2);
        label(
          g,
          index % 2 ? "SERVICE" : "KEEP CLEAR",
          64,
          137,
          brass,
          8,
          "center",
        );
        break;
      case "galley":
        for (let row = 0; row < 7; row++) {
          for (let x = 8; x < 117; x += 18) {
            box(g, (row + x) % 3 ? iron : wall, x, 54 + row * 17, 16, 15);
            box(g, edge, x, 54 + row * 17, 16, 1);
          }
        }
        box(g, dark, 16, 75, 93, 6);
        box(g, brass, 18, 75, 88, 1);
        for (const [x, y, radius] of [
          [29, 108, 10],
          [57, 114, 14],
          [85, 103, 7],
        ]) {
          box(g, dark, x - 2, 79, 4, y - 79);
          oval(g, dark, x, y, radius, radius - 1);
          oval(g, wall, x + 1, y, radius - 2, radius - 3);
          oval(g, edge, x, y - 1, radius - 3, radius - 4);
          box(g, light, x - radius + 3, y, 2, 3);
        }
        break;
      case "berthing":
        box(g, dark, 11, 61, 108, 143);
        box(g, iron, 15, 61, 100, 3);
        shape(g, wall, [
          [15, 67],
          [70, 67],
          [65, 137],
          [75, 184],
          [14, 196],
        ]);
        for (let x = 22; x < 68; x += 9)
          shape(g, iron, [
            [x, 68],
            [x + 2, 68],
            [x - 1, 137],
            [x + 3, 189],
            [x, 190],
          ]);
        box(g, edge, 78, 169, 29, 2);
        box(g, wall, 83, 172, 24, 18);
        box(g, edge, 83, 184, 22, 2);
        oval(g, iron, 91, 103, 17, 12);
        oval(g, brass, 91, 103, 8, 5);
        box(g, edge, 83, 96, 16, 4);
        break;
      case "hangar":
        box(g, dark, 9, 46, 111, 192);
        box(g, iron, 16, 49, 97, 185);
        for (let y = 52; y < 234; y += 10) {
          box(g, edge, 18, y, 93, 1);
          box(g, wall, 18, y + 6, 93, 3);
        }
        box(g, edge, 11, 48, 4, 187);
        box(g, edge, 111, 48, 4, 187);
        box(g, dark, 44, 96, 41, 26);
        label(
          g,
          String(index + 1).padStart(2, "0"),
          64,
          116,
          brass,
          17,
          "center",
        );
        break;
      default:
        if (index % 3 !== 0) {
          oval(g, dark, 65, 95, 24, 22);
          oval(g, edge, 65, 95, 21, 19);
          oval(g, iron, 65, 95, 17, 15);
          oval(g, dark, 65, 95, 14, 12);
          stroke(g, light, 1, (p) => {
            p.moveTo(57, 100);
            p.lineTo(69, 91);
          });
          box(g, wall, 53, 100, 24, 4);
          box(g, brass, 62, 71, 3, 2);
        } else {
          box(g, dark, 30, 71, 69, 50);
          for (let y = 74; y < 119; y += 5) box(g, iron, 33, y, 63, 2);
        }
        if (index % 2 === 0) {
          box(g, dark, 37, 151, 50, 11);
          box(g, iron, 39, 154, 46, 4);
          box(g, brass, 54, 155, 16, 1);
        }
    }
  }

  const interiors = new WeakMap();
  let badge, island;

  function carrierIsland(g) {
    const shade = "#242a43",
      steel = "#414e69",
      trim = "#606784";
    shape(g, shade, [
      [0, 181],
      [31, 164],
      [59, 164],
      [59, 127],
      [73, 127],
      [73, 102],
      [106, 102],
      [106, 80],
      [184, 80],
      [184, 99],
      [212, 99],
      [212, 164],
      [253, 164],
      [274, 181],
    ]);
    box(g, steel, 64, 136, 144, 34);
    box(g, trim, 65, 137, 141, 2);
    box(g, steel, 79, 109, 127, 19);
    box(g, trim, 80, 109, 126, 2);
    for (let x = 84; x < 204; x += 15) {
      box(g, shade, x, 115, 10, 8);
      box(g, x % 2 ? "#8a7a6c" : trim, x, 115, 8, 2);
    }
    box(g, steel, 112, 84, 68, 18);
    for (let x = 116; x < 178; x += 10) box(g, shade, x, 87, 7, 8);
    stroke(g, steel, 3, (p) => {
      p.moveTo(139, 81);
      p.lineTo(139, 31);
      p.moveTo(116, 53);
      p.lineTo(172, 53);
      p.moveTo(119, 52);
      p.lineTo(145, 24);
      p.lineTo(174, 48);
    });
    box(g, trim, 145, 21, 27, 4);
    box(g, "#b15f5b", 136, 28, 5, 3);
    label(g, "31", 172, 161, trim, 21, "center");
    box(g, trim, 0, 178, 270, 2);
  }

  function interior(deck) {
    if (interiors.has(deck)) return interiors.get(deck);
    const [dark, wall, iron, edge, light, brass] = deck.palette;
    const panels = Array.from({ length: 6 }, (_, index) =>
      bitmap(128, 361, (g) => {
        box(g, wall, 0, 24, 124, 337);
        box(g, dark, 2, 26, 121, 2);
        box(g, iron, 4, 28, 117, 1);
        box(g, iron, 4, 29, 2, 324);
        box(g, dark, 120, 29, 3, 324);
        box(g, edge, 3, 132, 120, 5);
        box(g, dark, 4, 138, 121, 5);
        box(g, edge, 4, 246, 120, 3);
        for (let y = 45; y < 353; y += 48) {
          box(g, edge, 9, y, 2, 2);
          box(g, edge, 115, y, 2, 2);
        }
        hullDetail(g, deck, index);
      }),
    );
    const pipe = bitmap(150, 70, (g) => {
      const route = (p) => {
        p.moveTo(9, 62);
        p.lineTo(46, 62);
        p.quadraticCurveTo(63, 62, 63, 43);
        p.lineTo(63, 10);
        p.lineTo(139, 10);
      };
      stroke(g, dark, 12, route);
      stroke(g, iron, 8, route);
      box(g, edge, 77, 7, 38, 2);
      box(g, edge, 56, 30, 14, 4);
      box(g, dark, 107, 4, 10, 12);
      box(g, light, 109, 6, 2, 8);
    });
    const visuals = { panels, pipe };
    interiors.set(deck, visuals);
    return visuals;
  }

  function background(g, a, deck, camera, time, still) {
    const [dark] = deck.palette;
    const sky = deck.style === "flight";
    const { W, H } = a;
    box(g, dark, 0, 0, W, H);
    const offset = camera.x * 0.42,
      lift = camera.y * 0.67;
    if (sky) {
      for (let i = 0; i < 10; i++)
        box(
          g,
          deck.palette[Math.min(3, 1 + (i >> 2))],
          0,
          12 + i * 17 - lift,
          W,
          18,
        );
      for (let i = 0; i < 12; i++) {
        const x = ((i * 149 - offset + 4000) % (W + 130)) - 90,
          y = 30 + ((i * 27) % 130) - lift;
        shape(g, "#414764", [
          [x, y + 5],
          [x + 20, y + 5],
          [x + 31, y - 8],
          [x + 54, y - 8],
          [x + 76, y + 4],
          [x + 108, y + 9],
          [x + 117, y + 18],
          [x, y + 18],
        ]);
        box(g, "#646079", x + 31, y - 7, 44, 2);
      }
      box(g, "#4d667d", 0, 245 - lift, W, 130);
      box(g, "#a1959b", 0, 245 - lift, W, 2);
      for (let i = 0; i < 20; i++)
        box(
          g,
          i % 3 === 0 ? "#92a3ab" : "#607c91",
          (((i * 97 - Math.round(offset)) % W) + W) % W,
          259 + i * 5 - lift,
          16 + (i % 6) * 8,
          1,
        );
      island ??= bitmap(275, 182, carrierIsland);
      g.drawImage(
        island,
        Math.round(W * 0.64 + 84 - camera.x * 0.36),
        Math.round(112 - lift),
      );
      if (!still)
        for (let i = 0; i < 20; i++)
          box(
            g,
            "#8a91a6",
            (i * 83 + time * 51) % W,
            (i * 49 + time * 210) % H,
            1,
            4,
          );
      return;
    }
    const visuals = interior(deck);
    const scroll = Math.floor(offset);
    const panelY = -Math.round(lift);
    for (let i = Math.floor(scroll / 128); i * 128 < scroll + W; i++) {
      g.drawImage(visuals.panels[i % 6], i * 128 - scroll, panelY);
    }
    // The foreground pipework moves at a different speed from the hull.
    const near = Math.floor(camera.x * 0.73);
    const pipeY = 180 - Math.floor(camera.y * 0.84);
    if (deck.style === "bilge" || deck.style === "engine") {
      for (let i = Math.floor(near / 182); i * 182 < near + W + 24; i++) {
        g.drawImage(visuals.pipe, i * 182 - near - 24, pipeY + (i % 2) * 26);
      }
    }
    if (camera.x < 550) {
      badge ??= bitmap(104, 88, (g) => insignia(g, 51, 42));
      g.drawImage(
        badge,
        Math.round(52 - camera.x * 0.53),
        Math.round(104 - camera.y * 0.8),
      );
    }
  }

  function plating(g, deck, x, y, width, depth) {
    const [dark, wall, iron, edge, light, brass] = deck.palette;
    box(g, dark, x, y, width, depth);
    box(g, edge, x, y, width, 3);
    box(g, iron, x, y + 3, width, Math.min(depth - 3, 17));
    box(g, light, x, y, width, 1);
    for (let i = 0; i < width; i += 24) {
      const left = x + i,
        w = Math.min(width - i, 22);
      box(g, wall, left, y + 6, w, 8);
      box(g, edge, left, y + 6, w, 1);
      box(g, dark, left + 2, y + 12, Math.max(0, w - 4), 2);
      box(g, light, left + 1, y + 8, 1, 1);
      if (depth > 24) {
        box(g, iron, left, y + 24, w, 7);
        box(g, wall, left, y + 31, w, 16);
      }
    }
    if (depth < 24)
      for (let i = 2; i < width - 5; i += 12)
        shape(g, brass, [
          [x + i, y + 2],
          [x + i + 4, y + 2],
          [x + i + 1, y + 5],
          [x + i - 2, y + 5],
        ]);
  }

  function ladder(g, x, top, bottom, p) {
    box(g, p[0], x - 9, top, 19, bottom - top);
    box(g, p[3], x - 7, top, 3, bottom - top);
    box(g, p[3], x + 5, top, 3, bottom - top);
    for (let y = top + 4; y < bottom; y += 9) {
      box(g, p[4], x - 7, y, 15, 2);
      box(g, p[2], x - 6, y + 2, 12, 2);
    }
  }

  function wreck(g, o, deck, time, still) {
    const pal = deck.palette,
      half = o.w / 2;
    const [x, y] = [o.x - half, o.y - o.h];
    const flash = !still && o.flash > 0;
    const steel = flash
      ? CREAM
      : o.kind === "cache"
        ? pal[2]
        : o.hp > 1
          ? "#756977"
          : pal[3];
    box(g, INK, x, y + 4, o.w, o.h - 4);
    shape(g, steel, [
      [x + 2, y + 5],
      [x + 7, y + 2],
      [x + o.w - 6, y + 2],
      [x + o.w - 2, y + 6],
      [x + o.w - 2, o.y - 3],
      [x + 2, o.y - 3],
    ]);
    box(g, pal[4], x + 6, y + 2, o.w - 12, 2);
    box(g, INK, x + 5, y + 8, o.w - 10, o.h - 14);
    if (o.kind === "relay") {
      box(g, "#474731", x + 8, y + 10, o.w - 16, o.h - 18);
      oval(
        g,
        still || Math.sin(time * 7) > -0.4 ? GOLD : HOT,
        o.x,
        y + 14,
        3,
        3,
      );
      box(g, pal[5], x + 9, o.y - 10, o.w - 18, 2);
    } else {
      for (let i = 7; i < o.w - 4; i += 7)
        box(g, steel, x + i, y + 9, 3, o.h - 16);
      if (o.kind === "cache") {
        box(g, pal[5], o.x - 4, y + 11, 8, 1);
        box(g, pal[5], o.x - 1, y + 8, 1, 7);
      }
      if (o.hp < o.full)
        stroke(g, INK, 1, (p) => {
          p.moveTo(o.x - 5, y + 4);
          p.lineTo(o.x + 2, y + 12);
          p.lineTo(o.x - 4, y + 17);
          p.lineTo(o.x + 3, o.y - 3);
        });
    }
    for (const cx of [x + 3, x + o.w - 5]) box(g, pal[4], cx, o.y - 7, 2, 2);
  }

  function gate(g, x, y, open, p, time, still) {
    box(g, p[0], x - 20, y - 53, 40, 53);
    box(g, p[4], x - 20, y - 53, 40, 2);
    box(g, p[3], x - 19, y - 51, 4, 50);
    box(g, p[3], x + 15, y - 51, 4, 50);
    box(g, p[2], x - 13, y - 47, 26, 45);
    if (open) {
      box(g, "#101c20", x - 13, y - 44, 26, 44);
      for (let i = 0; i < 6; i++)
        box(g, "#558875", x - 11 + i, y - 39 + i * 3, 21 - i * 3, 1);
      label(g, "▲", x, y - 13, "#a9e1b2", 11, "center");
    } else {
      for (let i = 0; i < 5; i++) box(g, p[3], x - 12, y - 43 + i * 8, 24, 1);
      box(g, INK, x - 4, y - 29, 8, 8);
      box(g, GOLD, x - 1, y - 27, 2, 5);
    }
    box(
      g,
      open
        ? "#b0edaa"
        : !still && Math.sin(time * 6) < 0
          ? "#c38946"
          : "#ed966b",
      x - 5,
      y - 49,
      10,
      3,
    );
    label(
      g,
      open ? "HATCH" : "LOCKED",
      x,
      y + 11,
      open ? "#b0edaa" : CREAM,
      7,
      "center",
    );
  }

  function bomb(g, x, y, fuse, still) {
    const hot = fuse > 0.75;
    oval(g, "#0c0f17", x, y, 8, 8);
    oval(g, "#2e3546", x - 1, y - 1, 6, 6);
    oval(g, "#161924", x + 1, y + 2, 5, 4);
    box(g, "#818197", x - 4, y - 4, 4, 2);
    box(g, "#bebaaf", x - 4, y - 3, 1, 1);
    box(g, "#6b6e81", x - 2, y - 8, 5, 2);
    stroke(g, GOLD, 1.5, (p) => {
      p.moveTo(x, y - 8);
      p.quadraticCurveTo(x + 1, y - 13, x + 5, y - 12);
    });
    shape(g, hot ? HOT : GOLD, [
      [x + 5, y - 16],
      [x + 6, y - 13],
      [x + 10, y - 13],
      [x + 7, y - 11],
      [x + 7, y - 9],
      [x + 5, y - 11],
      [x + 2, y - 10],
      [x + 4, y - 13],
    ]);
    box(g, CREAM, x + 5, y - 13, 2, 2);
    if (!still && fuse > 0.48)
      box(g, GOLD, x + 8 + (Math.round(fuse * 30) % 4), y - 17, 1, 1);
  }

  function boss(g, enemy, time, still) {
    const { x, y, kind, mode, hp, maxHP, facing } = enemy;
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(facing, 1);
    if (kind === "forklift") {
      for (const xx of [-22, 20]) {
        oval(g, INK, xx, -7, 10, 8);
        oval(g, "#6b7480", xx, -7, 5, 5);
        box(g, "#a4a6a5", xx - 2, -9, 3, 3);
      }
      shape(g, "#24262c", [
        [-32, -26],
        [-26, -32],
        [21, -32],
        [29, -26],
        [31, -13],
        [-32, -13],
      ]);
      box(g, "#d58f37", -29, -26, 54, 11);
      box(g, GOLD, -27, -27, 50, 3);
      box(g, "#795535", -29, -17, 49, 4);
      box(g, INK, -20, -52, 37, 24);
      box(g, "#627b86", -17, -49, 30, 15);
      box(g, "#263a4d", 5, -49, 9, 16);
      box(g, "#a4a9a0", -13, -47, 11, 2);
      box(g, GOLD, -23, -54, 42, 3);
      box(g, "#858a91", 23, -47, 6, 34);
      box(g, INK, 26, -49, 4, 39);
      box(g, CREAM, 25, -13, 25, 5);
      box(g, GOLD, 33, -18, 7, 4);
      box(g, mode === "windup" ? "#ffd466" : "#bf6443", 18, -29, 7, 4);
      box(g, INK, -27, -21, 12, 2);
    } else {
      const wing = still ? -8 : Math.sin(time * 16) * 13;
      shape(g, "#222640", [
        [-24, -1],
        [-34, wing - 8],
        [-55, wing - 15],
        [-42, wing + 1],
        [-23, wing + 13],
        [-6, 3],
        [13, 0],
        [28, wing - 8],
        [45, wing - 12],
        [33, wing + 5],
        [17, wing + 11],
        [1, 8],
      ]);
      shape(g, "#9ba9ba", [
        [-20, -2],
        [-33, wing - 6],
        [-50, wing - 12],
        [-38, wing + 1],
        [-22, wing + 9],
        [-6, 1],
        [13, -2],
        [29, wing - 6],
        [41, wing - 10],
        [29, wing + 3],
        [17, wing + 7],
        [2, 5],
      ]);
      shape(g, CREAM, [
        [-24, 0],
        [-32, wing - 8],
        [-47, wing - 12],
        [-32, wing - 2],
        [-22, wing + 4],
        [-7, 3],
      ]);
      oval(g, "#a3a6a7", -5, 0, 20, 11);
      oval(g, CREAM, 1, -3, 19, 9);
      oval(g, CREAM, 16, -6, 10, 8);
      box(g, INK, 20, -9, 3, 3);
      shape(g, GOLD, [
        [22, -7],
        [38, -4],
        [23, 0],
      ]);
      box(g, HOT, 31, -5, 5, 1);
      shape(g, "#647485", [
        [-29, -5],
        [-16, -1],
        [-10, 4],
        [-25, 4],
      ]);
    }
    g.restore();
    const hy = y - (kind === "forklift" ? 69 : 31);
    box(g, INK, x - 24, hy, 48, 6);
    box(
      g,
      mode === "stun" ? CREAM : GOLD,
      x - 22,
      hy + 2,
      (44 * hp) / maxHP,
      2,
    );
  }

  const fireFrames = [];
  function fireFrame(frame) {
    if (fireFrames[frame]) return fireFrames[frame];
    const pic = bitmap(80, 80, (g) => {
      const age = frame / 10;
      const base = 8 + Math.sin(Math.min(1, age) * Math.PI * 0.78) * 24;
      const colors = [
        "#302436",
        "#633443",
        "#ac493c",
        "#e46940",
        "#ff9940",
        "#ffce5f",
        "#fff2c2",
      ];
      for (let layer = 0; layer < colors.length; layer++) {
        const radius = base * (1 - layer * 0.116);
        if (radius < 2) continue;
        const color = colors[layer];
        oval(g, color, 40, 41, radius, radius * 0.86);
        if (layer < 5)
          for (let i = 0; i < 8; i++) {
            const ang = (i * TAU) / 8 + frame * 0.18,
              dist = radius * (0.7 + (i % 3) * 0.08);
            oval(
              g,
              color,
              40 + Math.cos(ang) * dist,
              40 + Math.sin(ang) * dist,
              radius * (0.25 + (i % 3) * 0.052),
              radius * 0.31,
            );
          }
      }
      for (let i = 0; i < 13; i++) {
        const x = 40 + Math.cos(i * 7.3) * base * 0.65,
          y = 39 + Math.sin(i * 3.1) * base * 0.65;
        box(g, colors[4 + (i % 3)], x, y, 1 + (i % 4), 2);
      }
    });
    fireFrames[frame] = pic;
    return pic;
  }

  function explosion(g, blast, still) {
    const t = blast.age,
      radius = blast.r;
    if (t < 0.33 && !still) {
      const r = radius * (0.27 + t * 2.85);
      g.globalAlpha = Math.min(0.88, 1 - t * 2.5);
      stroke(g, GOLD, t < 0.11 ? 2 : 1, (p) => {
        for (let i = 0; i <= 16; i++) {
          const x = blast.x + Math.cos((i * TAU) / 16) * r,
            y = blast.y + Math.sin((i * TAU) / 16) * r * 0.91;
          if (i === 0) p.moveTo(x, y);
          else p.lineTo(x, y);
        }
      });
      g.globalAlpha = 1;
    }
    if (t < 0.5) {
      const power = radius / 54,
        size = (46 + Math.min(0.42, t) * 84) * power;
      const frame = still ? 4 : Math.min(10, Math.floor(t * 24));
      g.globalAlpha = (still ? 0.7 : 1) * Math.min(1, (0.53 - t) * 5.5);
      g.drawImage(
        fireFrame(frame),
        Math.round(blast.x - size / 2),
        Math.round(blast.y - size / 2),
        size,
        size,
      );
      g.globalAlpha = 1;
    }
  }

  function jet(g, x, y, scale = 1) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(scale, scale);
    shape(g, INK, [
      [-59, 3],
      [-32, -8],
      [-15, -11],
      [9, -10],
      [24, -18],
      [28, -18],
      [32, -9],
      [61, -5],
      [66, 3],
      [40, 8],
      [3, 10],
      [-32, 8],
    ]);
    shape(g, "#9da9ba", [
      [-57, 3],
      [-33, -6],
      [-16, -8],
      [13, -8],
      [25, -16],
      [28, -15],
      [30, -7],
      [60, -3],
      [64, 3],
      [40, 6],
      [4, 8],
      [-31, 6],
    ]);
    shape(g, "#566481", [
      [-27, 4],
      [-10, 4],
      [9, 13],
      [36, 12],
      [22, 6],
      [56, 4],
      [38, 7],
      [-11, 9],
    ]);
    shape(g, "#365260", [
      [-39, -3],
      [-24, -15],
      [-14, -14],
      [-4, -6],
      [-12, -4],
    ]);
    shape(g, "#c2e4db", [
      [-37, -4],
      [-23, -13],
      [-18, -12],
      [-21, -7],
    ]);
    box(g, CREAM, -36, 0, 60, 1);
    box(g, GOLD, 38, -1, 14, 2);
    box(g, "#81879b", -13, 4, 5, 8);
    box(g, "#81879b", 28, 5, 4, 7);
    oval(g, INK, -11, 12, 4, 4);
    oval(g, INK, 30, 12, 4, 4);
    g.restore();
  }

  function scene(a, s, still) {
    const g = a.surface;
    if (!g) return;
    const { deck, camera, player, time } = s;
    const [dark, wall, iron, edge, light, brass] = deck.palette;
    background(g, a, deck, camera, time, still);
    g.save();
    const shake = still ? 0 : Math.round(Math.sin(time * 95) * s.shake);
    g.translate(-Math.round(camera.x) + shake, -Math.round(camera.y));
    const visible = (x, w = 0) =>
      x + w >= camera.x - 24 && x <= camera.x + a.W + 24;
    const floor = A.fighting31Floor;
    for (const [x, y, kind] of deck.dressing)
      if (visible(x - 64, 128)) {
        g.drawImage(fixture(deck.style, kind, deck.palette), x - 64, y - 151);
      }
    for (const [from, to, y] of deck.fluids ?? []) {
      if (!visible(from, to - from)) continue;
      g.globalAlpha = 0.62;
      box(g, "#3f8690", from, y, to - from, floor - y);
      g.globalAlpha = 1;
      for (let x = from; x < to; x += 13) {
        box(g, "#87bac0", x, y + ((x + (still ? 0 : time * 16)) % 5) / 2, 8, 1);
      }
    }
    for (const secret of s.secrets)
      if (visible(secret.x, 83)) {
        box(g, "#262c38", secret.x - 3, secret.y - 41, 89, 50);
        box(g, edge, secret.x - 2, secret.y - 40, 88, 2);
        box(g, iron, secret.x - 3, secret.y - 39, 4, 44);
        box(g, iron, secret.x + 83, secret.y - 39, 4, 44);
        box(g, "#151a26", secret.x + 2, secret.y - 30, 80, 33);
        label(g, "STOWAWAY", secret.x + 42, secret.y - 24, GOLD, 7, "center");
        for (let i = 7; i < 81; i += 14) {
          box(g, wall, secret.x + i, secret.y - 19, 9, 15);
          box(g, edge, secret.x + i, secret.y - 19, 9, 1);
        }
      }
    for (const p of s.platforms)
      if (visible(p.x, p.w)) {
        if (p.moving) {
          box(g, iron, p.x + 4, p.top - 26, 2, p.y - p.top + 26);
          box(g, edge, p.x + p.w - 6, p.top - 26, 2, p.y - p.top + 26);
        }
        const firstTile = Math.max(
          0,
          Math.floor((camera.x - p.x - 24) / 24) * 24,
        );
        const lastTile = Math.min(
          p.w,
          Math.ceil((camera.x + a.W - p.x + 24) / 24) * 24,
        );
        plating(
          g,
          deck,
          p.x + firstTile,
          p.y,
          lastTile - firstTile,
          p.depth ?? 16,
        );
        if (!p.moving && p.y < floor) {
          shape(g, iron, [
            [p.x + 5, p.y + 14],
            [p.x + 25, p.y + 14],
            [p.x + 5, p.y + 32],
          ]);
          shape(g, iron, [
            [p.x + p.w - 25, p.y + 14],
            [p.x + p.w - 5, p.y + 14],
            [p.x + p.w - 5, p.y + 32],
          ]);
        }
      }
    for (const [x, top, bottom] of deck.ladders)
      if (visible(x - 12, 24)) ladder(g, x, top, bottom, deck.palette);
    for (const v of s.vents)
      if (visible(v.x - 22, 44)) {
        box(g, dark, v.x - 14, v.y - 3, 28, 5);
        box(g, v.phase > 0.56 ? GOLD : edge, v.x - 12, v.y - 4, 24, 2);
        if (v.phase > 0.69)
          for (let i = 0; i < 7; i++) {
            const sway = still ? 0 : Math.sin(time * 8 + i) * 4;
            oval(
              g,
              i % 2 ? "#c4cbd1" : "#899daa",
              v.x + sway,
              v.y - 8 - i * 7,
              7 + i * 0.75,
              3 + i * 0.45,
            );
          }
      }
    for (const c of s.crates)
      if (visible(c.x - 20, 40)) {
        if (c.warn > 0) {
          box(g, INK, c.x - 15, floor - 5, 30, 5);
          box(g, HOT, c.x - 13, floor - 3, 26, 2);
          label(g, "!", c.x, floor - 12, GOLD, 11, "center");
        } else {
          box(g, INK, c.x - 12, c.y - 11, 24, 22);
          box(g, "#aa7250", c.x - 10, c.y - 9, 20, 18);
          box(g, "#d6a673", c.x - 9, c.y - 8, 18, 2);
          box(g, "#6b4138", c.x - 9, c.y + 4, 18, 3);
        }
      }
    if (visible(deck.exit[0] - 24, 48))
      gate(g, ...deck.exit, s.open, deck.palette, time, still);
    for (const o of s.objects)
      if (o.hp > 0 && visible(o.x - o.w / 2, o.w))
        wreck(g, o, deck, time, still);
    for (const item of s.pickups)
      if (!item.taken && visible(item.x - 10, 20)) {
        const bob = still ? 0 : Math.sin(time * 4 + item.x) * 2;
        oval(g, INK, item.x, item.y + bob, 9, 9);
        oval(g, GOLD, item.x, item.y + bob, 7, 7);
        box(g, "#ffe996", item.x - 2, item.y - 4 + bob, 3, 7);
        box(g, CREAM, item.x - 3, item.y - 3 + bob, 6, 2);
      }
    if (s.boss?.kind === "gull" && ["windup", "dive"].includes(s.boss.mode)) {
      oval(g, INK, s.boss.target, floor - 2, 27, 4);
      box(g, GOLD, s.boss.target - 3, floor - 5, 6, 1);
    }
    if (s.boss) boss(g, s.boss, time, still);
    if (player.inv <= 0 || still || Math.floor(player.inv * 11) % 4 !== 0)
      melix(g, player.pose, player.poseTime, player.x, player.y, player.face);
    if (s.bomb) bomb(g, s.bomb.x, s.bomb.y, s.bomb.age / s.fuse, still);
    for (const b of s.blasts) explosion(g, b, still);
    for (const particle of s.particles) {
      g.globalAlpha = Math.min(1, particle.life * 3);
      if (particle.smoke)
        oval(
          g,
          particle.color,
          particle.x,
          particle.y,
          particle.size,
          particle.size * 0.76,
        );
      else
        box(
          g,
          particle.color,
          particle.x,
          particle.y,
          particle.size,
          Math.max(1, particle.size - 1),
        );
    }
    g.globalAlpha = 1;
    g.restore();

    if (deck.dark && !s.power) {
      const px = player.x - camera.x,
        py = player.y - camera.y - 18;
      const light = g.createRadialGradient(px, py, 38, px, py, 146);
      light.addColorStop(0, "#080b1b00");
      light.addColorStop(0.62, "#080b1b66");
      light.addColorStop(1, "#050815b8");
      box(g, light, 0, 0, a.W, a.H);
    }
    if (s.bomb?.held) {
      const x = player.x - camera.x,
        y = player.y - camera.y - 51;
      const n = Math.ceil((s.bomb.age / s.fuse) * 10);
      box(g, INK, x - 19, y - 1, 38, 6);
      for (let i = 0; i < 10; i++)
        box(
          g,
          i < n ? (i < 6 ? GOLD : HOT) : "#684f50",
          x - 17 + i * 3.5,
          y,
          2.6,
          3.5,
        );
    }

    box(g, "#0f1824", 0, 0, a.W, 25);
    box(g, "#474653", 0, 24, a.W, 1);
    label(g, `DECK ${String(a.stage).padStart(2, "0")} / 08`, 8, 16, GOLD, 10);
    const right = a.W - 8,
      w = Math.min(92, a.W * 0.24);
    label(g, "FUEL", right - w - 7, 16, CREAM, 8, "right");
    box(g, "#384050", right - w, 8, w, 8);
    box(
      g,
      s.fuel < 15 ? HOT : "#9dc5a7",
      right - w + 1,
      9,
      (w - 2) * Math.max(0, s.fuel / deck.time),
      6,
    );
    label(
      g,
      s.open ? "HATCH OPEN" : `TARGETS ${s.targets}`,
      a.W / 2,
      16,
      s.open ? "#afdaba" : CREAM,
      8,
      "center",
    );
    if (s.intro > 0 || s.banner) {
      const big = s.intro > 0,
        y = big ? 46 : 34,
        width = Math.min(a.W - 24, big ? 262 : 252);
      g.globalAlpha = big ? 0.96 : 0.92;
      box(g, "#121b29", a.W / 2 - width / 2, y, width, big ? 56 : 24);
      box(g, big ? GOLD : edge, a.W / 2 - width / 2, y, width, 2);
      g.globalAlpha = 1;
      if (big) {
        const opener = a.stage === 1 && s.intro > 2.1;
        label(
          g,
          opener ? "CARRIER ALERT" : deck.call,
          a.W / 2,
          y + 13,
          GOLD,
          8,
          "center",
        );
        label(
          g,
          opener ? "FIGHTING 31" : deck.name,
          a.W / 2,
          y + 31,
          CREAM,
          16,
          "center",
        );
        label(
          g,
          opener ? "POWER DOWN. JET INBOUND." : deck.tip,
          a.W / 2,
          y + 46,
          "#bcc9c9",
          8,
          "center",
        );
      } else label(g, s.banner, a.W / 2, y + 16, CREAM, 9, "center");
    }
  }

  function ending(a, t, still) {
    const g = a.surface;
    if (!g) return;
    const { W, H } = a,
      runway = H - 52,
      center = W / 2;
    box(g, "#18223a", 0, 0, W, H);
    for (let i = 0; i < 7; i++)
      box(
        g,
        [
          "#1d2740",
          "#293351",
          "#37435e",
          "#515575",
          "#626680",
          "#81768a",
          "#a18c98",
        ][i],
        0,
        (i * runway) / 7,
        W,
        runway / 7 + 1,
      );
    for (let i = 0; i < 40; i++)
      box(
        g,
        i % 5 === 0 ? GOLD : CREAM,
        (i * 83) % W,
        (i * 47) % (runway - 6),
        i % 5 === 0 ? 2 : 1,
        1,
      );
    oval(g, "#f5dc95", W - 47, 45, 16, 16);
    oval(g, "#ddd08e", W - 51, 43, 3, 2);
    box(g, "#2d394b", 0, runway, W, 52);
    box(g, "#8a8492", 0, runway, W, 2);
    for (let i = 8; i < W; i += 29) {
      box(g, GOLD, i, runway + 18, 13, 2);
      box(g, "#404959", i + 5, runway + 34, 5, 1);
    }
    const landing = Math.min(1, t / 3),
      shipX = W + 80 - (W * 0.46 + 80) * landing;
    jet(g, shipX, runway - 14 - (1 - landing) * 113, Math.min(1.15, W / 320));
    const catX = center - 66,
      catY = runway + 5;
    if (t > 3.2 && t < 7.7) {
      const x = center + 52 - Math.min(56, (t - 3.2) * 32);
      box(g, INK, x - 7, runway - 18, 14, 18);
      box(g, "#718973", x - 6, runway - 18, 12, 11);
      oval(g, CREAM, x, runway - 23, 6, 6);
      box(g, GOLD, x - 6, runway - 29, 12, 2);
      box(g, "#b7c292", x - 8, runway - 13 - (t > 4.4 ? 7 : 0), 7, 3);
      if (t > 4.4) label(g, "good cat.", x, runway - 42, CREAM, 11, "center");
    }
    if (t > 6.6) {
      for (let i = 0; i < 5; i++) {
        box(g, "#8a7661", catX - 17 + i * 6, runway + 9 - i * 3, 42 - i * 6, 3);
        box(g, CREAM, catX - 17 + i * 6, runway + 8 - i * 3, 32 - i * 5, 1);
      }
      melix(g, "sleep", t, catX + 10, catY - 4, 1);
      label(g, "z", catX + 24, catY - 19, CREAM, 10);
    } else melix(g, "victory", t, catX, catY, 1);
    if (t > 8.4) bomb(g, catX - 23, catY - 10, 0.88, still);
    if (t > 8.4) label(g, "ssss", catX - 26, catY - 28, GOLD, 7, "center");
    if (t > 9.7) {
      box(g, INK, center - 119, 37, 238, 67);
      box(g, GOLD, center - 119, 37, 238, 2);
      label(g, "FIGHTING 31", center, 66, GOLD, 24, "center");
      label(g, "JET SAFELY HOME", center, 83, CREAM, 9, "center");
      label(g, "TAP OR ENTER TO CONTINUE", center, 97, "#c0cdd5", 8, "center");
    }
  }

  A.fighting31Art = { scene, ending, melix };
})();
