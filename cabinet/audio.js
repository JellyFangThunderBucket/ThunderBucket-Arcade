(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const PRESETS = {
    pickup: {channel:"events", steps:[{f:720,d:.045,type:"square",g:.12,slide:1020}]},
    bonus: {channel:"events", steps:[{f:660,d:.055,type:"triangle",g:.18},{f:1100,d:.09,type:"square",g:.12}]},
    hurt: {channel:"events", steps:[{noise:true,d:.08,g:.13},{f:130,d:.13,type:"triangle",g:.2,slide:65}]},
    shot: {channel:"events", steps:[{f:380,d:.045,type:"square",g:.065,slide:740}]},
    bounce: {channel:"events", steps:[{f:260,d:.035,type:"triangle",g:.17,slide:480}]},
    jump: {channel:"events", steps:[{f:180,d:.1,type:"square",g:.1,slide:490}]},
    stage: {channel:"events", steps:[{f:520,d:.06,type:"square",g:.15},{f:760,d:.09,type:"triangle",g:.16}]},
    "f31-blast-light": {
      channel: "events",
      steps: [{ noise: true, d: .12, g: .27, wait: -.085 }, { f: 124, slide: 47, d: .21, type: "triangle", g: .26 }],
    },
    "f31-blast": {
      channel: "events",
      steps: [{ noise: true, d: .19, g: .42, wait: -.16 }, { f: 108, slide: 41, d: .34, type: "triangle", g: .40, wait: -.24 }, { noise: true, d: .22, g: .14 }],
    },
    "f31-blast-heavy": {
      channel: "events",
      steps: [{ noise: true, d: .23, g: .48, wait: -.206 }, { f: 94, slide: 40, d: .44, type: "triangle", g: .48, wait: -.33 }, { noise: true, d: .34, g: .21, wait: -.18 }, { f: 52, slide: 40, d: .22, type: "sine", g: .11 }],
    },
    startup: {
      channel: "events",
      steps: [
        { f: 220, d: 0.08, type: "square", g: 0.18 },
        { f: 330, d: 0.08, type: "square", g: 0.18 },
        { f: 440, d: 0.08, type: "square", g: 0.18 },
        { f: 660, d: 0.14, type: "square", g: 0.2, slide: 880 },
        { noise: true, d: 0.09, g: 0.12 },
      ],
    },
    zap: {
      channel: "events",
      steps: [
        { f: 880, d: 0.05, type: "square", g: 0.16, slide: 1400 },
        { noise: true, d: 0.06, g: 0.14 },
      ],
    },
    shutdown: {
      channel: "events",
      steps: [
        { f: 440, d: 0.08, type: "square", g: 0.16 },
        { f: 330, d: 0.09, type: "square", g: 0.15 },
        { f: 220, d: 0.12, type: "triangle", g: 0.16, slide: 90 },
      ],
    },
    nav: {
      channel: "ui",
      steps: [{ f: 520, d: 0.035, type: "square", g: 0.08 }],
    },
    press: {
      channel: "ui",
      steps: [
        { f: 180, d: 0.03, type: "square", g: 0.1 },
        { noise: true, d: 0.02, g: 0.05 },
      ],
    },
    coin: {
      channel: "coins",
      steps: [
        { noise: true, d: 0.03, g: 0.1 },
        { f: 988, d: 0.05, type: "square", g: 0.14 },
        { f: 1318, d: 0.1, type: "square", g: 0.12 },
      ],
    },
    cartridge: {
      channel: "ui",
      steps: [
        { f: 196, d: 0.05, type: "square", g: 0.12 },
        { f: 392, d: 0.08, type: "square", g: 0.12 },
      ],
    },
    loaded: {
      channel: "events",
      steps: [
        { f: 523, d: 0.07, type: "square", g: 0.14 },
        { f: 659, d: 0.07, type: "square", g: 0.14 },
        { f: 784, d: 0.12, type: "square", g: 0.14 },
      ],
    },
    countdown: {
      channel: "events",
      steps: [
        { f: 440, d: 0.08, type: "square", g: 0.14, wait: 0.12 },
        { f: 440, d: 0.08, type: "square", g: 0.14, wait: 0.12 },
        { f: 440, d: 0.08, type: "square", g: 0.14, wait: 0.12 },
        { f: 880, d: 0.16, type: "square", g: 0.16 },
      ],
    },
    achievement: {
      channel: "events",
      steps: [
        { f: 523, d: 0.07, type: "square", g: 0.15 },
        { f: 659, d: 0.07, type: "square", g: 0.15 },
        { f: 784, d: 0.07, type: "square", g: 0.15 },
        { f: 1046, d: 0.16, type: "square", g: 0.16 },
      ],
    },
    record: {
      channel: "events",
      steps: [
        { f: 659, d: 0.06, type: "square", g: 0.15 },
        { f: 880, d: 0.06, type: "square", g: 0.15 },
        { f: 1174, d: 0.08, type: "square", g: 0.14 },
        { f: 1568, d: 0.14, type: "triangle", g: 0.12 },
      ],
    },
    gameover: {
      channel: "events",
      steps: [
        { f: 392, d: 0.12, type: "triangle", g: 0.16 },
        { f: 349, d: 0.12, type: "triangle", g: 0.14 },
        { f: 262, d: 0.22, type: "triangle", g: 0.16, slide: 160 },
      ],
    },
    warn: {
      channel: "ui",
      steps: [
        { f: 196, d: 0.08, type: "square", g: 0.12 },
        { f: 164, d: 0.12, type: "square", g: 0.1 },
      ],
    },
  };
  class CabinetAudio {
    ctx = null;
    master = null;
    prefs = { master: 0.7, muted: false, ui: true, coins: true, events: true };
    nodes = new Set();
    setPrefs(prefs) {
      this.prefs = prefs;
      if (this.master)
        this.master.gain.value = prefs.muted ? 0 : prefs.master * 0.22;
    }
    unlock() {
      const ctx = this.ensure();
      if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
    }
    suspend() {
      this.stop();
      if (this.ctx && this.ctx.state === "running")
        void this.ctx.suspend().catch(() => {});
    }
    stop() {
      for (const node of this.nodes) {
        const stopper = node;
        try {
          stopper.stop?.();
        } catch {
          /* already stopped */
        }
        try {
          node.disconnect();
        } catch {
          /* already disconnected */
        }
      }
      this.nodes.clear();
    }
    play(name) {
      if (document.hidden || !Object.hasOwn(PRESETS, name)) return;
      const preset = PRESETS[name];
      if (!this.channelOn(preset.channel)) return;
      const ctx = this.ensure();
      if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
      if (!ctx) return;
      const dest = this.master ?? ctx.destination;
      let at = ctx.currentTime + 0.01;
      for (const step of preset.steps) {
        this.schedule(ctx, dest, step, at);
        at += step.d + (step.wait ?? 0);
      }
    }
    channelOn(channel) {
      if (this.prefs.muted || this.prefs.master <= 0.001) return false;
      if (channel === "ui") return this.prefs.ui;
      if (channel === "coins") return this.prefs.coins;
      return this.prefs.events;
    }
    ensure() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        try {
          this.ctx = new Ctx();
        } catch {
          return null;
        }
        this.master = this.ctx.createGain();
        this.master.gain.value = this.prefs.muted
          ? 0
          : this.prefs.master * 0.22;
        this.master.connect(this.ctx.destination);
      }
      return this.ctx;
    }
    schedule(ctx, dest, step, at) {
      if (step.noise) {
        const length = Math.max(1, Math.floor(ctx.sampleRate * step.d));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const gain = ctx.createGain();
        const amp = step.g ?? 0.1;
        gain.gain.setValueAtTime(amp, at);
        gain.gain.linearRampToValueAtTime(0.0001, at + step.d);
        src.connect(gain);
        gain.connect(dest);
        src.start(at);
        src.stop(at + step.d + 0.02);
        this.track(src, gain);
        return;
      }
      if (!step.f) return;
      const osc = ctx.createOscillator();
      osc.type = step.type ?? "square";
      osc.frequency.setValueAtTime(step.f, at);
      if (step.slide)
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, step.slide),
          at + step.d,
        );
      const gain = ctx.createGain();
      const amp = step.g ?? 0.12;
      gain.gain.setValueAtTime(amp, at);
      gain.gain.linearRampToValueAtTime(0.0001, at + step.d);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(at);
      osc.stop(at + step.d + 0.02);
      this.track(osc, gain);
    }
    track(...nodes) {
      for (const node of nodes) this.nodes.add(node);
      const last = nodes[0];
      last?.addEventListener?.("ended", () => {
        for (const node of nodes) {
          if (this.nodes.delete(node)) node.disconnect();
        }
      });
    }
  }
  const audio = new CabinetAudio();
  const SOUND_BENCH = [
    { id: "startup", label: "Startup" },
    { id: "shutdown", label: "Shutdown" },
    { id: "nav", label: "Navigate" },
    { id: "press", label: "Press" },
    { id: "coin", label: "Coin" },
    { id: "cartridge", label: "Cartridge" },
    { id: "loaded", label: "Loaded" },
    { id: "countdown", label: "Countdown" },
    { id: "achievement", label: "Fang stamp" },
    { id: "record", label: "Record" },
    { id: "gameover", label: "Game over" },
    { id: "warn", label: "Warning" },
    { id: "zap", label: "Zap" },
  ];

  Object.assign(Arcade, { audio, SOUND_BENCH });
})();
