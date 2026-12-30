(() => {
  "use strict";
  const A = globalThis.ThunderBucket;
  const FUSE = 3;
  const FLOOR = A.fighting31Floor;
  const DECKS = A.fighting31Decks;
  const ART = A.fighting31Art;
  if (!DECKS || !ART) return;

  function createPlatformer(a, reduced) {
    const { clamp, random } = a;
    const GRAVITY = 710;
    const RUN = 149;
    const JUMP = 294;
    const s = {
      fuse: FUSE,
      camera: { x: 0, y: 0 },
      time: 0,
      shake: 0,
      player: { x: 0, y: 0, face: 1 },
    };
    const p = s.player;
    let clock, checkpoint, freeze, jumpBuffer, wasJump, wasUp, wasDown, coyote;
    let animation, animationTime, bannerTime, climbing, ground, droppedSurface;
    let ending = 0,
      cleared = false,
      finishRequested = false,
      queuedAction = false;

    function enterDeck() {
      s.deck = DECKS[a.stage - 1];
      const deck = s.deck;
      s.platforms = [
        { x: 0, y: FLOOR, w: deck.width, depth: 180 },
        ...deck.ledges.map(([x, y, w]) => ({ x, y, w })),
        ...(deck.lifts ?? []).map(([x, top, bottom, w]) => ({
          x,
          y: bottom,
          top,
          bottom,
          w,
          moving: true,
          delta: 0,
        })),
      ];
      s.objects = deck.objects.map(
        ([x, y, hp, kind = "wreck", required = true]) => ({
          x,
          y,
          hp,
          full: hp,
          kind,
          required,
          flash: 0,
          w: kind === "relay" ? 31 : kind === "cache" ? 36 : 34,
          h: kind === "relay" ? 32 : 29,
        }),
      );
      s.vents = (deck.vents ?? []).map(([x, y, shift]) => ({
        x,
        y,
        shift,
        phase: 0,
      }));
      s.crates = [];
      s.pickups = [];
      s.secrets = [];
      s.blasts = [];
      s.particles = [];
      s.bomb = null;
      s.open = false;
      s.power = false;
      s.fuel = deck.time;
      s.intro = a.stage === 1 ? 3.3 : 2.3;
      s.banner = "";
      s.targets =
        s.objects.filter((o) => o.required).length + Number(Boolean(deck.boss));
      s.boss = deck.boss
        ? {
            kind: deck.boss,
            x: deck.arena[0] + 88,
            y: deck.boss === "gull" ? FLOOR - 157 : FLOOR,
            hp: deck.bossHP,
            maxHP: deck.bossHP,
            facing: -1,
            mode: "patrol",
            timer: 1.8,
          }
        : null;
      clock = freeze = jumpBuffer = coyote = bannerTime = 0;
      queuedAction = wasJump = wasUp = wasDown = false;
      checkpoint = 62;
      ground = s.platforms[0];
      climbing = droppedSurface = null;
      animation = "idle";
      animationTime = 0;
      Object.assign(p, {
        x: checkpoint,
        y: FLOOR,
        vx: 0,
        vy: 0,
        face: 1,
        inv: 0.7,
        pose: "idle",
        poseTime: 0,
      });
      followCamera(1);
    }

    function followCamera(blend) {
      const targetX = clamp(
        p.x - a.W * 0.48 + p.vx * 0.31,
        0,
        Math.max(0, s.deck.width - a.W),
      );
      const targetY = clamp(
        p.y - a.H * 0.68,
        Math.min(0, 436 - a.H),
        Math.max(0, 398 - a.H),
      );
      s.camera.x += (targetX - s.camera.x) * blend;
      s.camera.y += (targetY - s.camera.y) * blend;
    }

    function notice(text, duration = 1.65) {
      s.banner = text;
      bannerTime = duration;
    }

    function pose(name, duration) {
      animation = name;
      animationTime = duration;
      p.poseTime = 0;
    }

    function hurt(force = false) {
      if (p.inv > 0 && !force) return false;
      a.damage();
      p.inv = 1.35;
      p.vy = -152;
      p.vx = -p.face * 70;
      climbing = ground = null;
      pose("hurt", 0.39);
      if (!reduced) s.shake = Math.max(s.shake, 3.5);
      return true;
    }

    function respawn() {
      p.x = checkpoint;
      p.y = FLOOR;
      p.vx = p.vy = 0;
      p.inv = 1.8;
      climbing = droppedSurface = null;
      ground = s.platforms[0];
      s.bomb = null;
      s.fuel = s.deck.time;
      followCamera(reduced ? 1 : 0.65);
    }

    function spray(x, y, count, palette, force, smoke = false) {
      const room = 154 - s.particles.length;
      for (let i = 0; i < Math.min(count, room); i++) {
        const angle = smoke ? random(-2.5, -0.69) : random(-Math.PI, Math.PI);
        const speed = random(force * 0.28, force);
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: smoke ? random(0.32, 0.83) : random(0.24, 0.75),
          size: smoke ? random(2, 5) : random(1, 4),
          color: palette[i % palette.length],
          smoke,
        });
      }
    }

    function updateEffects(dt) {
      s.shake = Math.max(0, s.shake - 45 * dt);
      s.intro = Math.max(0, s.intro - dt);
      bannerTime -= dt;
      if (bannerTime <= 0) s.banner = "";
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const q = s.particles[i];
        q.life -= dt;
        if (q.life < 0) {
          s.particles.splice(i, 1);
          continue;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        if (q.smoke) {
          q.size += dt * 5;
          q.vy -= dt * 8;
        } else {
          q.vy += dt * 390;
          if (q.y > FLOOR - 2) {
            q.y = FLOOR - 2;
            q.vy = -Math.abs(q.vy) * 0.37;
            q.vx *= 0.72;
          }
        }
      }
      for (let i = s.blasts.length - 1; i >= 0; i--) {
        s.blasts[i].age += dt;
        if (s.blasts[i].age > 0.54) s.blasts.splice(i, 1);
      }
    }

    function interact() {
      const b = s.bomb;
      if (!b) {
        s.bomb = {
          held: true,
          x: p.x + p.face * 14,
          y: p.y - 26,
          age: 0,
          prep: 0,
          vx: 0,
          vy: 0,
          kicked: false,
        };
        a.sound("pickup");
      } else if (b.held) {
        b.held = false;
        b.prep = b.age / FUSE;
        b.vx = p.face * 168 + p.vx * 0.18;
        b.vy = -146;
        pose("throw", 0.26);
        a.sound("jump");
      } else if (Math.hypot(b.x - p.x, b.y - (p.y - 10)) < 35) {
        kick(b);
      }
    }

    function kick(b) {
      if (b.kicked) return;
      b.kicked = true;
      b.vx = p.face * 254;
      b.vy = -88;
      pose("kick", 0.26);
      a.sound("bounce");
    }

    function secretRoom(o) {
      const x = clamp(o.x - 21, 16, s.deck.width - 104),
        y = o.y - 49;
      s.secrets.push({ x, y });
      s.platforms.push({ x, y, w: 83, depth: 13, secret: true });
      s.pickups.push({ x: x + 44, y: y - 14, taken: false });
      notice("SECRET LOCKER OPEN");
    }

    function explode(b) {
      s.bomb = null;
      const power = b.held ? 1 : clamp(b.prep, 0, 1),
        radius = 35 + power * 56;
      const damage = power >= 0.8 ? 3 : power >= 0.45 ? 2 : 1;
      s.blasts.push({ x: b.x, y: b.y, r: radius, age: 0 });
      if (!reduced) {
        spray(
          b.x,
          b.y,
          Math.round(13 + power * 17),
          ["#fff1bd", "#ffc45e", "#ec773c", "#a74b43", "#343147"],
          136 + power * 113,
        );
        spray(
          b.x,
          b.y,
          8 + Math.round(power * 7),
          ["#626276", "#484658", "#817184"],
          47,
          true,
        );
        freeze = 0.031 + 0.052 * power;
        s.shake = Math.max(s.shake, 2 + power * 6);
      } else {
        spray(b.x, b.y, 5, ["#e4b972", "#ac7f66"], 54);
      }
      a.sound(
        damage === 3
          ? "f31-blast-heavy"
          : damage === 2
            ? "f31-blast"
            : "f31-blast-light",
      );
      a.feedback?.(
        damage === 3 ? "warning" : damage === 2 ? "confirm" : "selection",
      );

      if (b.held) {
        hurt();
        notice("TOO HOT!");
        return;
      }
      for (const o of s.objects) {
        if (
          o.hp <= 0 ||
          Math.hypot(o.x - b.x, o.y - o.h / 2 - b.y) > radius + 12
        )
          continue;
        o.hp -= damage;
        o.flash = 0.23;
        spray(
          o.x,
          o.y - 10,
          reduced ? 3 : 10,
          [s.deck.palette[3], s.deck.palette[4], "#4b3d48"],
          95,
        );
        if (o.hp > 0) {
          a.add(10);
          continue;
        }
        a.add(50 * o.full + Math.round(50 * power));
        if (o.required && power > 0.8) a.award("fighting-31-nerve");
        if (o.kind === "cache") secretRoom(o);
        if (o.kind === "relay") {
          s.power = true;
          notice(s.deck.dark ? "EMERGENCY LIGHTS ON" : "RELAY CLEARED");
        }
      }
      const enemy = s.boss;
      if (enemy && enemy.mode !== "stun") {
        const bodyY = enemy.y - (enemy.kind === "forklift" ? 21 : 0);
        if (Math.hypot(enemy.x - b.x, bodyY - b.y) < radius + 20) {
          if (
            enemy.kind === "forklift" &&
            enemy.mode === "charge" &&
            damage < 3
          )
            notice("FORKS SHIELDED");
          else {
            enemy.hp -= damage;
            enemy.mode = "stun";
            enemy.timer = 1.25;
            a.add(100 * damage);
            spray(
              enemy.x,
              bodyY,
              reduced ? 4 : 19,
              ["#cbc2a2", "#de894a", "#425360"],
              160,
            );
            if (enemy.hp <= 0) {
              a.add(500);
              s.boss = null;
              notice(
                enemy.kind === "gull" ? "THE GULL YIELDS" : "FORKLIFT PARKED",
              );
            }
          }
        }
      }
      if (Math.hypot(p.x - b.x, p.y - 20 - b.y) < radius * 0.9) {
        p.vy = -200 - power * 142;
        p.vx += (p.x < b.x ? -1 : 1) * (35 + power * 63);
        ground = climbing = null;
        pose("jump", 0.18);
      }
    }

    function stepBomb(dt) {
      const b = s.bomb;
      if (!b) return;
      b.age += dt;
      if (b.held) {
        b.x = p.x + p.face * 15;
        b.y = p.y - 26;
      } else {
        const oldY = b.y;
        const draft = s.deck.wind
          ? Math.sin(clock * 1.4) * 155
          : s.deck.roll
            ? Math.sin(clock * 2.2) * 118
            : 0;
        b.vx += draft * dt;
        b.vy += dt * 440;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < 7 || b.x > s.deck.width - 7) {
          b.x = clamp(b.x, 7, s.deck.width - 7);
          b.vx *= -0.65;
        }
        if (b.vy > 0)
          for (const platform of s.platforms) {
            if (
              b.x > platform.x &&
              b.x < platform.x + platform.w &&
              oldY + 6 <= platform.y + 2 &&
              b.y + 6 >= platform.y
            ) {
              b.y = platform.y - 6;
              b.vy = -Math.abs(b.vy) * 0.39;
              b.vx *= s.deck.style === "bilge" ? 0.55 : 0.78;
              if (Math.abs(b.vy) > 34) a.sound("bounce");
              break;
            }
          }
        for (const o of s.objects)
          if (
            o.hp > 0 &&
            Math.abs(b.x - o.x) < o.w / 2 + 6 &&
            b.y > o.y - o.h &&
            b.y < o.y + 4
          ) {
            b.x = o.x + Math.sign(-b.vx || -p.face) * (o.w / 2 + 6);
            b.vx *= -0.26;
            break;
          }
        if (
          Math.abs(p.vx) > 98 &&
          b.age / FUSE - b.prep > 0.12 &&
          Math.hypot(b.x - p.x, b.y - (p.y - 11)) < 20
        )
          kick(b);
      }
      if (b.age + 1e-7 >= FUSE) explode(b);
    }

    function movePlayer(dt) {
      const jumpHeld = a.held.has("jump"),
        up = a.held.has("up"),
        down = a.held.has("down");
      let move = +a.held.has("right") - +a.held.has("left");
      if (!move && a.ptr.down && !(up || down)) {
        const distance = a.ptr.x + s.camera.x - p.x;
        move = Math.abs(distance) > 5 ? clamp(distance / 26, -1, 1) : 0;
      }
      const ladder = s.deck.ladders.find(
        ([x, top, bottom]) =>
          Math.abs(p.x - x) < 13 && p.y >= top - 5 && p.y <= bottom + 4,
      );
      if (
        (jumpHeld && !wasJump) ||
        (up && !wasUp && !ladder) ||
        (a.swipe === "up" && !ladder)
      )
        jumpBuffer = 0.13;
      wasJump = jumpHeld;
      wasUp = up;
      wasDown = down;

      const climbUp = up || a.swipe === "up",
        climbDown = down || a.swipe === "down";
      if (down && jumpBuffer > 0 && ground && ground !== s.platforms[0]) {
        droppedSurface = ground;
        p.y += 4;
        p.vy = 96;
        climbing = ground = null;
        jumpBuffer = coyote = 0;
      }
      if (ladder && !droppedSurface && (climbDown || climbUp))
        climbing = ladder;
      if (
        climbing &&
        (jumpBuffer > 0 || (Math.abs(move) > 0.35 && !climbUp && !climbDown))
      ) {
        if (jumpBuffer > 0) {
          p.vy = -JUMP * 0.78;
          jumpBuffer = 0;
        }
        climbing = null;
      }
      if (climbing) {
        const [x, top, bottom] = climbing;
        p.x += (x - p.x) * Math.min(1, dt * 24);
        p.y += ((climbDown ? 1 : 0) - (climbUp ? 1 : 0)) * 108 * dt;
        p.vx = p.vy = 0;
        if (p.y <= top || p.y >= bottom) {
          p.y = clamp(p.y, top, bottom);
          climbing = null;
          ground = s.platforms.find(
            (q) => p.x >= q.x && p.x <= q.x + q.w && Math.abs(q.y - p.y) < 2,
          );
        } else ground = null;
        return;
      }

      const yBefore = p.y;
      const priorGround = ground;
      if (priorGround?.moving) p.y += priorGround.delta;
      const wet = (s.deck.fluids ?? []).some(
        ([x1, x2, y]) => p.x > x1 && p.x < x2 && p.y > y + 7,
      );
      const slick = (s.deck.slick ?? []).some(
        ([x1, x2]) => p.x > x1 && p.x < x2 && p.y > FLOOR - 15,
      );
      if (Math.abs(move) > 0.15) p.face = Math.sign(move);
      p.vx +=
        (move * RUN * (wet ? 0.7 : 1) - p.vx) *
        Math.min(1, dt * (slick ? 4 : ground ? 27 : 15));
      coyote = ground?.w > 0 ? 0.11 : Math.max(0, coyote - dt);
      if (jumpBuffer > 0 && coyote > 0) {
        p.vy = -JUMP * (wet ? 0.86 : 1);
        ground = null;
        coyote = 0;
        jumpBuffer = 0;
        a.sound("jump");
        spray(
          p.x,
          p.y + 1,
          reduced ? 2 : 5,
          [s.deck.palette[3], s.deck.palette[4]],
          61,
        );
        pose("jump", 0.15);
      }
      jumpBuffer = Math.max(0, jumpBuffer - dt);
      if (
        !jumpHeld &&
        !up &&
        p.vy < -132 &&
        coyote === 0 &&
        animationTime < 0.095 &&
        animation === "jump"
      ) {
        p.vy = Math.max(p.vy, -174);
      }
      const oldX = p.x;
      p.x = clamp(
        p.x + (p.vx + (s.deck.roll ? Math.sin(clock * 2.3) * 22 : 0)) * dt,
        13,
        s.deck.width - 13,
      );
      for (const o of s.objects)
        if (
          o.hp > 0 &&
          Math.abs(p.x - o.x) < o.w / 2 + 9 &&
          p.y > o.y - o.h + 4 &&
          p.y - 24 < o.y - 2
        ) {
          const side = oldX === o.x ? -p.face : Math.sign(oldX - o.x);
          p.x = o.x + side * (o.w / 2 + 9);
          p.vx = 0;
        }

      p.vy = Math.min(510, p.vy + GRAVITY * dt);
      p.y += p.vy * dt;
      ground = null;
      if (droppedSurface && p.y > droppedSurface.y + 10) droppedSurface = null;
      if (p.vy >= 0) {
        for (const surface of s.platforms) {
          if (surface === droppedSurface) continue;
          const previousY = surface.y - (surface.delta ?? 0);
          if (
            p.x + 6 > surface.x &&
            p.x - 6 < surface.x + surface.w &&
            yBefore <= previousY + 3 &&
            p.y >= surface.y
          ) {
            if (!ground || surface.y < ground.y) ground = surface;
          }
        }
        if (ground) {
          if (!priorGround && p.vy > 230)
            spray(
              p.x,
              ground.y,
              reduced ? 2 : 5,
              [s.deck.palette[3], s.deck.palette[4]],
              64,
            );
          p.y = ground.y;
          p.vy = 0;
        }
      }
      if (p.y > FLOOR + 55) {
        hurt(true);
        respawn();
      }
      if (
        ground === s.platforms[0] &&
        p.x > checkpoint + 210 &&
        !s.boss &&
        !s.vents.some((v) => Math.abs(v.x - p.x) < 47)
      )
        checkpoint = p.x;
    }

    function updateBoss(dt) {
      const b = s.boss;
      if (!b) return;
      const [left, right] = s.deck.arena;
      if (b.mode === "stun") {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.mode = "recover";
          b.timer = 0.65;
        }
        return;
      }
      if (p.x < left - 108) return;
      b.timer -= dt;
      if (b.kind === "forklift") {
        if (b.mode === "patrol") {
          b.x += b.facing * 57 * dt;
          if (b.timer < 0) {
            b.mode = "windup";
            b.timer = 0.69;
            b.facing = p.x < b.x ? -1 : 1;
          }
        } else if (b.mode === "windup") {
          if (b.timer < 0) {
            b.mode = "charge";
            b.timer = 0.89;
            a.sound("warn");
          }
        } else if (b.mode === "charge") {
          b.x += b.facing * (b.hp <= 2 ? 258 : 215) * dt;
          if (b.timer < 0 || b.x < left || b.x > right) {
            b.mode = "recover";
            b.timer = 1.12;
          }
        } else if (b.timer < 0) {
          b.mode = "patrol";
          b.timer = 0.9;
          b.facing = p.x < b.x ? -1 : 1;
        }
        if (b.x < left || b.x > right) {
          b.x = clamp(b.x, left, right);
          b.facing *= -1;
        }
        if (
          Math.abs(b.x - p.x) < 35 &&
          p.y > FLOOR - 32 &&
          p.y - 24 < FLOOR - 6
        )
          hurt();
      } else {
        if (b.mode === "patrol") {
          b.x += b.facing * (b.hp <= 2 ? 111 : 87) * dt;
          b.y = FLOOR - 168 + Math.sin(clock * 3) * 7;
          if (b.x < left || b.x > right) {
            b.x = clamp(b.x, left, right);
            b.facing *= -1;
          }
          if (b.timer < 0) {
            b.mode = "windup";
            b.timer = 0.7;
            b.target = clamp(p.x + 88 * p.face, left + 22, right - 22);
            b.from = b.x;
            notice("GULL DIVING", 1.0);
          }
        } else if (b.mode === "windup") {
          b.x += (b.target - b.x) * dt * 0.64;
          if (b.timer < 0) {
            b.mode = "dive";
            b.timer = 0.84;
            b.from = b.x;
          }
        } else if (b.mode === "dive") {
          const t = clamp(1 - b.timer / 0.84, 0, 1);
          const ease = t * t * (3 - 2 * t);
          b.x = b.from + (b.target - b.from) * ease;
          b.y = FLOOR - 168 + 134 * t * t;
          if (b.timer < 0) {
            b.mode = "land";
            b.timer = 2.2;
            b.y = FLOOR - 34;
          }
        } else if (b.mode === "land") {
          if (b.timer < 0) {
            b.mode = "rise";
            b.timer = 0.92;
          }
        } else if (b.mode === "rise") {
          b.y = FLOOR - 168 + 134 * Math.max(0, b.timer / 0.92);
          if (b.timer < 0) {
            b.mode = "patrol";
            b.timer = b.hp <= 2 ? 1.5 : 2.1;
          }
        } else if (b.timer < 0) {
          b.mode = "rise";
          b.timer = clamp((b.y - (FLOOR - 168)) / 134, 0, 1) * 0.92;
        }
        if (
          b.mode === "dive" &&
          Math.abs(b.x - p.x) < 32 &&
          Math.abs(b.y - (p.y - 15)) < 25
        )
          hurt();
      }
    }

    function hazards(dt) {
      for (const v of s.vents) {
        v.phase = ((clock + v.shift) % 3.3) / 3.3;
        if (
          !s.power &&
          v.phase > 0.7 &&
          Math.abs(p.x - v.x) < 18 &&
          p.y > v.y - 56 &&
          p.y - 26 < v.y
        )
          hurt();
      }
      for (const [x, shift] of s.deck.crates ?? []) {
        if (
          Math.floor((clock + shift - dt) / 3.7) !==
          Math.floor((clock + shift) / 3.7)
        )
          s.crates.push({ x, y: 86, warn: 0.8 });
      }
      for (let i = s.crates.length - 1; i >= 0; i--) {
        const crate = s.crates[i];
        if (crate.warn > 0) {
          crate.warn -= dt;
          continue;
        }
        crate.y += dt * 233;
        if (Math.abs(crate.x - p.x) < 22 && Math.abs(crate.y - (p.y - 16)) < 25)
          hurt();
        if (crate.y > FLOOR - 2) {
          spray(
            crate.x,
            FLOOR - 6,
            reduced ? 3 : 12,
            [s.deck.palette[4], "#a47561"],
            124,
          );
          s.crates.splice(i, 1);
        }
      }
    }

    function progress() {
      for (const item of s.pickups)
        if (!item.taken && Math.hypot(item.x - p.x, item.y - (p.y - 15)) < 24) {
          item.taken = true;
          a.add(180);
          s.fuel = Math.min(s.deck.time, s.fuel + 20);
          a.sound("bonus");
          notice("STOWAWAY CACHE  +180");
        }
      s.targets =
        s.objects.filter((o) => o.required && o.hp > 0).length +
        Number(Boolean(s.boss));
      if (!s.open && s.targets === 0) {
        s.open = true;
        a.sound("bonus");
        notice("HATCH UNLOCKED");
      }
      if (
        !s.open ||
        Math.abs(p.x - s.deck.exit[0]) > 20 ||
        Math.abs(p.y - s.deck.exit[1]) > 12
      )
        return;
      a.add(200 + Math.floor(s.fuel) * 5);
      if (s.fuel >= s.deck.time / 2) a.award("fighting-31-fuel");
      a.sound("bonus");
      if (a.stage === DECKS.length) {
        cleared = true;
        ending = 0.01;
        a.award("fighting-31-home");
        a.feedback?.("achievement");
      } else {
        a.next();
        enterDeck();
      }
    }

    function step(dt) {
      if (finishRequested) return;
      if (ending) {
        ending += dt;
        if (
          ending > 12.6 ||
          (ending > 9.9 && (a.action || a.held.has("jump")))
        ) {
          finishRequested = true;
          a.finish();
        }
        return;
      }
      s.time += dt;
      updateEffects(dt);
      if (freeze > 0) {
        freeze -= dt;
        queuedAction ||= a.action;
        if (a.held.has("jump")) jumpBuffer = 0.13;
        return;
      }
      clock += dt;
      p.inv = Math.max(0, p.inv - dt);
      for (const lift of s.platforms)
        if (lift.moving) {
          const next =
            lift.top +
            (lift.bottom - lift.top) * (0.5 + 0.5 * Math.cos(clock * 1.15));
          lift.delta = next - lift.y;
          lift.y = next;
        }
      for (const o of s.objects) o.flash = Math.max(0, o.flash - dt);
      animationTime = Math.max(0, animationTime - dt);
      movePlayer(dt);
      if (a.action || queuedAction) {
        interact();
        queuedAction = false;
      }
      stepBomb(dt);
      hazards(dt);
      updateBoss(dt);
      s.fuel = Math.max(0, s.fuel - dt);
      if (s.fuel <= 0) {
        hurt(true);
        respawn();
        notice("FUEL OUT • NEXT LIFE");
      }
      progress();
      const nextPose =
        animationTime > 0
          ? animation
          : climbing
            ? "climb"
            : !ground
              ? p.vy < 0
                ? "jump"
                : "fall"
              : s.bomb?.held
                ? "carry"
                : Math.abs(p.vx) > 19
                  ? "run"
                  : "idle";
      if (nextPose !== p.pose) {
        p.pose = nextPose;
        p.poseTime = 0;
      } else if (!climbing || wasUp || wasDown) p.poseTime += dt;
      followCamera(reduced ? 0.28 : Math.min(1, dt * 8));
    }

    enterDeck();
    return {
      step,
      draw() {
        if (ending) ART.ending(a, ending, reduced);
        else ART.scene(a, s, reduced);
      },
      get cleared() {
        return cleared;
      },
      inspect() {
        return {
          deck: s.deck,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          pose: p.pose,
          grounded: Boolean(ground),
          bomb: s.bomb && { ...s.bomb },
          fuel: s.fuel,
          open: s.open,
          objects: s.objects.map((o) => ({ ...o })),
          platforms: s.platforms.map((o) => ({ ...o })),
          boss: s.boss && { ...s.boss },
          ending,
          shock: s.blasts.at(-1)?.r ?? 0,
          particles: s.particles.length,
          secrets: s.secrets.length,
          pickups: s.pickups.filter((i) => !i.taken).map((i) => ({ ...i })),
        };
      },
    };
  }

  A.registerCartridge({
    ...A.cartridgeById("fighting-31"),
    installed: true,
    create(ctx) {
      return A.makeGame((a) => createPlatformer(a, ctx.reducedMotion), {
        ...ctx,
        controls: "platformer",
        startingLives: 9,
      });
    },
  });
})();
