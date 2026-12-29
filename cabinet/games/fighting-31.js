/* Fighting 31 — original ThunderBucket cartridge.
   A black-and-white cat carries a lit bomb to a gold post.
   Visual identity is gold and black. It is not a squadron insignia. */
(() => {
  const A = globalThis.ThunderBucket;
  A.registerCartridge({
    ...A.cartridgeById("fighting-31"),
    installed: true,
    create(ctx) {
      return A.makeGame((a) => {
        const { W, H, P, rect, text } = a;
        const CAT = { w: 12, h: 16 };
        let course, cat, fuse, maxFuse, inv, coyote, buffer, face, hop, runT, delivered, warned;

        function mulberry(seed) {
          let s = seed >>> 0;
          return () => {
            s = (s + 0x6d2b79f5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), s | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
        }

        function bounds(stage) {
          return Math.max(15, 28 - (stage - 1) * 1.35);
        }

        function build(stage) {
          const rand = mulberry(0x310031 + stage * 97);
          const plats = [{ x: 0, y: 200, w: 108, h: 16 }];
          const spikes = [];
          const sparks = [];
          const cinders = [];
          let cursor = 108;
          let y = 200;
          const pads = 5 + Math.min(7, stage);
          for (let i = 0; i < pads; i++) {
            const gap = 22 + Math.floor(rand() * 8) + Math.min(18, (stage - 1) * 4);
            const w = 52 + Math.floor(rand() * 24);
            const shift = rand() < 0.45 ? -16 : rand() < 0.55 ? 0 : 14;
            y = Math.max(104, Math.min(200, y + shift));
            const x = cursor + gap;
            plats.push({ x, y, w, h: 12 });
            if (i > 0 && i < pads - 1 && rand() < 0.34 + stage * 0.03) {
              spikes.push({ x: x + w - 26, y: y - 7, w: 14, h: 7 });
            }
            if (rand() < 0.72) sparks.push({ x: x + w * 0.45, y: y - 26, got: false });
            if (stage > 1 && i > 0 && rand() < 0.42) {
              cinders.push({
                x: x + 6,
                y: y - 32,
                w: 8,
                h: 8,
                min: x + 6,
                max: x + w - 16,
                dir: rand() < 0.5 ? -1 : 1,
                v: 30 + stage * 8,
              });
            }
            cursor = x + w;
          }
          const last = plats[plats.length - 1];
          return {
            plats,
            spikes,
            sparks,
            cinders,
            goal: { x: last.x + last.w * 0.5 - 6, y: last.y - 28, w: 12, h: 24 },
            width: cursor + 36,
            fuse: bounds(stage),
            spawn: { x: 14, y: 184 },
          };
        }

        function place() {
          cat.x = course.spawn.x;
          cat.y = course.spawn.y;
          cat.vx = 0;
          cat.vy = 0;
        }

        function loadCourse() {
          course = build(a.stage || 1);
          maxFuse = course.fuse;
          fuse = maxFuse;
          warned = false;
          inv = 0.6;
          coyote = 0;
          buffer = 0;
          place();
        }

        cat = { x: 14, y: 184, vx: 0, vy: 0 };
        face = 1;
        hop = false;
        runT = 0;
        delivered = 0;
        loadCourse();

        function hit(box, other) {
          return a.hit(box, other);
        }

        function body() {
          return { x: cat.x, y: cat.y, w: CAT.w, h: CAT.h };
        }

        function hurt(kind) {
          if (inv > 0) return;
          inv = 1.15;
          a.damage();
          a.sound(kind === "fuse" ? "warn" : "zap");
          if (kind === "fuse") fuse = maxFuse;
          place();
        }

        let actionWas = false;
        let swipeWas = null;

        function step(dt) {
          const speed = 104 + Math.min(48, (a.stage - 1) * 8);
          const dir = +a.held.has("right") - +a.held.has("left");
          if (dir) cat.vx = dir * speed;
          else if (a.ptr.down) {
            const screen = cat.x - cam() + CAT.w * 0.5;
            const delta = a.ptr.x - screen;
            cat.vx = Math.abs(delta) < 8 ? 0 : Math.sign(delta) * speed;
          } else cat.vx = 0;
          if (cat.vx) face = cat.vx > 0 ? 1 : -1;

          const pressed = Boolean(a.action);
          const swiped = a.swipe === "up" && swipeWas !== "up";
          if ((pressed && !actionWas) || swiped) buffer = 0.12;
          actionWas = pressed;
          swipeWas = a.swipe || null;
          buffer = Math.max(0, buffer - dt);
          const slice = dt / 4;
          let grounded = false;
          for (let sub = 0; sub < 4; sub++) {
            cat.vy = Math.min(380, cat.vy + 860 * slice);
            const prev = cat.y;
            cat.x += cat.vx * slice;
            cat.y += cat.vy * slice;
            if (cat.x < 0) cat.x = 0;
            if (cat.x > course.width - CAT.w) cat.x = course.width - CAT.w;
            grounded = false;
            if (cat.vy >= 0) {
              const feet = prev + CAT.h;
              for (const p of course.plats) {
                const box = body();
                if (
                  feet <= p.y + 3 &&
                  box.y + box.h >= p.y &&
                  box.x + box.w > p.x + 2 &&
                  box.x < p.x + p.w - 2
                ) {
                  cat.y = p.y - CAT.h;
                  cat.vy = 0;
                  grounded = true;
                  break;
                }
              }
            }
            if (buffer > 0 && grounded) {
              cat.vy = -272;
              buffer = 0;
              grounded = false;
              hop = true;
              a.sound("jump");
            }
          }
          coyote = grounded ? 0.1 : coyote - dt;
          if (buffer > 0 && coyote > 0) {
            cat.vy = -272;
            buffer = 0;
            coyote = 0;
            hop = true;
            a.sound("jump");
          } else if (grounded) hop = false;

          fuse -= dt;
          inv = Math.max(0, inv - dt);
          runT += dt;
          if (fuse <= 5 && !warned) {
            warned = true;
            a.sound("warn");
          }
          if (fuse <= 0) hurt("fuse");

          const box = body();
          if (cat.y > H + 24) hurt("pit");
          if (inv <= 0) {
            for (const s of course.spikes) if (hit(box, s)) hurt("spike");
            for (const c of course.cinders) {
              c.x += c.dir * c.v * dt;
              if (c.x < c.min || c.x > c.max) {
                c.dir *= -1;
                c.x = Math.max(c.min, Math.min(c.max, c.x));
              }
              if (hit(box, c)) hurt("cinder");
            }
          } else {
            for (const c of course.cinders) {
              c.x += c.dir * c.v * dt;
              if (c.x < c.min || c.x > c.max) {
                c.dir *= -1;
                c.x = Math.max(c.min, Math.min(c.max, c.x));
              }
            }
          }

          for (const spark of course.sparks) {
            if (spark.got) continue;
            if (hit(box, { x: spark.x - 4, y: spark.y - 4, w: 8, h: 8 })) {
              spark.got = true;
              fuse = Math.min(maxFuse, fuse + 2);
              a.add(25);
              a.sound("pickup");
            }
          }

          if (inv <= 0 && hit(box, course.goal)) {
            const bonus = Math.max(0, Math.floor(fuse * 12));
            a.add(200 + bonus);
            if (fuse >= maxFuse * 0.5) a.award("fighting-31-spare");
            delivered += 1;
            if (delivered >= 3) a.award("fighting-31-three");
            a.sound("bonus");
            a.notice("DELIVERED");
            a.next();
            loadCourse();
          }
        }

        function cam() {
          return Math.max(0, Math.min(course.width - W, cat.x - 78));
        }

        function blot(viewX, dx, dy, w, h, color) {
          const left = face > 0 ? viewX + dx : viewX + 18 - dx - w;
          rect(Math.round(left), Math.round(cat.y + dy), w, h, color);
        }

        function draw() {
          const view = cam();
          a.bg(P.cream);
          for (let i = 0; i < 7; i++) {
            rect(((i * 52 - view * 0.25) % 260) - 24, 40 + (i % 4) * 36, 34, 3, P.gold);
          }
          for (const p of course.plats) {
            rect(p.x - view, p.y, p.w, p.h, P.navy);
            rect(p.x - view, p.y, p.w, 2, P.gold);
          }
          for (const s of course.spikes) {
            const x = s.x - view;
            rect(x, s.y + 4, s.w, 3, P.navy);
            rect(x + 2, s.y + 2, 3, 4, P.navy);
            rect(x + 8, s.y + 2, 3, 4, P.navy);
            rect(x + 2, s.y, 2, 2, P.red);
            rect(x + 8, s.y, 2, 2, P.red);
          }
          for (const spark of course.sparks) {
            if (spark.got) continue;
            const bob = ctx.reducedMotion ? 0 : Math.sin(runT * 6 + spark.x) * 1.5;
            rect(spark.x - view - 1, spark.y + bob, 3, 5, P.gold);
            rect(spark.x - view, spark.y + 5 + bob, 1, 3, P.navy);
          }
          for (const c of course.cinders) {
            rect(c.x - view, c.y, c.w, c.h, P.navy);
            rect(c.x - view + 2, c.y + 2, 4, 4, P.red);
          }
          const g = course.goal;
          const flick = ctx.reducedMotion ? 0 : Math.floor(runT * 8) % 2;
          rect(g.x - view + 4, g.y, 4, g.h, P.navy);
          rect(g.x - view, g.y + flick, g.w, 8, P.gold);
          rect(g.x - view + 3, g.y + 2 + flick, 6, 4, P.cream);

          const blink = inv > 0 && !ctx.reducedMotion && Math.floor(inv * 12) % 2 === 0;
          if (!blink) {
            const stepFrame = Math.floor(runT * 10) % 2;
            const lift = !hop && cat.vx && stepFrame ? 2 : 0;
            const x = cat.x - view;
            blot(x, 3, 0, 3, 3, P.navy);
            blot(x, 9, 1, 3, 3, P.navy);
            blot(x, 2, 3, 11, 7, P.navy);
            blot(x, 8, 5, 5, 4, P.cream);
            blot(x, 9, 5, 2, 2, P.white);
            blot(x, 10, 6, 1, 1, P.navy);
            blot(x, 3, 10, 9, 6, P.navy);
            blot(x, 7, 11, 4, 4, P.cream);
            blot(x, 3, 15, 3, 3 - (lift ? 1 : 0), P.navy);
            blot(x, 8, 15 - lift, 3, 3, P.navy);
            blot(x, 0, 11, 3, 2, P.navy);
            blot(x, 12, 8, 7, 7, P.navy);
            blot(x, 14, 10, 3, 2, P.gold);
            blot(x, 14, 5, 2, 3, P.navy);
            const spark = Math.floor(runT * 14) % 3;
            const sparkColor = spark === 0 ? P.gold : spark === 1 ? P.red : P.cream;
            blot(x, 13 + (ctx.reducedMotion ? 0 : spark), 3, 2, 2, sparkColor);
          }

          text("FUSE " + Math.max(0, Math.ceil(fuse)), 7, 12, fuse < 5 ? P.red : P.navy);
          text("RUN " + a.stage, W - 7, 12, P.navy, 9, "right");
          const ratio = maxFuse ? Math.max(0, fuse / maxFuse) : 0;
          rect(7, 16, 78, 3, P.navy);
          if (ratio > 0) rect(7, 16, Math.max(1, Math.round(78 * ratio)), 3, fuse < 5 ? P.red : P.gold);
        }

        return { step, draw };
      }, ctx);
    },
  });
})();
