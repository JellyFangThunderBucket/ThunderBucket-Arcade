import { drawSprite, spriteState } from "./sprites.mjs";
import { hitbox, hurtboxes, LEFT, RIGHT } from "./combat.mjs";

export const W = 640,
  H = 354;
const FLOOR = 278;
const images = new Map();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wave = (n) => Math.sin(n);
const between = (a, b, t) => a + (b - a) * t;
const hash = (a) => ((Math.imul(a + 19, 0x45d9f3b) >>> 5) % 997) / 997;
const len = 2 * Math.PI;
const media = (file) => new URL("./media/" + file, import.meta.url).href;
export const portrait = (id) => media("fighter-" + id + ".webp");
export const backdrop = (id) => media("stage-" + id + ".webp");
function stageImage(id) {
  if (!images.has(id)) {
    const img = new Image();
    img.src = backdrop(id);
    images.set(id, img);
  }
  return images.get(id);
}
function fill(g, c, x, y, w, h) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}
function line(g, c, w, pts) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  pts.forEach(([x, y], i) =>
    i
      ? g.lineTo(Math.round(x), Math.round(y))
      : g.moveTo(Math.round(x), Math.round(y)),
  );
  g.stroke();
}
function shape(g, c, pts) {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) =>
    i
      ? g.lineTo(Math.round(x), Math.round(y))
      : g.moveTo(Math.round(x), Math.round(y)),
  );
  g.closePath();
  g.fill();
}
function oval(g, c, x, y, rx, ry) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, len);
  g.fill();
}
function text(g, msg, x, y, size = 12, color = "#eee0c1", align = "left") {
  g.textAlign = align;
  g.font = "bold " + size + "px system-ui, sans-serif";
  g.fillStyle = color;
  g.fillText(msg, Math.round(x), Math.round(y));
}

