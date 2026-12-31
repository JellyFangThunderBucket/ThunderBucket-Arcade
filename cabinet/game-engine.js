(() => {
  "use strict";
  const A = globalThis.ThunderBucket;
  const W = 224,
    H = 256;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const random = (lo, hi) => lo + Math.random() * (hi - lo);
  const hit = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const P = {
    navy: "#293652",
    cream: "#f9f5e6",
    blue: "#a4bbdf",
    mint: "#a8d3b6",
    gold: "#edcc75",
    purple: "#cbb4e0",
    red: "#d77f70",
    dark: "#17243b",
    white: "#fff9e9",
  };
  function makeGame(factory, ctx) {
    let host,
      canvas,
      g,
      overlay,
      hud,
      raf = 0,
      last = 0,
      accumulator = 0,
      running = false,
      paused = false,
      stopped = false,
      finished = false,
      model;
    const fourWay = ctx.controls === "maze" || ctx.controls === "flight";
    const handheld = ctx.controls === "maze";
    let score = 0,
      lives = 3,
      stage = 1,
      message = "",
      messageTime = 0,
      action = false,
      swipe = null;
    const held = new Set(),
      pressedDirections = new Set(),
      ptr = { x: W / 2, y: H / 2, down: false, seen: false };
    const keySources = new Map();
    const pointerKeys = new Map();
    const buttons = new Map();
    let finger = null,
      tapX = 0,
      tapY = 0,
      dragged = false;
    const cleanup = [];
    const awards = new Set();
    const api = {
      W,
      H,
      P,
      clamp,
      random,
      hit,
      held,
      ptr,
      get action() {
        return action;
      },
      get swipe() {
        return swipe;
      },
      get score() {
        return score;
      },
      get lives() {
        return lives;
      },
      get stage() {
        return stage;
      },
      add(n) {
        if (finished || stopped) return;
        score = clamp(score + Math.round(n), 0, 99999999);
        ctx.scoring.checkpoint?.(score);
      },
      damage() {
        if (finished || stopped) return;
        lives--;
        api.sound("hurt");
        ctx.feedback?.("warning");
        if (lives <= 0) api.finish();
      },
      next() {
        stage++;
        api.sound("stage");
        api.notice("STAGE " + stage);
      },
      award(id) {
        if (!awards.has(id)) {
          awards.add(id);
          ctx.scoring.award?.(id);
        }
      },
      notice(text) {
        message = text;
        messageTime = 1.25;
      },
      feedback(kind) {
        ctx.feedback?.(kind);
      },
      sound(name) {
        ctx.audio.play(name);
      },
      finish() {
        if (finished || stopped) return;
        finished = true;
        running = false;
        cancelAnimationFrame(raf);
        ctx.finish?.(score);
      },
      rect(x, y, w, h, c) {
        g.fillStyle = c;
        g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
      },
      text(s, x, y, c = P.cream, size = 9, align = "left") {
        g.fillStyle = c;
        g.font = "bold " + size + "px monospace";
        g.textAlign = align;
        g.fillText(String(s), Math.round(x), Math.round(y));
      },
      sprite(rows, x, y, scale, palette) {
        for (let j = 0; j < rows.length; j++)
          for (let i = 0; i < rows[j].length; i++) {
            const c = palette[rows[j][i]];
            if (c) api.rect(x + i * scale, y + j * scale, scale, scale, c);
          }
      },
      bg(c = P.dark) {
        api.rect(0, 0, W, H, c);
      },
    };
    model = factory(api);
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    function listen(target, event, fn, opts) {
      target.addEventListener(event, fn, opts);
      cleanup.push(() => target.removeEventListener(event, fn, opts));
    }
    const keys = {
      ArrowLeft: "left",
      a: "left",
      ArrowRight: "right",
      d: "right",
      ArrowUp: "up",
      w: "up",
      ArrowDown: "down",
      s: "down",
      " ": "action",
      Enter: "action",
      p: "pause",
      Escape: "pause",
    };
    function drawKey(key, down) {
      for (const button of buttons.get(key) ?? [])
        button.setAttribute("data-pressed", String(down));
    }
    function input(key, down, source) {
      if (key === "pause") {
        if (down) paused ? resume() : pause();
        return;
      }
      const sources = keySources.get(key);
      if (!down) {
        if (!sources?.delete(source) || sources.size) return;
        keySources.delete(key);
        held.delete(key);
        drawKey(key, false);
      } else if (sources) sources.add(source);
      else {
        keySources.set(key, new Set([source]));
        held.add(key);
        drawKey(key, true);
        if (key === "action") action = true;
        else pressedDirections.add(key);
      }
    }
    function clearInput() {
      for (const key of held) drawKey(key, false);
      held.clear();
      keySources.clear();
      pointerKeys.clear();
      pressedDirections.clear();
      ptr.down = false;
      finger = null;
      action = false;
      swipe = null;
    }
    function steerContact(id, key) {
      const previous = pointerKeys.get(id);
      if (previous === key) return;
      if (previous) input(previous, false, id);
      if (key) input(key, true, id);
      pointerKeys.set(id, key);
    }
    function bindTouch(region, keyAt, slide = false) {
      listen(region, "pointerdown", (e) => {
        if (paused || finished || e.button > 0) return;
        e.preventDefault();
        region.setPointerCapture?.(e.pointerId);
        steerContact(e.pointerId, keyAt(e));
      });
      if (slide)
        listen(region, "pointermove", (e) => {
          if (pointerKeys.has(e.pointerId)) steerContact(e.pointerId, keyAt(e));
        });
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
        listen(region, event, (e) => {
          steerContact(e.pointerId, null);
          pointerKeys.delete(e.pointerId);
        });
    }
    function pointer(e) {
      const b = canvas.getBoundingClientRect(),
        scale = Math.min(b.width / W, b.height / H) || 1;
      ptr.x = clamp(
        (e.clientX - b.left - (b.width - W * scale) / 2) / scale,
        0,
        W,
      );
      ptr.y = clamp(
        (e.clientY - b.top - (b.height - H * scale) / 2) / scale,
        0,
        H,
      );
      ptr.seen = true;
    }
    function mount(node) {
      host = node;
      host.replaceChildren();
      const top = el("div", "tb-game-hud");
      hud = ["SCORE", "BEST", "LIVES", "STAGE"].map((label) => {
        const cell = el("div");
        cell.append(el("span", null, label), el("b", null, "0"));
        top.append(cell);
        return cell.lastChild;
      });
      const frame = el("div", "tb-playfield");
      canvas = el("canvas", "tb-game-canvas");
      canvas.width = W;
      canvas.height = H;
      canvas.tabIndex = 0;
      canvas.setAttribute("aria-label", ctx.title + " playfield");
      g = canvas.getContext("2d", { alpha: false });
      if (!g) throw new Error("Canvas is unavailable");
      g.imageSmoothingEnabled = false;
      overlay = el("div", "tb-game-overlay");
      overlay.hidden = true;
      frame.append(canvas, overlay);
      const controls = el(
        "div",
        "tb-controls" +
          (handheld
            ? ctx.compactControls
              ? " handheld compact"
              : " handheld"
            : ctx.controls === "flight"
              ? " directions"
              : ctx.controls === "action"
                ? " action-only"
                : ""),
      );
      const button = (
        key,
        glyph,
        parent = controls,
        pad = false,
        label = key,
      ) => {
        const b = el("button", "tb-game-key", glyph);
        b.type = "button";
        b.setAttribute("aria-label", label);
        b.setAttribute("data-control", key);
        parent.append(b);
        if (!buttons.has(key)) buttons.set(key, []);
        buttons.get(key).push(b);
        if (!pad) bindTouch(b, () => key);
        listen(b, "click", (e) => {
          if (e.detail === 0 && !paused && !finished) {
            input(key, true, b);
            input(key, false, b);
          }
        });
        return b;
      };
      if (handheld) {
        const pad = el("div", "tb-dpad");
        pad.setAttribute("role", "group");
        pad.setAttribute("aria-label", "Directional pad");
        button("up", "▲", pad, true);
        button("left", "◀", pad, true);
        const pivot = el("span", "tb-dpad-pivot");
        pivot.setAttribute("aria-hidden", "true");
        pad.append(pivot);
        button("right", "▶", pad, true);
        button("down", "▼", pad, true);
        const grid = [
          null,
          "up",
          null,
          "left",
          null,
          "right",
          null,
          "down",
          null,
        ];
        bindTouch(
          pad,
          (e) => {
            const r = pad.getBoundingClientRect();
            const x = Math.floor(((e.clientX - r.left) * 3) / r.width);
            const y = Math.floor(((e.clientY - r.top) * 3) / r.height);
            return x >= 0 && x < 3 && y >= 0 && y < 3 ? grid[y * 3 + x] : null;
          },
          true,
        );
        const thumb = el("div", "tb-thumb-buttons");
        thumb.setAttribute("role", "group");
        thumb.setAttribute("aria-label", "Right-hand controls");
        button("up", "▲", thumb, false, "Up (right thumb)");
        button("down", "▼", thumb, false, "Down (right thumb)");
        if (ctx.actionLabel)
          button("action", ctx.actionLabel, thumb, false, ctx.actionLabel);
        controls.append(pad, thumb);
      } else if (ctx.controls !== "action") {
        button("left", "◀");
        if (fourWay) {
          button("up", "▲");
          button("down", "▼");
        }
        button("right", "▶");
      }
      if (ctx.actionLabel && !handheld)
        button("action", ctx.actionLabel, controls, false, ctx.actionLabel);
      const row = el("div", "tb-game-actions"),
        pauseBtn = el("button", "", "Pause"),
        quitBtn = el("button", "ghost", "End run");
      pauseBtn.type = quitBtn.type = "button";
      row.append(pauseBtn, quitBtn);
      listen(pauseBtn, "click", () => (paused ? resume() : pause()));
      listen(quitBtn, "click", () => {
        if (!finished) api.finish();
      });
      const hint = el(
        "p",
        "tb-game-hint",
        ctx.hint || "Drag or use arrow keys.",
      );
      host.append(top, frame, controls, row, hint);
      listen(
        window,
        "keydown",
        (event) => {
          if (
            stopped ||
            finished ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.target?.matches?.(
              "input, select, textarea, [contenteditable]",
            )
          )
            return;
          const key = keys[event.key];
          if (
            !key ||
            (key === "action" && event.target?.matches?.("button, a"))
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          if (key === "pause" && event.repeat) return;
          if (!paused || key === "pause") input(key, true, event.key);
        },
        true,
      );
      listen(
        window,
        "keyup",
        (event) => {
          const key = keys[event.key];
          if (key) input(key, false, event.key);
        },
        true,
      );
      listen(canvas, "pointerdown", (e) => {
        if (paused || finished || finger !== null) return;
        e.preventDefault();
        finger = e.pointerId;
        canvas.setPointerCapture?.(finger);
        pointer(e);
        ptr.down = true;
        ptr.startX = tapX = ptr.x;
        ptr.startY = tapY = ptr.y;
        dragged = false;
        swipe = null;
      });
      listen(canvas, "pointermove", (e) => {
        if (finger !== e.pointerId) return;
        pointer(e);
        if (Math.hypot(ptr.x - tapX, ptr.y - tapY) > 7) dragged = true;
        const dx = ptr.x - ptr.startX,
          dy = ptr.y - ptr.startY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
          swipe =
            Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? "right"
                : "left"
              : dy > 0
                ? "down"
                : "up";
          ptr.startX = ptr.x;
          ptr.startY = ptr.y;
        }
      });
      listen(canvas, "pointerup", (e) => {
        if (finger !== e.pointerId) return;
        pointer(e);
        ptr.down = false;
        finger = null;
        if (!fourWay && !dragged && Math.hypot(ptr.x - tapX, ptr.y - tapY) < 10)
          action = true;
      });
      for (const event of ["pointercancel", "lostpointercapture"]) {
        listen(canvas, event, (e) => {
          if (finger === e.pointerId) {
            ptr.down = false;
            finger = null;
          }
        });
      }
      listen(window, "blur", clearInput);
      draw();
      canvas.focus({ preventScroll: true });
    }
    function draw() {
      if (!g) return;
      model.draw();
      if (ctx.showNotices !== false && messageTime > 0) {
        api.rect(26, 114, W - 52, 20, P.navy);
        api.text(message, W / 2, 127, P.gold, 9, "center");
      }
      const vals = [
        String(score).padStart(6, "0"),
        String(Math.max(score, ctx.best || 0)).padStart(6, "0"),
        String(Math.max(0, lives)),
        String(stage).padStart(2, "0"),
      ];
      hud?.forEach((n, i) => {
        if (n.textContent !== vals[i]) n.textContent = vals[i];
      });
    }
    function frame(t) {
      if (!running || paused || stopped || finished) return;
      accumulator += Math.min(0.08, Math.max(0, (t - (last || t)) / 1000));
      last = t;
      while (accumulator >= 1 / 60 && !finished) {
        // A tap between frames still gets one simulation step.
        const tapped = [...pressedDirections].filter((key) => !held.has(key));
        for (const key of tapped) held.add(key);
        model.step(1 / 60);
        for (const key of tapped) held.delete(key);
        pressedDirections.clear();
        messageTime = Math.max(0, messageTime - 1 / 60);
        action = false;
        swipe = null;
        accumulator -= 1 / 60;
      }
      draw();
      if (running && !finished) raf = requestAnimationFrame(frame);
    }
    function start() {
      if (stopped || finished || running) return;
      paused = false;
      running = true;
      last = 0;
      accumulator = 0;
      api.notice("GO!");
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      if (stopped || finished || paused) return;
      paused = true;
      running = false;
      cancelAnimationFrame(raf);
      clearInput();
      ctx.audio.stop?.();
      if (overlay) {
        overlay.hidden = false;
        overlay.replaceChildren(el("strong", null, "PAUSED"));
        const b = el("button", "primary", "Resume");
        b.type = "button";
        b.addEventListener("click", resume, { once: true });
        overlay.append(b);
        if (!document.hidden) b.focus({ preventScroll: true });
      }
    }
    function resume() {
      if (!paused || stopped || finished) return;
      paused = false;
      overlay.hidden = true;
      ctx.audio.unlock?.();
      canvas.focus({ preventScroll: true });
      start();
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      running = false;
      cancelAnimationFrame(raf);
      for (const off of cleanup) off();
      cleanup.length = 0;
      clearInput();
      if (host) host.replaceChildren();
      g = null;
      canvas = null;
      host = null;
    }
    return {
      mount,
      start,
      pause,
      resume,
      stop,
      get score() {
        return score;
      },
      get finished() {
        return finished;
      },
      get cleared() {
        return model.cleared === true;
      },
    };
  }
  Object.assign(A, { makeGame, gameMath: { W, H, P, clamp, random, hit } });
})();
