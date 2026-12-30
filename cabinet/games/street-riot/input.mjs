import { BUTTON as B, DIR } from "./fighters.mjs";
import { GAMEPAD } from "./progress.mjs";

const has = (pad, id) =>
  pad.buttons[id]?.pressed || pad.buttons[id]?.value > 0.55;
export function stick(x, y, threshold) {
  if (Math.hypot(x, y) < threshold) return 0;
  const ax = Math.abs(x),
    ay = Math.abs(y);
  return (
    (ax >= ay * 0.48 ? (x < 0 ? B.left : B.right) : 0) |
    (ay >= ax * 0.48 ? (y < 0 ? B.up : B.down) : 0)
  );
}

export class TouchInputs {
  pointers = new Map();
  pending = 0;
  last = 0;
  get held() {
    let mask = 0;
    for (const m of this.pointers.values()) mask |= m;
    return mask;
  }
  set(id, mask) {
    const prior = this.pointers.get(id) ?? 0;
    this.pointers.set(id, mask);
    this.pending |= mask & ~prior;
  }
  release(id) {
    this.pointers.delete(id);
  }
  read() {
    const value = this.held | this.pending;
    this.pending &= this.last & ~this.held;
    this.last = value;
    return value;
  }
  clear() {
    this.pointers.clear();
    this.pending = this.last = 0;
  }
}
function controlInput(callback, mask, pressed) {
  if (pressed) callback(mask);
}

export function attachInput(root, settings, callbacks) {
  const life = new AbortController();
  const touch = new TouchInputs(),
    held = new Set(),
    pending = [0, 0];
  const padConnections = [];
  let padSignature = "",
    lastPadAction = 0,
    lastPadPause = false;
  const listen = (el, event, fn, opts = {}) =>
    el.addEventListener(event, fn, { ...opts, signal: life.signal });
  function clear() {
    held.clear();
    pending.fill(0);
    lastPadAction = 0;
    touch.clear();
    visual();
  }
  function visual() {
    for (const el of root.querySelectorAll("[data-sr-button]"))
      el.classList.toggle(
        "sr-held",
        Boolean(touch.held & B[el.dataset.srButton]),
      );
    const dpad = root.querySelector(".sr-stick");
    if (dpad) dpad.dataset.dirs = String(touch.held & DIR);
  }
  function keyToPlayer(code, i) {
    let mask = 0;
    for (const [key, bound] of Object.entries(settings.bindings[i]))
      if (code === bound) mask |= B[key];
    return mask;
  }
  listen(
    window,
    "keydown",
    (e) => {
      if (!root.isConnected) return;
      if (callbacks.bind?.(e)) return;
      if (e.code === "F2" && !e.repeat) {
        e.preventDefault();
        callbacks.debug();
        return;
      }
      if (e.code === "Escape" && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        callbacks.pause();
        return;
      }
      if (
        !callbacks.active() ||
        e.target?.matches?.("select, textarea, input, [contenteditable]")
      )
        return;
      for (let i = 0; i < 2; i++) {
        const bit = keyToPlayer(e.code, i);
        if (!bit) continue;
        e.preventDefault();
        if (!held.has(e.code)) pending[i] |= bit;
        held.add(e.code);
      }
    },
    { capture: true },
  );
  listen(window, "keyup", (e) => held.delete(e.code));
  listen(window, "blur", clear);
  listen(root, "contextmenu", (e) => {
    if (e.target.closest(".sr-fight")) e.preventDefault();
  });
  listen(root, "dblclick", (e) => {
    if (e.target.closest(".sr-fight")) e.preventDefault();
  });
  for (const name of ["gesturestart", "gesturechange", "gestureend"]) {
    listen(
      root,
      name,
      (e) => {
        if (e.target.closest(".sr-fight")) e.preventDefault();
      },
      { passive: false },
    );
  }
  function onStick(event, el) {
    const r = el.getBoundingClientRect();
    return stick(
      (event.clientX - r.left - r.width * 0.5) / (r.width * 0.5),
      (event.clientY - r.top - r.height * 0.5) / (r.height * 0.5),
      settings.sensitivity,
    );
  }
  listen(root, "pointerdown", (e) => {
    const el = e.target.closest(".sr-stick,[data-sr-button]");
    if (!el || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    touch.set(
      e.pointerId,
      el.matches(".sr-stick") ? onStick(e, el) : B[el.dataset.srButton],
    );
    visual();
    controlInput(
      callbacks.touch ?? (() => {}),
      touch.held,
      !el.matches(".sr-stick"),
    );
  });
  listen(root, "pointermove", (e) => {
    const el = e.target.closest(".sr-stick");
    if (!el || !touch.pointers.has(e.pointerId)) return;
    touch.set(e.pointerId, onStick(e, el));
    visual();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    listen(root, event, (e) => {
      if (touch.pointers.has(e.pointerId)) {
        touch.release(e.pointerId);
        visual();
      }
    });
  }
  function samplePads() {
    const current = [];
    let collection;
    try {
      collection = navigator.getGamepads?.() ?? [];
    } catch {
      collection = [];
    }
    for (const p of collection) if (p?.connected) current.push(p);
    for (let i = padConnections.length - 1; i >= 0; i--)
      if (!current.some((p) => p.index === padConnections[i]))
        padConnections.splice(i, 1);
    for (const p of current)
      if (!padConnections.includes(p.index)) padConnections.push(p.index);
    const signature = padConnections.join(",");
    if (signature !== padSignature) {
      padSignature = signature;
      callbacks.controllers?.(padConnections.length);
    }
    return padConnections
      .slice(0, 2)
      .map((i) => current.find((p) => p.index === i));
  }
  function padMask(pad) {
    if (!pad) return 0;
    let value = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, settings.deadzone);
    if (has(pad, 12)) value |= B.up;
    if (has(pad, 13)) value |= B.down;
    if (has(pad, 14)) value |= B.left;
    if (has(pad, 15)) value |= B.right;
    for (const [key, defaultId] of Object.entries(GAMEPAD)) {
      if (has(pad, settings.pad[key] ?? defaultId)) value |= B[key];
    }
    return value;
  }
  function read() {
    const pads = samplePads(),
      first = padMask(pads[0]);
    const padPause = Boolean(pads[0] && has(pads[0], 9));
    if (padPause && !lastPadPause) callbacks.pause();
    lastPadPause = padPause;
    const moves = [first | touch.read(), padMask(pads[1])];
    for (let i = 0; i < 2; i++) {
      for (const code of held) moves[i] |= keyToPlayer(code, i);
      moves[i] |= pending[i];
      pending[i] = 0;
    }
    return moves;
  }
  function menuPad() {
    const pad = samplePads()[0],
      mask = padMask(pad),
      edges = mask & ~lastPadAction;
    lastPadAction = mask;
    if (edges) callbacks.navigate?.(edges);
  }
  return {
    read,
    menuPad,
    clear,
    stop() {
      life.abort();
      clear();
    },
  };
}