function environment(g, stage, view, clock, motion, flash, W) {
  const time = motion ? 0 : clock;
  const cam = (view.x - 472) / 472;
  const source = stageImage(stage.id);
  fill(g, stage.shade, 0, 0, W, H);
  if (source.complete && source.naturalWidth) {
    const crop = Math.min(992, Math.round(W * 1.32));
    const x = clamp(
      Math.round((1152 - crop) * 0.5 + cam * 245),
      0,
      1152 - crop,
    );
    g.imageSmoothingEnabled = false;
    g.drawImage(source, x, 0, crop, 164, 0, -32, W, FLOOR + 38);
  }
  const shift = view.x * 0.29;
  fill(g, "#16151d", 0, FLOOR - 1, W, 3);
  fill(g, stage.floor, 0, FLOOR + 3, W, H - FLOOR);
  const floorLight =
    stage.id === "rain"
      ? "#7193a2"
      : stage.id === "foundry"
        ? "#99603f"
        : "#798078";
  for (let i = 0; i < 56; i++) {
    const x = (((i * 91 - shift) % W) + W) % W;
    const y = FLOOR + 5 + ((i * 17) % 48);
    g.globalAlpha = 0.15 + (i % 4) * 0.12;
    fill(g, floorLight, x, y, 10 + ((i * 7) % 53), (i % 3) + 1);
    fill(g, "#18171f", x + 9, y + 3, 18 + ((i * 11) % 48), 1);
  }
  g.globalAlpha = 1;
  for (let i = -2; i < 8; i++) {
    const x = ((((i * 101 - shift) % 830) + 830) % 830) - 90;
    line(g, "#24212a", 2, [
      [x, FLOOR + 2],
      [x - 33, H],
    ]);
    if (stage.id === "underground" || stage.id === "rooftop") {
      fill(g, "#af906b", x + 2, FLOOR + 41, 29, 2);
      fill(g, "#35313a", x + 2, FLOOR + 43, 27, 2);
    }
  }
  fill(g, "#39333b", 0, FLOOR + 34, W, 1);
  for (let i = 0; i < 12; i++) {
    const x = ((((i * 61 - view.x * 0.51) % 760) + 760) % 760) - 60;
    const y = FLOOR - 6;
    if (stage.weather === "crowd") {
      const lean = wave(i + time * 0.09) * 3;
      oval(g, "#191820", x + lean, y - 28, 4 + (i % 2), 5);
      shape(g, "#242129", [
        [x - 5, y - 26],
        [x + 6, y - 26],
        [x + 14, y],
        [x - 14, y],
      ]);
      fill(g, "#5f5054", x - 28, y - 3, 54, 2);
    } else if (stage.weather === "sparks" && i % 4 === 0) {
      const swing = motion ? 0 : wave(time * 0.025 + i) * 7;
      line(g, "#211b22", 3, [
        [x, -4],
        [x + swing, 78 + i * 4],
      ]);
      oval(g, "#2b2327", x + swing, 79 + i * 4, 5, 8);
      oval(g, "#725347", x + swing, 79 + i * 4, 2, 4);
    } else if (stage.weather === "dust" && i % 4 === 0) {
      shape(g, "#413344", [
        [x, 0],
        [x + 2, 0],
        [x + 85, FLOOR],
        [x + 56, FLOOR],
      ]);
      fill(g, "#756057", x - 35, y - 11, 2, 11);
      fill(
        g,
        i % 2 ? "#f4cf7e" : "#a77a62",
        x - 35,
        y - 14 - (motion ? 0 : Math.floor(time / 13) % 2),
        2,
        4,
      );
    }
  }
  if (stage.weather === "rain") {
    if (flash && !motion && time % 883 > 875) {
      g.globalAlpha = 0.14;
      fill(g, "#b2c6e2", 0, 0, W, H);
      g.globalAlpha = 1;
    }
    g.globalAlpha = 0.36;
    for (let i = 0; i < 51; i++) {
      const x = (i * 137 + time * 1.8) % W,
        y = (i * 67 + time * (4 + (i % 3))) % H;
      line(g, "#93aebf", 1, [
        [x, y],
        [x - 3, y + 8 + (i % 4)],
      ]);
    }
    g.globalAlpha = 1;
    const passer = ((time * 0.56 + 810) % 830) - 90;
    oval(g, "#1d2331", passer, 232, 4, 5);
    shape(g, "#1d2331", [
      [passer - 4, 237],
      [passer + 5, 237],
      [passer + 8, 255],
      [passer - 8, 255],
    ]);
    const step = wave(time * 0.14) * 3;
    line(g, "#1b2030", 2, [
      [passer - 3, 252],
      [passer - 4 + step, 260],
    ]);
    line(g, "#1b2030", 2, [
      [passer + 3, 252],
      [passer + 4 - step, 260],
    ]);
  } else if (stage.weather === "sparks") {
    const wheelX = 544 - view.x * 0.21,
      wheelY = 130;
    g.globalAlpha = 0.38;
    g.strokeStyle = "#5e483e";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(wheelX, wheelY, 37, 0, len);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = (i * len) / 6 + time * 0.012;
      line(g, "#7a5b48", 3, [
        [wheelX, wheelY],
        [wheelX + Math.cos(angle) * 35, wheelY + Math.sin(angle) * 35],
      ]);
    }
    oval(g, "#62534d", wheelX, wheelY, 6, 6);
    g.globalAlpha = 1;
    for (let i = 0; i < 27; i++) {
      const age = (time + i * 23) % 185;
      const x = (i * 153 + wave(age * 0.03 + i) * 18) % W,
        y = FLOOR - age * 0.92 - (i % 4) * 26;
      g.globalAlpha = 0.25 + (185 - age) / 310;
      fill(
        g,
        age % 3 ? "#e1884c" : "#f7c677",
        x,
        y,
        age < 100 ? 2 : 1,
        age < 100 ? 3 : 1,
      );
    }
    g.globalAlpha = 1;
  } else if (stage.weather === "wind") {
    const aircraft = ((time * 0.57 + 611) % 805) - 82;
    shape(g, "#413040", [
      [aircraft, 67],
      [aircraft + 9, 63],
      [aircraft + 25, 66],
      [aircraft + 44, 68],
      [aircraft + 31, 71],
      [aircraft + 11, 71],
    ]);
    fill(g, "#ac6b53", aircraft + 40, 68, 2, 1);
    for (let i = 0; i < 13; i++) {
      const x = (i * 143 + time * (0.53 + (i % 4) * 0.13)) % W,
        y = FLOOR - 17 + wave(time * 0.071 + i) * 25 + (i % 3) * 12;
      fill(g, i % 2 ? "#a77964" : "#66565e", x, y, 4 + (i % 3), 1 + (i % 2));
    }
  } else if (stage.weather === "fog") {
    g.globalAlpha = 0.13;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 147 + time * 0.18) % 850) - 115;
      oval(
        g,
        "#acaa8c",
        x,
        217 + (i % 4) * 12,
        67 + (i % 5) * 9,
        6 + (i % 3) * 4,
      );
    }
    g.globalAlpha = 1;
    const craneX = 434 - view.x * 0.28,
      travel = motion ? 30 : 49 + Math.sin(time * 0.01) * 28;
    fill(g, "#353828", craneX, 46, 164, 3);
    fill(g, "#676247", craneX + travel, 48, 2, 74);
    oval(g, "#9b7c4d", craneX + travel, 121, 5, 5);
  } else if (stage.weather === "crowd") {
    const x = 470 - view.x * 0.38;
    fill(g, "#14141b", x, 78, 113, 27);
    fill(g, "#494147", x + 3, 80, 107, 22);
    text(
      g,
      "PIT   " + String((Math.floor(time / 90) % 10) + 1).padStart(2, "0"),
      x + 57,
      96,
      11,
      "#c8794e",
      "center",
    );
  } else {
    for (let i = 0; i < 25; i++) {
      const x = (i * 197 + time * 0.11) % W,
        y = (i * 83 + time * 0.08) % (FLOOR - 20);
      g.globalAlpha = 0.15 + (i % 5) * 0.12;
      fill(g, "#dfc193", x, y, i % 5 === 0 ? 2 : 1, 1);
    }
    g.globalAlpha = 1;
  }
  const top = g.createLinearGradient(0, 0, 0, 154);
  top.addColorStop(0, "rgba(9,10,18,.66)");
  top.addColorStop(1, "rgba(9,10,18,0)");
  fill(g, top, 0, 0, W, 154);
}

