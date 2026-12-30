(() => {
  "use strict";
  const A = globalThis.ThunderBucket;
  const TARGET = 12;
  const FIELD_TOP = 25;
  const CRAFT = [
    [
      "...a...",
      "...h...",
      "..aaa..",
      ".aaaaa.",
      "aahabaa",
      "a.a.a.a",
      "...e...",
    ],
    [
      "...a...",
      "..aha..",
      "..aba..",
      ".aabaa.",
      "aahaaha",
      "aa.a.aa",
      ".e.e.e.",
    ],
    [
      "...h...",
      "...a...",
      ".aaba..",
      ".aabaa.",
      "aahabaa",
      "aa.a.aa",
      "e..e..e",
    ],
    [
      "...h...",
      "..aba..",
      "a.aea.a",
      "ahabaha",
      "aahbhaa",
      "aa.a.aa",
      "e..e..e",
    ],
  ];
  const TIERS = [
    {
      name: "SCOUT",
      gun: "BOLT",
      color: "#9dbce7",
      speed: 141,
      cooldown: 0.28,
      bolt: 220,
      power: 1,
      pierce: 1,
      length: 6,
    },
    {
      name: "KESTREL",
      gun: "PULSE",
      color: "#8bdec2",
      speed: 163,
      cooldown: 0.24,
      bolt: 248,
      power: 1,
      pierce: 1,
      length: 9,
    },
    {
      name: "INTERCEPTOR",
      gun: "PLASMA",
      color: "#c9a9f2",
      speed: 181,
      cooldown: 0.22,
      bolt: 272,
      power: 2,
      pierce: 1,
      length: 11,
    },
    {
      name: "THUNDERWING",
      gun: "RAIL",
      color: "#f4cb72",
      speed: 196,
      cooldown: 0.2,
      bolt: 302,
      power: 2,
      pierce: 2,
      length: 13,
    },
  ];
  const DRONE = [".rrr.", "rwrwr", "rrrrr", ".r.r."];
  const STRIKER = ["..w..", ".rrr.", "rrwrr", "rwwwr", "r...r"];
  const WINGS = [-1, 0, 1];

  function create(a, reduced) {
    const { W, H, P, clamp, random, hit, rect, text, sprite } = a;
    const enemies = [],
      shots = [],
      threats = [],
      sparks = [];
    const player = { x: W / 2, y: H - 35 };
    let tier = TIERS[0],
      time = 0,
      spawn = 0.48,
      fire = 0.05,
      kills = 0,
      cleared = 0;
    let wide = true,
      invulnerability = 0,
      touched = false,
      shield = false,
      banner = 1.7;
    const spread = () => (wide ? 19 : 10);
    const plane = (wing) => ({
      x: player.x + wing * spread(),
      y: player.y + Math.abs(wing) * 4,
    });

    function move(dt) {
      if (a.action) {
        wide = !wide;
        a.sound("bounce");
      }
      const dx = Number(a.held.has("right")) - Number(a.held.has("left"));
      const dy = Number(a.held.has("down")) - Number(a.held.has("up"));
      const distance = tier.speed * dt;
      if (dx || dy) {
        const scale = distance / Math.hypot(dx, dy);
        player.x += dx * scale;
        player.y += dy * scale;
      } else if (a.ptr.down) {
        const x = clamp(a.ptr.x, spread() + 8, W - spread() - 8);
        const y = clamp(a.ptr.y, FIELD_TOP + 10, H - 13);
        const follow = Math.min(
          1,
          distance / (Math.hypot(x - player.x, y - player.y) || 1),
        );
        player.x += (x - player.x) * follow;
        player.y += (y - player.y) * follow;
      }
      player.x = clamp(player.x, spread() + 8, W - spread() - 8);
      player.y = clamp(player.y, FIELD_TOP + 10, H - 13);
    }

    function salvo() {
      for (const wing of WINGS) {
        const p = plane(wing);
        shots.push({
          x: p.x,
          y: p.y - 7,
          vx: wide ? wing * 32 : 0,
          vy: -tier.bolt,
          damage: tier.power,
          pierce: tier.pierce,
          length: tier.length,
          width: tier.power > 1 ? 4 : 2,
        });
      }
    }

    function spawnDrone() {
      const x = random(16, W - 16);
      const tough = a.stage > 1 && random(0, 1) < Math.min(0.48, a.stage * 0.1);
      const fast = !tough && a.stage > 2 && random(0, 1) < 0.34;
      enemies.push({
        x,
        origin: x,
        y: FIELD_TOP - 11,
        age: 0,
        phase: random(0, 6.3),
        tough,
        fast,
        hp: tough ? 3 : 1,
        fired: false,
      });
    }

    function playerHit(x, y, w, h) {
      return WINGS.some((wing) => {
        const p = plane(wing);
        const half = wing === 0 ? 6 : 4;
        return hit(
          { x, y, w, h },
          { x: p.x - half, y: p.y - 5, w: half * 2, h: 11 },
        );
      });
    }

    function burst(x, y, color) {
      if (reduced) return;
      for (let i = 0; i < 6 && sparks.length < 48; i++)
        sparks.push({
          x,
          y,
          vx: random(-44, 44),
          vy: random(-48, 32),
          life: 0.32,
          color,
        });
    }

    function takeHit() {
      invulnerability = 1.15;
      touched = true;
      burst(player.x, player.y, P.blue);
      if (shield) {
        shield = false;
        a.sound("bounce");
        a.feedback("selection");
      } else a.damage();
    }

    function nextWave() {
      if (!touched) a.award("thunder-squadron-clear");
      cleared++;
      if (cleared >= 3) a.award("thunder-squadron-ace");
      a.add(100);
      a.next();
      kills = 0;
      tier = TIERS[Math.min(cleared, TIERS.length - 1)];
      shield = true;
      touched = false;
      invulnerability = 0;
      banner = 2.15;
      spawn = 0.55;
      fire = 0.07;
      enemies.length = shots.length = threats.length = 0;
    }

    function step(dt) {
      time += dt;
      banner = Math.max(0, banner - dt);
      invulnerability = Math.max(0, invulnerability - dt);
      move(dt);
      fire -= dt;
      if (fire <= 0) {
        salvo();
        fire += tier.cooldown * (wide ? 1 : 0.76);
      }
      spawn -= dt;
      if (spawn <= 0) {
        spawnDrone();
        spawn += Math.max(0.34, 0.72 - a.stage * 0.041);
      }

      for (let i = shots.length - 1; i >= 0; i--) {
        const shot = shots[i];
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        if (shot.y + shot.length < FIELD_TOP || shot.x < -4 || shot.x > W + 4)
          shots.splice(i, 1);
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.age += dt;
        e.y += (35 + Math.min(48, a.stage * 4) + (e.fast ? 23 : 0)) * dt;
        e.x = clamp(
          e.origin +
            Math.sin(e.age * (e.fast ? 4.3 : 2.6) + e.phase) *
              (e.fast ? 29 : 17),
          9,
          W - 9,
        );
        if (!e.fired && e.y > (e.tough ? 54 : 69)) {
          e.fired = true;
          const dx = player.x - e.x,
            dy = player.y - e.y;
          // Keep a readable gap between the drone and a point-blank shot.
          if (Math.hypot(dx, dy) >= 23) {
            const speed = (e.tough ? 94 : 83) + Math.min(a.stage, 14) * 3;
            const scale = speed / Math.hypot(dx, dy);
            threats.push({ x: e.x, y: e.y, vx: dx * scale, vy: dy * scale });
          }
        }
        const bounds = { x: e.x - 8, y: e.y - 6, w: 16, h: 13 };
        for (let j = shots.length - 1; j >= 0 && e.hp > 0; j--) {
          const s = shots[j];
          if (
            s.last === e ||
            !hit(bounds, {
              x: s.x - s.width / 2,
              y: s.y,
              w: s.width,
              h: s.length,
            })
          )
            continue;
          s.last = e;
          e.hp -= s.damage;
          if (--s.pierce === 0) shots.splice(j, 1);
        }
        if (e.hp <= 0) {
          enemies.splice(i, 1);
          a.add(e.tough ? 55 : wide ? 20 : 30);
          a.sound(e.tough ? "bonus" : "pickup");
          burst(e.x, e.y, e.tough ? P.purple : P.gold);
          if (++kills === TARGET) {
            nextWave();
            return;
          }
        } else if (e.y > H + 12) enemies.splice(i, 1);
        else if (
          !invulnerability &&
          playerHit(bounds.x, bounds.y, bounds.w, bounds.h)
        ) {
          enemies.splice(i, 1);
          takeHit();
        }
        if (a.lives <= 0) return;
      }
      for (let i = threats.length - 1; i >= 0; i--) {
        const r = threats[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        if (r.y > H + 6 || r.y < FIELD_TOP - 6 || r.x < -6 || r.x > W + 6)
          threats.splice(i, 1);
        else if (!invulnerability && playerHit(r.x - 3, r.y - 3, 6, 6)) {
          threats.splice(i, 1);
          takeHit();
          if (a.lives <= 0) return;
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if ((p.life -= dt) <= 0) sparks.splice(i, 1);
      }
    }

    function draw() {
      a.bg("#15243a");
      for (let i = 0; i < 52; i++) {
        const speed = reduced ? 0 : 10 + (i % 3) * 10;
        const y = FIELD_TOP + ((i * 47 + time * speed) % (H - FIELD_TOP));
        rect(
          (i * 73) % W,
          y,
          i % 3 === 0 ? 2 : 1,
          i % 3 === 0 ? 2 : 1,
          i % 4 === 0 ? "#879fb9" : "#3d526c",
        );
      }
      for (const s of shots) {
        rect(s.x - s.width / 2, s.y, s.width, s.length, tier.color);
        rect(s.x - 0.5, s.y, 1, Math.max(3, s.length - 3), P.cream);
      }
      for (const e of enemies)
        sprite(e.tough || e.fast ? STRIKER : DRONE, e.x - 7, e.y - 6, 3, {
          r: e.tough ? P.purple : e.fast ? "#e2ac64" : P.red,
          w: P.cream,
        });
      for (const r of threats) {
        rect(r.x - 2, r.y - 3, 4, 6, "#ed8b75");
        rect(r.x - 1, r.y - 2, 2, 3, "#ffe6ab");
      }
      for (const p of sparks) rect(p.x, p.y, p.life > 0.16 ? 2 : 1, 2, p.color);
      if (!invulnerability || reduced || Math.floor(invulnerability * 10) % 2) {
        for (const wing of WINGS) {
          const { x, y } = plane(wing);
          const palette = {
            a: tier.color,
            h: P.cream,
            b: "#455979",
            e: "#f1aa5d",
          };
          sprite(
            CRAFT[Math.min(cleared, TIERS.length - 1)],
            x - 7,
            y - 7,
            2,
            palette,
          );
          if (shield) {
            rect(x - 8, y - 3, 1, 6, "#72c5bd");
            rect(x + 7, y - 3, 1, 6, "#72c5bd");
          }
        }
      }
      rect(0, 0, W, FIELD_TOP, "#1d2d46");
      rect(0, FIELD_TOP - 1, W, 1, "#536b8b");
      text("WAVE " + a.stage + "   " + kills + "/" + TARGET, 6, 10, P.cream, 8);
      text(wide ? "WIDE" : "FOCUS", W - 6, 10, P.gold, 8, "right");
      text(tier.name + " / " + tier.gun, 6, 20, tier.color, 8);
      if (shield) text("SHIELD", W - 6, 20, "#8bdec2", 8, "right");
      if (banner > 0) {
        rect(45, 39, W - 90, 15, "#273952");
        text(
          cleared
            ? cleared < TIERS.length
              ? "UPGRADE ONLINE"
              : "SHIELDS RECHARGED"
            : "SQUADRON READY",
          W / 2,
          49,
          tier.color,
          8,
          "center",
        );
      }
    }
    return { step, draw };
  }

  A.registerCartridge({
    ...A.cartridgeById("thunder-squadron"),
    installed: true,
    create(ctx) {
      return A.makeGame((a) => create(a, ctx.reducedMotion), {
        ...ctx,
        controls: "flight",
        showNotices: false,
      });
    },
  });
})();
