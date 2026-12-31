(() => {
  "use strict";
  const A = globalThis.ThunderBucket;
  const SIZE = 14;
  const CELL = 14;
  const LEFT = 14;
  const TOP = 39;
  const PER_ROUND = 5;
  const DIRECTIONS = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  };

  function create(a) {
    const { W, H, P, rect, text } = a;
    const center = SIZE / 2;
    let body,
      direction,
      pending,
      food,
      timer,
      ready,
      crash,
      completed = 0;
    let roundFood = 0,
      longest = 3,
      cleared = false;
    let previous = new Set();

    function placeSpark() {
      const used = new Set(body.map(([x, y]) => y * SIZE + x));
      const empty = [];
      for (let i = 0; i < SIZE * SIZE; i++) if (!used.has(i)) empty.push(i);
      if (!empty.length) {
        cleared = true;
        a.award("fuse-trail-full");
        a.finish();
        return;
      }
      const cell = empty[Math.floor(a.random(0, empty.length))];
      food = [cell % SIZE, Math.floor(cell / SIZE)];
    }

    function reset() {
      body = [
        [center, center],
        [center - 1, center],
        [center - 2, center],
      ];
      direction = "right";
      pending = [];
      ready = false;
      crash = 0;
      timer = 0;
      placeSpark();
    }

    function turn(name) {
      if (!Object.hasOwn(DIRECTIONS, name) || pending.length >= 2) return;
      const [dx, dy] = DIRECTIONS[name];
      if (!ready) {
        ready = true;
        direction = name;
        body = [
          [center, center],
          [center - dx, center - dy],
          [center - dx * 2, center - dy * 2],
        ];
        if (body.some(([x, y]) => x === food[0] && y === food[1])) placeSpark();
        timer = Math.max(0.085, 0.184 - (a.stage - 1) * 0.011);
        return;
      }
      const [px, py] = DIRECTIONS[pending.at(-1) ?? direction];
      if (dx * px + dy * py !== 0) return;
      pending.push(name);
    }

    function step(dt) {
      const held = a.held;
      if (crash > 0) {
        crash -= dt;
        if (crash <= 0 && a.lives > 0) reset();
        previous = new Set(held);
        return;
      }
      for (const name of held) if (!previous.has(name)) turn(name);
      if (a.swipe) turn(a.swipe);
      previous = new Set(held);
      if (!ready || cleared || (timer -= dt) > 0) return;
      timer += Math.max(0.085, 0.184 - (a.stage - 1) * 0.011);
      direction = pending.shift() ?? direction;
      const [dx, dy] = DIRECTIONS[direction];
      const x = body[0][0] + dx,
        y = body[0][1] + dy;
      const grows = x === food[0] && y === food[1];
      // On a normal step the tail leaves its old square before the head arrives.
      if (
        x < 0 ||
        y < 0 ||
        x >= SIZE ||
        y >= SIZE ||
        body.some(
          ([bx, by], i) =>
            (grows || i < body.length - 1) && bx === x && by === y,
        )
      ) {
        crash = 0.52;
        a.damage();
        return;
      }
      body.unshift([x, y]);
      if (!grows) {
        body.pop();
        return;
      }
      longest = Math.max(longest, body.length);
      a.sound("pickup");
      a.add(10);
      if (longest >= 15) a.award("fuse-trail-coil");
      if (++roundFood === PER_ROUND) {
        roundFood = 0;
        a.add(25);
        if (++completed >= 3) a.award("fuse-trail-three");
        a.next();
      }
      placeSpark();
    }

    function draw() {
      a.bg("#172733");
      rect(LEFT - 3, TOP - 3, SIZE * CELL + 6, SIZE * CELL + 6, "#527c86");
      rect(LEFT - 1, TOP - 1, SIZE * CELL + 2, SIZE * CELL + 2, "#112631");
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++)
          rect(
            LEFT + x * CELL + 1,
            TOP + y * CELL + 1,
            CELL - 1,
            CELL - 1,
            (x + y) % 2 ? "#233847" : "#283e4b",
          );

      const fx = LEFT + food[0] * CELL,
        fy = TOP + food[1] * CELL;
      rect(fx + 5, fy + 2, 4, 10, "#efa551");
      rect(fx + 2, fy + 5, 10, 4, "#efa551");
      rect(fx + 5, fy + 5, 4, 4, "#fff2bb");
      for (let i = body.length - 1; i >= 0; i--) {
        const [x, y] = body[i];
        const px = LEFT + x * CELL,
          py = TOP + y * CELL;
        const part =
          i === 0
            ? crash
              ? "#ee9477"
              : "#b6f2ac"
            : i % 2
              ? "#6ccaa0"
              : "#8bddaa";
        const next = body[i + 1];
        if (next) {
          const dx = next[0] - x,
            dy = next[1] - y;
          if (dx) rect(px + (dx > 0 ? 7 : -1), py + 4, 8, 6, part);
          else rect(px + 4, py + (dy > 0 ? 7 : -1), 6, 8, part);
        }
        rect(px + 2, py + 2, 10, 11, "#133440");
        rect(px + 2, py + 2, 10, 10, part);
        rect(px + 3, py + 3, 8, 1, "#c8efbc");
        if (i === 0) {
          const [dx, dy] = DIRECTIONS[direction];
          rect(
            px + 5 + dx * 3 - dy * 2,
            py + 5 + dy * 3 - dx * 2,
            2,
            2,
            "#142633",
          );
          rect(
            px + 5 + dx * 3 + dy * 2,
            py + 5 + dy * 3 + dx * 2,
            2,
            2,
            "#142633",
          );
        }
      }
      text("SPARKS " + roundFood + "/" + PER_ROUND, LEFT, 13, P.gold);
      text("LONGEST " + longest, W - LEFT, 13, P.cream, 9, "right");
      text(
        crash > 0
          ? "SHORT CIRCUIT"
          : ready
            ? "COLLECT SPARKS"
            : "SWIPE OR PRESS AN ARROW",
        W / 2,
        H - 7,
        P.cream,
        8,
        "center",
      );
      for (let i = 0; i < PER_ROUND; i++)
        rect(LEFT + i * 40, 22, 36, 5, i < roundFood ? "#efbe64" : "#344e5c");
    }
    reset();
    return {
      step,
      draw,
      get cleared() {
        return cleared;
      },
    };
  }

  A.registerCartridge({
    ...A.cartridgeById("fuse-trail"),
    installed: true,
    create(ctx) {
      return A.makeGame(create, {
        ...ctx,
        controls: "maze",
        compactControls: true,
        showNotices: false,
      });
    },
  });
})();
