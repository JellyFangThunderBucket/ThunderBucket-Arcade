const media = (file) => new URL("./media/" + file, import.meta.url).href;

const CUES = {
  choose: [0.25, 1.78],
  "ROUND ONE": [3.03, 1.71],
  "ROUND TWO": [5.83, 1.65],
  "FINAL ROUND": [8.58, 1.51],
  FIGHT: [11.38, 1.68],
  COUNTER: [14.08, 1.72],
  PERFECT: [16.84, 1.77],
  KNOCKOUT: [19.59, 1.5],
  "YOU WIN": [22.33, 1.71],
  continue: [25.07, 1.71],
};

const SFX = {
  menu: [[505, 730, 0.075, 0.18, "triangle"]],
  select: [
    [355, 666, 0.09, 0.21, "square"],
    [666, 830, 0.13, 0.15, "triangle", 0.045],
  ],
  entrance: [
    [65, 82, 0.21, 0.29, "triangle"],
    [0, 190, 0.28, 0.19, "noise"],
  ],
  swish: [[0, 1900, 0.09, 0.18, "noise"]],
  tap: [
    [0, 1700, 0.058, 0.32, "noise"],
    [128, 56, 0.094, 0.19, "triangle"],
  ],
  strike: [
    [0, 1000, 0.09, 0.45, "noise"],
    [132, 50, 0.165, 0.35, "triangle"],
  ],
  crush: [
    [0, 920, 0.15, 0.46, "noise"],
    [104, 36, 0.26, 0.54, "sine"],
    [212, 74, 0.17, 0.22, "triangle", 0.024],
  ],
  block: [
    [0, 3200, 0.055, 0.26, "noise"],
    [394, 225, 0.14, 0.22, "square"],
  ],
  throw: [
    [0, 720, 0.17, 0.39, "noise"],
    [99, 40, 0.24, 0.47, "triangle", 0.07],
  ],
  jump: [[174, 262, 0.082, 0.15, "triangle"]],
  land: [
    [0, 310, 0.092, 0.24, "noise"],
    [77, 47, 0.095, 0.19, "sine"],
  ],
  foot: [
    [0, 580, 0.049, 0.16, "noise"],
    [91, 62, 0.062, 0.1, "triangle"],
  ],
  splash: [
    [0, 2080, 0.062, 0.17, "noise"],
    [0, 500, 0.043, 0.09, "noise"],
  ],
  down: [
    [0, 550, 0.162, 0.34, "noise"],
    [82, 36, 0.205, 0.34, "sine"],
  ],
  projectile: [
    [257, 521, 0.16, 0.2, "triangle"],
    [0, 1800, 0.122, 0.17, "noise"],
  ],
  super: [
    [98, 226, 0.45, 0.32, "triangle"],
    [436, 966, 0.4, 0.095, "square", 0.035],
    [0, 2300, 0.4, 0.23, "noise"],
  ],
  superHit: [
    [0, 1850, 0.18, 0.52, "noise"],
    [108, 36, 0.43, 0.57, "sine"],
    [180, 62, 0.35, 0.2, "triangle", 0.05],
    [0, 390, 0.35, 0.2, "noise", 0.19],
  ],
  win: [
    [392, 432, 0.17, 0.21, "triangle"],
    [523, 610, 0.18, 0.24, "triangle", 0.115],
    [622, 785, 0.27, 0.22, "triangle", 0.25],
  ],
  loss: [
    [128, 78, 0.28, 0.19, "triangle"],
    [97, 54, 0.28, 0.19, "triangle", 0.19],
  ],
};

