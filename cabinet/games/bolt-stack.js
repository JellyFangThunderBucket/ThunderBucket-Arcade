(() => {
  "use strict";
  const A = globalThis.ThunderBucket;
  const DECK = 226;
  const BEAM = 13;
  const GUTTER = 15;
  const PALETTE = [
    ["#e4a550", "#ffe397", "#88613c"],
    ["#74c1af", "#aae7cf", "#437e75"],
    ["#a2a8db", "#d8daf5", "#656c9b"],
    ["#e69079", "#ffc2a1", "#92504f"],
  ];

  function create(a, reduced) {
    const { W, H, P, clamp, rect, text } = a;
    const base = { x: 58, width: 108, level: 0 };
    const beams = [base],
      fragments = [];
    let top = base,
      beam,
      side = 1,
      level = 0,
      camera = 0,
      wait = 0;
    let streak = 0,
      message = "TIME YOUR DROP",
      messageTime = 1.8,
      phase = 0;
    const targetCamera = () => Math.max(0, level - 8) * BEAM;
    const row = (n) => DECK - n * BEAM + camera;

    function launch() {
      const width = top.width;
      beam = { x: side > 0 ? GUTTER : W - GUTTER - width, width, dir: side };
      side *= -1;
    }

    function fragment(x, width, level) {
      if (!reduced && width > 0)
        fragments.push({
          x,
          width,
          y: DECK - level * BEAM,
          drift: beam.dir * 35,
          vy: -20,
          life: 0.7,
          level,
        });
    }

    function drop() {
      const left = Math.max(top.x, beam.x);
      const right = Math.min(top.x + top.width, beam.x + beam.width);
      const perfect = Math.abs(top.x - beam.x) <= 3;
      const next = level + 1;
      if (!perfect && right <= left) {
        fragment(beam.x, beam.width, next);
        message = "MISSED · TRY AGAIN";
        messageTime = 1.3;
        streak = 0;
        beam = null;
        wait = 0.48;
        a.damage();
        return;
      }
      let x = perfect ? top.x : left;
      let width = perfect ? top.width : right - left;
      if (!perfect) {
        fragment(beam.x, left - beam.x, next);
        fragment(right, beam.x + beam.width - right, next);
      }
      streak = perfect ? streak + 1 : 0;
      a.add(perfect ? 75 : 30);
      a.sound(perfect ? "bonus" : "pickup");
      messageTime = 1.0;
      message = perfect ? "PERFECT" : "BEAM LOCKED";
      if (streak % 3 === 0 && streak > 0) {
        width = Math.min(base.width, width + 14);
        x = clamp(x + (top.width - width) / 2, GUTTER, W - GUTTER - width);
        message = "REINFORCED";
        a.award("bolt-stack-three");
        a.feedback("confirm");
      }
      top = { x, width, level: ++level };
      beams.push(top);
      if (beams.length > 15) beams.shift();
      if (level >= 20) a.award("bolt-stack-twenty");
      if (level % 5 === 0) {
        a.add(50);
        a.next();
      }
      beam = null;
      wait = 0.16;
    }

    function step(dt) {
      phase += dt;
      messageTime -= dt;
      camera = reduced
        ? targetCamera()
        : camera + (targetCamera() - camera) * Math.min(1, dt * 11);
      if (beam) {
        // Use the last rendered position for tap timing before moving the carriage.
        if (a.action) drop();
        else {
          const speed = Math.min(242, 71 + (a.stage - 1) * 15 + level * 1.4);
          beam.x += dt * speed * beam.dir;
          const limit = W - GUTTER - beam.width;
          if (beam.x >= limit || beam.x <= GUTTER) {
            beam.x = clamp(beam.x, GUTTER, limit);
            beam.dir = beam.x === GUTTER ? 1 : -1;
          }
        }
      } else if ((wait -= dt) <= 0) launch();

      for (let i = fragments.length - 1; i >= 0; i--) {
        const part = fragments[i];
        part.x += part.drift * dt;
        part.y += part.vy * dt;
        part.vy += 430 * dt;
        if ((part.life -= dt) <= 0) fragments.splice(i, 1);
      }
    }

    function drawBeam(x, y, width, layer, moving = false) {
      const [light, edge, dark] =
        PALETTE[Math.floor(layer / 5) % PALETTE.length];
      rect(x + 1, y + 2, width, BEAM - 1, "#172633");
      rect(x, y, width, BEAM - 1, light);
      rect(x, y, width, 2, edge);
      rect(x, y + BEAM - 3, width, 2, dark);
      for (let xx = 4; xx < width - 3; xx += 12) {
        rect(x + xx, y + 4, 2, 2, dark);
        rect(x + xx + 1, y + 7, 2, 1, edge);
      }
      if (moving) {
        const hook = x + width / 2;
        rect(hook - 1, 39, 2, y - 39, "#a7b6bf");
        rect(hook - 3, y - 3, 6, 3, "#ffd683");
      }
    }

    function draw() {
      a.bg("#202e3e");
      for (const x of [21, 59, 164, 201]) {
        rect(x, 24, 4, 198, "#2b3d4f");
        for (let y = 32; y < 215; y += 18) rect(x + 1, y, 2, 2, "#516171");
      }
      for (let y = 60; y < 225; y += 29) {
        rect(16, y, W - 32, 1, "#304255");
        for (let x = 28; x < W - 15; x += 30) rect(x, y + 4, 14, 3, "#27394b");
      }
      rect(GUTTER, 36, W - GUTTER * 2, 4, "#687b87");
      rect(GUTTER, 36, W - GUTTER * 2, 1, "#adb8ba");
      for (let x = GUTTER + 2; x < W - GUTTER; x += 12)
        rect(x, 39, 5, 1, "#e5b66d");

      for (const b of beams)
        if (row(b.level) < H) drawBeam(b.x, row(b.level), b.width, b.level);
      if (beam) {
        const x = Math.max(top.x, beam.x),
          end = Math.min(top.x + top.width, beam.x + beam.width);
        if (end > x) rect(x, row(top.level) - 3, end - x, 2, "#fbebad");
        drawBeam(beam.x, row(level + 1) - 15, beam.width, level + 1, true);
      }
      for (const f of fragments) drawBeam(f.x, f.y + camera, f.width, f.level);
      rect(0, 0, W, 27, "#172434");
      rect(0, 26, W, 1, "#607281");
      text("HEIGHT " + level, 11, 11, P.cream);
      text("PERFECT ×" + streak, W - 11, 11, P.gold, 9, "right");
      text(
        messageTime > 0 ? message : "DROP OVER THE PLATFORM",
        W / 2,
        22,
        P.cream,
        8,
        "center",
      );
      rect(0, H - 15, W, 15, "#172434");
      const signal =
        reduced || Math.floor(phase * 2) % 2 === 0 ? "#eeb96a" : "#be8348";
      for (let x = 9; x < W; x += 19) rect(x, H - 10, 9, 3, signal);
    }

    launch();
    return { step, draw };
  }

  A.registerCartridge({
    ...A.cartridgeById("bolt-stack"),
    installed: true,
    create(ctx) {
      return A.makeGame((a) => create(a, ctx.reducedMotion), {
        ...ctx,
        controls: "action",
        showNotices: false,
      });
    },
  });
})();