export function renderer(canvas, stage, settings) {
  const g = canvas.getContext("2d", { alpha: false });
  let W = 640,
    w = 0,
    h = 0;
  canvas.width = W;
  canvas.height = H;
  g.imageSmoothingEnabled = false;
  const view = { x: 472, zoom: 1 };
  let time = 0,
    cinema = null,
    shake = 0,
    pulse = 0,
    label = null,
    notice = null,
    damageSigns = [],
    lastKO = null;
  const ring = [],
    pool = Array.from({ length: 230 }, () => ({ life: 0 }));
  const scenery = [
    { x: 226, broke: false },
    { x: 718, broke: false },
  ];
  let cursor = 0,
    random = 1419;
  const rng = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return random / 4294967296;
  };
  function particle(x, y, color, kind, power, face) {
    const p = pool[cursor++ % pool.length],
      a = rng() * len;
    const speed = (0.4 + rng() * power) * (kind === "smoke" ? 0.21 : 1);
    const life =
      kind === "smoke"
        ? 30 + Math.floor(rng() * 24)
        : 12 + Math.floor(rng() * 17);
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * speed + face * 0.46;
    p.vy = Math.sin(a) * speed - 0.65;
    p.color = color;
    p.kind = kind;
    p.life = p.max = life;
    p.size = (kind === "smoke" ? 5 : 1) + rng() * (kind === "smoke" ? 8 : 4);
  }
  function events(list) {
    const still = settings.motion;
    for (const ev of list) {
      if (ev.type === "text") {
        if (
          [
            "FIGHT",
            "ROUND ONE",
            "ROUND TWO",
            "FINAL ROUND",
            "KNOCKOUT",
            "PERFECT",
            "TIME UP",
            "YOU WIN",
            "YOU LOSE",
            "DRAW",
          ].includes(ev.name)
        ) {
          if (ev.name !== "PERFECT" || !label || label.name !== "KNOCKOUT")
            label = { ...ev, age: 0 };
          else notice = { ...ev, age: 0 };
          if (ev.name === "KNOCKOUT") {
            lastKO = { x: ev.x, age: 0 };
            if (settings.flashes && !still) pulse = 0.22;
          }
        } else notice = { ...ev, age: 0 };
      } else if (ev.type === "impact") {
        const kind = ev.effect,
          block = kind === "block";
        const big = kind === "heavy" || kind === "super" || kind === "counter";
        const color = settings.contrast
          ? block
            ? "#69deff"
            : "#ffe589"
          : block
            ? "#91dce9"
            : ev.color;
        ring.push({
          x: ev.x,
          y: ev.y,
          age: 0,
          kind,
          color,
          face: ev.face,
          style: ev.style,
        });
        if (ring.length > 16) ring.shift();
        if (!still && settings.shake)
          shake = Math.max(
            shake,
            kind === "super" ? 11 : big ? 5 : block ? 1.5 : 2.9,
          );
        if (!still && settings.flashes)
          pulse = Math.max(pulse, kind === "super" ? 0.31 : big ? 0.115 : 0);
        const count = Math.ceil((still ? 4 : big ? 30 : 13) * settings.effects);
        for (let i = 0; i < count; i++) {
          particle(
            ev.x,
            ev.y,
            [color, "#fff1d0", "#e6b87c", color][i % 4],
            big && i % 5 === 0 ? "debris" : "spark",
            big ? 8.5 : 4.5,
            ev.face,
          );
        }
        if (big && !still)
          for (let i = 0; i < Math.ceil(10 * settings.effects); i++)
            particle(ev.x + ev.face * 9, ev.y, "#73747c", "smoke", 8, ev.face);
        if (big && damageSigns.length < 6 && Math.abs(ev.x - view.x) < 242)
          damageSigns.push({ x: ev.x + ev.face * 22, age: 0, face: ev.face });
        if (big)
          for (const item of scenery) {
            if (item.broke || Math.abs(item.x - ev.x) > 60) continue;
            item.broke = true;
            for (let i = 0; i < Math.ceil(12 * settings.effects); i++)
              particle(
                item.x,
                -14,
                i % 2 ? stage.color : "#534137",
                "debris",
                6,
                ev.face,
              );
          }
      } else if (ev.type === "land" && !still) {
        const count = Math.ceil((ev.heavy ? 20 : 8) * settings.effects);
        for (let i = 0; i < count; i++)
          particle(
            ev.x,
            -2,
            stage.weather === "rain" ? "#acc5cb" : "#8f8176",
            i % 2 === 0 ? "smoke" : "debris",
            5,
            ev.face,
          );
      } else if (ev.type === "foot" && stage.weather === "rain" && !still) {
        for (let i = 0; i < Math.ceil(4 * settings.effects); i++)
          particle(ev.x, -1, "#98b5c0", "debris", 3, ev.face);
      } else if (ev.type === "super") {
        cinema = { ...ev, age: 0 };
        if (settings.flashes && !still) pulse = 0.19;
      }
    }
  }
  function advance() {
    time++;
    if (label && ++label.age > 90) label = null;
    if (notice && ++notice.age > 65) notice = null;
    if (cinema && ++cinema.age > 37) cinema = null;
    if (lastKO && ++lastKO.age > 100) lastKO = null;
    for (let i = ring.length - 1; i >= 0; i--)
      if (++ring[i].age > 27) ring.splice(i, 1);
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life--;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.kind === "smoke" ? -0.015 : p.kind === "debris" ? 0.37 : 0.073;
      if (p.y >= 0 && p.vy > 0) {
        p.vy *= -0.42;
        p.y = 0;
        p.vx *= 0.73;
      }
    }
    for (let i = damageSigns.length - 1; i >= 0; i--)
      if (++damageSigns[i].age > 64) damageSigns.splice(i, 1);
    shake *= 0.8;
    pulse *= 0.88;
  }
  function camera(s, alpha) {
    const [a, b] = s.fighters;
    const ax = between(a.px, a.x, alpha),
      bx = between(b.px, b.x, alpha);
    const separation = Math.abs(ax - bx);
    const mid = (ax + bx) * 0.5;
    const standard = settings.motion
      ? 1
      : clamp(1.43 - (separation - 90) / 700, 0.65, 1.43);
    const z = Math.min(standard, (W - 16) / (separation + 88));
    const half = W / (2 * z) - 24;
    const goal =
      2 * half > RIGHT - LEFT
        ? (LEFT + RIGHT) / 2
        : clamp(mid, LEFT + half, RIGHT - half);
    view.x = between(view.x, Number.isFinite(goal) ? goal : mid, 0.15);
    const superZoom =
      !settings.motion && cinema?.age < 17 && separation < 228 ? 0.09 : 0;
    const finishZoom =
      !settings.motion && lastKO?.age < 34 && separation < 225 ? 0.1 : 0;
    view.zoom = between(view.zoom, z + superZoom + finishZoom, 0.125);
    const bump = settings.motion ? 0 : Math.round(wave(time * 2.3) * shake);
    return {
      x: (v) => (v - view.x) * view.zoom + W / 2 + bump,
      y: (v) => FLOOR + v * view.zoom + Math.round(bump * 0.35),
    };
  }
  function burst(ev, project) {
    const x = project.x(ev.x),
      y = project.y(ev.y),
      u = ev.age,
      block = ev.kind === "block";
    const major = ev.kind === "super",
      big = major || ev.kind === "heavy" || ev.kind === "counter",
      radius = (big ? 29 : 15) + (big ? 3.6 : 2.1) * u;
    if (!settings.effects) return;
    g.globalAlpha = Math.max(0, 1 - u / 28) * (0.48 + 0.52 * settings.effects);
    for (let k = 0; k < (big ? 2 : 1); k++) {
      const par = radius * (k ? 0.72 : 1);
      g.strokeStyle = k ? "#fff1cf" : ev.color;
      g.lineWidth = k ? 1 : 2.6;
      g.beginPath();
      g.ellipse(
        x,
        y,
        par,
        par * (block ? 0.87 : 0.56),
        block ? 0.28 : -0.15,
        0,
        len,
      );
      g.stroke();
    }
    if (u < 11) {
      const star = [];
      const count = big ? 11 : 7;
      for (let i = 0; i < count * 2; i++) {
        const a = (i * Math.PI) / count + u * 0.045;
        const r = (i % 2 ? radius * 0.21 : radius * 0.89) * (1 - u * 0.053);
        star.push([
          x + Math.cos(a) * r,
          y + Math.sin(a) * r * (block ? 0.81 : 0.7),
        ]);
      }
      shape(g, ev.color, star);
      if (u < 6)
        shape(
          g,
          "#fff2cc",
          star.map(([a, b]) => [x + (a - x) * 0.55, y + (b - y) * 0.55]),
        );
    }
    if (major && !settings.motion) {
      for (let j = 0; j < 14; j++) {
        const a = (j * len) / 14 + u * 0.034,
          length = radius * (1 + (j % 3) * 0.22);
        const dx = Math.cos(a) * length,
          dy = Math.sin(a) * length * 0.73;
        if (ev.style === "glitch")
          fill(
            g,
            j % 2 ? ev.color : "#fff1ce",
            x + dx,
            y + dy,
            (j % 3) * 6 + 5,
            2 + (j % 3),
          );
        else
          line(g, j % 2 ? ev.color : "#fff1ce", (j % 3) + 1, [
            [x + dx * 0.6, y + dy * 0.6],
            [x + dx, y + dy],
          ]);
      }
    }
    g.globalAlpha = 1;
  }
  function marker(rect, p, color) {
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.strokeRect(
      p.x(rect.l),
      p.y(rect.t),
      (rect.r - rect.l) * view.zoom,
      (rect.b - rect.t) * view.zoom,
    );
  }
  function draw(s, alpha = 1, debug = false, ai = null) {
    const actualW = canvas.clientWidth,
      actualH = canvas.clientHeight;
    if (actualW > 0 && actualH > 0 && (w !== actualW || h !== actualH)) {
      w = actualW;
      h = actualH;
      W = Math.round(H * clamp(w / h, 0.72, 2.9));
      canvas.width = W;
      g.imageSmoothingEnabled = false;
      const [left, right] = s.fighters;
      view.x = (left.x + right.x) * 0.5;
      view.zoom = Math.min(1.2, (W - 16) / (Math.abs(left.x - right.x) + 88));
    }
    const p = camera(s, alpha);
    environment(g, stage, view, time, settings.motion, settings.flashes, W);
    for (const item of scenery) {
      const x = p.x(item.x);
      const y = p.y(-2);
      if (item.broke) {
        shape(g, "#352b2d", [
          [x - 15, y + 3],
          [x - 12, y - 3],
          [x - 5, y],
          [x + 3, y - 2],
          [x + 15, y + 2],
        ]);
        fill(g, stage.color, x - 3, y - 1, 6, 2);
      } else {
        fill(g, "#201c25", x - 14, y - 12, 28, 15);
        fill(g, "#604740", x - 12, y - 11, 24, 11);
        fill(g, stage.color, x - 12, y - 11, 24, 2);
        line(g, "#352d32", 2, [
          [x - 10, y],
          [x + 9, y - 10],
        ]);
        fill(g, "#ad9986", x - 10, y - 9, 2, 2);
      }
    }
    if (cinema) {
      g.globalAlpha = settings.motion ? 0.18 : 0.4 * (1 - cinema.age / 47);
      fill(g, "#100e16", 0, 0, W, H);
      g.globalAlpha = 1;
      if (!settings.motion) {
        for (let i = 0; i < 15; i++) {
          const x = ((i * 139 + cinema.age * 15) % 860) - 100,
            y = (i * 29) % H;
          line(g, cinema.color, i % 4 === 0 ? 3 : 1, [
            [x, y],
            [x + 52 + (i % 4) * 29, y - 10],
          ]);
        }
      }
    }
    if (s.fighters.every((f) => f.y >= 0))
      for (const f of s.fighters)
        oval(g, "#191722", p.x(f.x), p.y(0) + 2, 25 * view.zoom, 5 * view.zoom);
    for (const f of s.fighters) {
      if (s.fighters.some((v) => v.y < 0))
        oval(g, "#191722", p.x(f.x), p.y(0) + 3, 22 * view.zoom, 4 * view.zoom);
      const x = p.x(between(f.px, f.x, alpha)),
        y = p.y(between(f.py, f.y, alpha));
      if (f.inv && f.state === "wake") g.globalAlpha = 0.81;
      if (
        !settings.motion &&
        settings.effects > 0.18 &&
        (f.state === "dash" || f.attack?.move.cost) &&
        f.attack?.age !== 0
      ) {
        g.globalAlpha = 0.16;
        drawSprite(g, f, x - f.face * 12, y + 1, view.zoom);
        g.globalAlpha = 0.29;
        drawSprite(g, f, x - f.face * 6, y, view.zoom);
        g.globalAlpha = 1;
      }
      drawSprite(
        g,
        s.phase === "intro" ? { ...f, state: "entrance" } : f,
        x,
        y,
        view.zoom,
      );
      g.globalAlpha = 1;
    }
    for (const q of s.shots) {
      const x = p.x(q.x),
        y = p.y(q.y),
        color = q.owner.color ? q.owner.def.alt : q.owner.def.color;
      const sign = Math.sign(q.vx);
      shape(g, color, [
        [x - sign * 34, y - 4],
        [x - sign * 6, y - q.power],
        [x + sign * 17, y - 3],
        [x + sign * 12, y + 7],
        [x - sign * 6, y + q.power * 0.69],
        [x - sign * 26, y + 7],
      ]);
      oval(g, "#f3e7ce", x, y, q.power * 0.79, q.power * 0.46);
      for (let i = 0; i < 4; i++)
        fill(
          g,
          color,
          x - sign * (16 + i * 6),
          y + wave(time * 0.4 + i) * 9,
          5 - i,
          2,
        );
    }
    for (const d of damageSigns) {
      const x = p.x(d.x),
        y = p.y(0) + 4;
      g.globalAlpha = 0.35 * (1 - d.age / 65);
      line(g, "#10101a", 2, [
        [x - 15, y],
        [x - 7, y + 2],
        [x - 3, y - 1],
        [x + 4, y + 3],
        [x + 13, y + 2],
      ]);
    }
    g.globalAlpha = 1;
    for (const e of ring) burst(e, p);
    for (const q of pool) {
      if (q.life <= 0) continue;
      const x = p.x(q.x),
        y = p.y(q.y);
      g.globalAlpha = (q.life / q.max) * (q.kind === "smoke" ? 0.38 : 1);
      if (q.kind === "smoke")
        oval(g, q.color, x, y, q.size * (1.5 - q.life / q.max), q.size * 0.58);
      else if (q.kind === "spark")
        line(g, q.color, q.size > 3 ? 2 : 1, [
          [x - q.vx * 0.76, y - q.vy * 0.76],
          [x, y],
        ]);
      else fill(g, q.color, x, y, q.size, q.size * 0.61);
    }
    g.globalAlpha = 1;
    if (settings.flashes && !settings.motion && pulse > 0.028) {
      g.globalAlpha = pulse;
      fill(g, "#ffecd5", 0, 0, W, H);
      g.globalAlpha = 1;
    }
    if (cinema && !settings.motion) {
      fill(g, "#15131a", 0, 58, W, 18);
      fill(g, cinema.color, 0, 75, W, 1);
      text(g, cinema.name.toUpperCase(), 326, 71, 12, "#fff1d1", "center");
    }
    if (label) {
      const y = lastKO && label.name === "KNOCKOUT" ? 135 : 126;
      const size =
        label.name === "KNOCKOUT" ? 44 : label.name === "FIGHT" ? 40 : 30;
      const opacity = Math.min(1, (90 - label.age) / 16);
      g.globalAlpha = opacity;
      const width = g.measureText(label.name).width;
      g.font = "bold " + size + "px system-ui,sans-serif";
      const w = Math.max(width, g.measureText(label.name).width) + 80;
      shape(g, "#18151f", [
        [W / 2 - w / 2 + 21, y - 36],
        [W / 2 + w / 2, y - 36],
        [W / 2 + w / 2 - 21, y + 8],
        [W / 2 - w / 2, y + 8],
      ]);
      line(g, "#a14739", 2, [
        [W / 2 - w / 2 + 21, y - 35],
        [W / 2 + w / 2, y - 35],
      ]);
      text(g, label.name, W / 2, y, size, "#f7d6a6", "center");
      g.globalAlpha = 1;
    }
    if (notice) {
      const side = notice.x > view.x ? 1 : -1,
        x = side === 1 ? W - 105 : 105;
      fill(g, "#201822", x - 67, 101, 134, 24);
      fill(g, "#be503d", x - 67, 101, 4, 24);
      text(g, notice.name, x, 117, 12, "#f8c994", "center");
    }
    if (debug)
      for (const [i, f] of s.fighters.entries()) {
        for (const rect of hurtboxes(f)) marker(rect, p, "#73f5bc");
        const h = hitbox(f);
        if (h) marker(h, p, "#ff5553");
        const x = i ? W / 2 + 7 : 7,
          moved = f.attack;
        fill(g, "rgba(11,13,19,.86)", x, H - 70, W / 2 - 15, 67);
        const size = W < 420 ? 8 : 10;
        text(
          g,
          f.def.name +
            " | " +
            f.state +
            " " +
            f.stateTime +
            " | " +
            spriteState(f).join(" "),
          x + 4,
          H - 56,
          size,
        );
        text(
          g,
          moved
            ? moved.move.name +
                " " +
                moved.age +
                "  [" +
                [
                  moved.move.startup,
                  moved.move.active,
                  moved.move.recovery,
                ].join("/") +
                "]"
            : "Ready",
          x + 4,
          H - 43,
          size,
        );
        text(
          g,
          "v " +
            f.vx.toFixed(1) +
            "/" +
            f.vy.toFixed(1) +
            "  hits " +
            f.combo +
            "  scale " +
            f.scale.toFixed(2) +
            "  " +
            (i ? (ai?.label ?? "LOCAL") : "LOCAL"),
          x + 4,
          H - 29,
          size,
        );
        text(
          g,
          "Directions " +
            f.directions
              .slice(-11)
              .map((v) => v.dir)
              .join(" ") +
            "  Input " +
            f.input.toString(16),
          x + 4,
          H - 15,
          size,
        );
      }
  }
  return { draw, events, advance };
}