export function sound(settings) {
  let ctx,
    noise,
    musicNode,
    voiceNode,
    ambience,
    track = "";
  let active = false,
    unlocked = false,
    disposed = false;
  let voiceLoading, voiceBuffer;
  const levels = {};
  let songToken = 0;
  const cache = new Map();
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const fileBacked = location.protocol === "file:";
  let musicElement,
    voiceElement,
    voiceEnd = 0,
    queuedVoice = null;
  function init() {
    if (ctx || !Ctx || disposed) return;
    ctx = new Ctx();
    for (const channel of ["music", "effects", "voice"]) {
      levels[channel] = ctx.createGain();
      levels[channel].connect(ctx.destination);
    }
    noise = ctx.createBuffer(
      1,
      Math.round(ctx.sampleRate * 0.6),
      ctx.sampleRate,
    );
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    update();
  }
  function update() {
    if (musicElement) musicElement.volume = settings.music * 0.65;
    if (voiceElement) voiceElement.volume = settings.announcer * 0.75;
    if (!ctx) return;
    levels.music.gain.setTargetAtTime(
      settings.music * 0.65,
      ctx.currentTime,
      0.025,
    );
    levels.effects.gain.setTargetAtTime(
      settings.effectsVolume * 0.66,
      ctx.currentTime,
      0.025,
    );
    levels.voice.gain.setTargetAtTime(
      settings.announcer * 0.75,
      ctx.currentTime,
      0.025,
    );
  }
  function decode(url) {
    return fetch(url)
      .then((r) => {
        if (!r.ok) throw Error("Audio file unavailable");
        return r.arrayBuffer();
      })
      .then((b) => ctx.decodeAudioData(b));
  }
  function stopNode(node) {
    try {
      node?.stop();
    } catch {}
  }
  function unlock() {
    if (disposed) return;
    try {
      init();
    } catch {
      return;
    }
    if (!ctx) return;
    unlocked = true;
    active = true;
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    if (track && !musicNode) song(track);
    if (!voiceLoading && !fileBacked)
      voiceLoading = decode(media("announcer.mp3"))
        .then((b) => (voiceBuffer = b))
        .catch(() => null);
    if (fileBacked && !voiceElement) {
      voiceElement = new Audio(media("announcer.mp3"));
      voiceElement.preload = "auto";
      voiceElement.addEventListener("timeupdate", () => {
        if (voiceElement.currentTime >= voiceEnd) {
          voiceElement.pause();
          if (queuedVoice) {
            const next = queuedVoice;
            queuedVoice = null;
            void say(next);
          }
        }
      });
      update();
    }
  }
  async function song(id) {
    const prior = track;
    track = id;
    if (!ctx || !unlocked || !active || !id || (id === prior && musicNode))
      return;
    if (fileBacked) {
      if (!musicElement) {
        musicElement = new Audio();
        musicElement.loop = true;
      }
      if (musicElement.src !== media("music-" + id + ".mp3"))
        musicElement.src = media("music-" + id + ".mp3");
      update();
      void musicElement.play().catch(() => {});
      return;
    }
    const token = ++songToken;
    stopNode(musicNode);
    musicNode = null;
    stopNode(ambience);
    ambience = null;
    if (!cache.has(id)) {
      cache.set(
        id,
        decode(media("music-" + id + ".mp3")).catch(() => {
          cache.delete(id);
          return null;
        }),
      );
      if (cache.size > 3) cache.delete(cache.keys().next().value);
    }
    const buffer = await cache.get(id);
    if (disposed || token !== songToken || !buffer || !active) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(levels.music);
    source.start();
    musicNode = source;
    if (id !== "menu") {
      ambience = ctx.createBufferSource();
      ambience.buffer = noise;
      ambience.loop = true;
      const filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      filter.type = id === "rain" ? "bandpass" : "lowpass";
      filter.frequency.value =
        id === "rain" ? 2160 : id === "cathedral" ? 260 : 460;
      gain.gain.value = id === "rain" ? 0.028 : 0.015;
      ambience.connect(filter);
      filter.connect(gain);
      gain.connect(levels.effects);
      ambience.start();
    }
  }
  function play(name) {
    if (!ctx || !active || !settings.effectsVolume || !Object.hasOwn(SFX, name))
      return;
    const now = ctx.currentTime + 0.007;
    for (const [pitch, tail, duration, volume, wave, offset = 0] of SFX[name]) {
      const start = now + offset;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0002, start);
      gain.gain.linearRampToValueAtTime(
        volume,
        start + Math.min(0.012, duration * 0.25),
      );
      gain.gain.exponentialRampToValueAtTime(0.0002, start + duration);
      gain.connect(levels.effects);
      let source;
      if (wave === "noise") {
        source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = tail;
        source.connect(filter);
        filter.connect(gain);
      } else {
        source = ctx.createOscillator();
        source.type = wave;
        source.frequency.setValueAtTime(pitch, start);
        source.frequency.exponentialRampToValueAtTime(tail, start + duration);
        source.connect(gain);
      }
      source.start(start);
      source.stop(start + duration + 0.012);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
    }
  }
  async function say(name) {
    if (!ctx || !active || !settings.announcer || !Object.hasOwn(CUES, name))
      return;
    const [offset, length] = CUES[name];
    if (fileBacked) {
      if (!voiceElement) return;
      if (!voiceElement.paused && name === "COUNTER") return;
      if (!voiceElement.paused && name === "PERFECT") {
        queuedVoice = name;
        return;
      }
      try {
        voiceElement.currentTime = offset;
      } catch {
        return;
      }
      voiceEnd = offset + length;
      void voiceElement.play().catch(() => {});
      return;
    }
    const buffer = voiceBuffer ?? (await voiceLoading);
    if (!buffer || !active || disposed) return;
    // A call such as COUNTER must not interrupt the starting bell or knockout.
    if (voiceNode && name === "COUNTER") return;
    if (voiceNode && name === "PERFECT") {
      queuedVoice = name;
      return;
    }
    stopNode(voiceNode);
    const node = ctx.createBufferSource();
    voiceNode = node;
    node.buffer = buffer;
    node.connect(levels.voice);
    node.onended = () => {
      if (voiceNode === node) {
        voiceNode = null;
        if (queuedVoice) {
          const next = queuedVoice;
          queuedVoice = null;
          void say(next);
        }
      }
      node.disconnect();
    };
    node.start(ctx.currentTime + 0.012, offset, length);
  }
  function pause() {
    active = false;
    ++songToken;
    queuedVoice = null;
    musicElement?.pause();
    voiceElement?.pause();
    stopNode(musicNode);
    stopNode(voiceNode);
    stopNode(ambience);
    musicNode = voiceNode = ambience = null;
    if (ctx?.state === "running") void ctx.suspend().catch(() => {});
  }
  return {
    unlock,
    song,
    play,
    say,
    pause,
    update,
    dispose() {
      pause();
      disposed = true;
      cache.clear();
      if (ctx) void ctx.close().catch(() => {});
    },
  };
}
