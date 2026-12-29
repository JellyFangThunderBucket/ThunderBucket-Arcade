(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const { CABINET_ACHIEVEMENTS, THEMES } = Arcade;
  const SCHEMA = 1;
  const STORAGE_KEY = "thunderbucket.arcade.v1";
  const QUARANTINE_KEY = "thunderbucket.arcade.quarantine";
  const PRODUCT = "ThunderBucket Arcade";
  function defaultSave() {
    return {
      schema: 1,
      credits: 8,
      bypassCoins: false,
      theme: "original",
      audio: { master: 0.7, muted: false, ui: true, coins: true, events: true },
      haptics: true,
      animations: true,
      launcher: { hand: "right", floating: true, drawer: 0.86 },
      scores: {},
      achievements: {},
      initials: "AAA",
      bootCount: 0,
      seenMessage: false,
      coinsInserted: 0,
      coinsDispensed: 0,
      themeChanges: 0,
      mutedOnce: false,
      exportedOnce: false,
      fullscreenOnce: false,
      hand: "right",
      visited: [],
      specimens: 0,
    };
  }
  const THEME_IDS = new Set(THEMES.map((t) => t.id));
  function clamp(n, min, max) {
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }
  function cleanInitials(value) {
    const raw =
      typeof value === "string"
        ? value.toUpperCase().replace(/[^A-Z]/g, "")
        : "";
    return (raw + "AAA").slice(0, 3);
  }
  function cleanScoreEntry(value) {
    if (!value || typeof value !== "object") return null;
    const row = value;
    const score = typeof row.score === "number" ? Math.round(row.score) : NaN;
    const at = Number.isFinite(row.at) ? row.at : Date.now();
    if (!Number.isFinite(score) || score < 0 || score > 99_999_999) return null;
    return { initials: cleanInitials(row.initials), score, at };
  }
  function cleanRecord(value) {
    const empty = { best: 0, top: [], recent: [], played: 0 };
    if (!value || typeof value !== "object") return empty;
    const row = value;
    const top = Array.isArray(row.top)
      ? row.top.map(cleanScoreEntry).filter((e) => !!e)
      : [];
    const recent = Array.isArray(row.recent)
      ? row.recent.map(cleanScoreEntry).filter((e) => !!e)
      : [];
    top.sort((a, b) => b.score - a.score);
    const best = Math.max(
      top[0]?.score ?? 0,
      typeof row.best === "number" ? clamp(row.best, 0, 99_999_999) : 0,
    );
    const played =
      Number.isFinite(row.played) && row.played >= 0
        ? Math.floor(row.played)
        : 0;
    return { best, top: top.slice(0, 10), recent: recent.slice(0, 8), played };
  }
  function sanitize(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "Save is not an object." };
    }
    const row = raw;
    if (typeof row.schema === "number" && row.schema > SCHEMA) {
      return {
        ok: false,
        error: "This save is from a newer cabinet. It was left untouched.",
      };
    }
    const base = defaultSave();
    const theme =
      typeof row.theme === "string" && THEME_IDS.has(row.theme)
        ? row.theme
        : base.theme;
    const audioIn = row.audio && typeof row.audio === "object" ? row.audio : {};
    const launchIn =
      row.launcher && typeof row.launcher === "object" ? row.launcher : {};
    const hand =
      launchIn.hand === "left" || launchIn.hand === "right"
        ? launchIn.hand
        : base.launcher.hand;
    const scoresIn =
      row.scores && typeof row.scores === "object" ? row.scores : {};
    const scores = {};
    for (const [id, value] of Object.entries(scoresIn)) {
      if (!/^[a-z0-9-]{1,48}$/.test(id)) continue;
      scores[id] = cleanRecord(value);
    }
    const achIn =
      row.achievements && typeof row.achievements === "object"
        ? row.achievements
        : {};
    const achievements = Object.create(null);
    for (const [id, value] of Object.entries(achIn)) {
      if (
        /^[a-z0-9-]{1,48}$/.test(id) &&
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      )
        achievements[id] = value;
    }
    const visited = Array.isArray(row.visited)
      ? row.visited.filter((v) => typeof v === "string")
      : [];
    const save = {
      ...base,
      schema: 1,
      credits: clamp(
        typeof row.credits === "number"
          ? Math.round(row.credits)
          : base.credits,
        0,
        999,
      ),
      bypassCoins: row.bypassCoins === true,
      theme,
      audio: {
        master: clamp(
          typeof audioIn.master === "number"
            ? audioIn.master
            : base.audio.master,
          0,
          1,
        ),
        muted: audioIn.muted === true,
        ui: audioIn.ui !== false,
        coins: audioIn.coins !== false,
        events: audioIn.events !== false,
      },
      haptics: row.haptics !== false,
      animations: row.animations !== false,
      launcher: {
        hand,
        floating: launchIn.floating !== false,
        drawer: clamp(
          typeof launchIn.drawer === "number"
            ? launchIn.drawer
            : base.launcher.drawer,
          0.55,
          0.96,
        ),
      },
      scores,
      achievements,
      initials: cleanInitials(row.initials),
      bootCount: clamp(
        typeof row.bootCount === "number" ? row.bootCount : 0,
        0,
        100000,
      ),
      seenMessage: row.seenMessage === true,
      coinsInserted: clamp(
        typeof row.coinsInserted === "number" ? row.coinsInserted : 0,
        0,
        100000,
      ),
      coinsDispensed: clamp(
        typeof row.coinsDispensed === "number" ? row.coinsDispensed : 0,
        0,
        100000,
      ),
      themeChanges: clamp(
        typeof row.themeChanges === "number" ? row.themeChanges : 0,
        0,
        100000,
      ),
      mutedOnce: row.mutedOnce === true,
      exportedOnce: row.exportedOnce === true,
      fullscreenOnce: row.fullscreenOnce === true,
      hand,
      visited: [...new Set(visited)].slice(0, 32),
      specimens: clamp(
        typeof row.specimens === "number" ? row.specimens : 0,
        0,
        100000,
      ),
    };
    return { ok: true, save, migrated: row.schema !== 1 };
  }
  function exportPayload(save, now = Date.now()) {
    return JSON.stringify(
      {
        product: PRODUCT,
        schema: SCHEMA,
        exportedAt: new Date(now).toISOString(),
        save,
      },
      null,
      2,
    );
  }
  function importPayload(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: "That file is not JSON." };
    }
    if (parsed && typeof parsed === "object" && "save" in parsed) {
      const wrapped = parsed;
      if (typeof wrapped.schema === "number" && wrapped.schema > SCHEMA) {
        return { ok: false, error: "This backup is from a newer cabinet." };
      }
      if (wrapped.product && wrapped.product !== PRODUCT) {
        return { ok: false, error: "That file is not a ThunderBucket backup." };
      }
      return sanitize(wrapped.save);
    }
    return sanitize(parsed);
  }
  function submitScore(save, gameId, score, initials, now = Date.now()) {
    if (!/^[a-z0-9-]{1,48}$/.test(gameId) || !Number.isFinite(score)) {
      return { save, rank: null, isRecord: false };
    }
    const clean = Math.max(0, Math.min(99_999_999, Math.round(score)));
    const entry = { initials: cleanInitials(initials), score: clean, at: now };
    const prev = Object.hasOwn(save.scores, gameId)
      ? save.scores[gameId]
      : {
          best: 0,
          top: [],
          recent: [],
          played: 0,
        };
    const top = [...prev.top, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    const rankIndex = top.indexOf(entry);
    const recent = [entry, ...prev.recent].slice(0, 8);
    const best = Math.max(prev.best, clean);
    const next = {
      ...save,
      scores: {
        ...save.scores,
        [gameId]: { best, top, recent, played: prev.played },
      },
    };
    return {
      save: next,
      rank: rankIndex >= 0 ? rankIndex + 1 : null,
      isRecord: clean > prev.best && clean > 0,
    };
  }
  function markPlayed(save, gameId) {
    const prev = Object.hasOwn(save.scores, gameId)
      ? save.scores[gameId]
      : {
          best: 0,
          top: [],
          recent: [],
          played: 0,
        };
    return {
      ...save,
      scores: {
        ...save.scores,
        [gameId]: { ...prev, played: prev.played + 1 },
      },
    };
  }
  function applyAchievements(save, now = Date.now()) {
    const achievements = { ...save.achievements };
    const unlocked = [];
    for (const item of CABINET_ACHIEVEMENTS) {
      if (achievements[item.id]) continue;
      if (!item.test(save)) continue;
      achievements[item.id] = now;
      unlocked.push(item);
    }
    if (!unlocked.length) return { save, unlocked };
    return { save: { ...save, achievements }, unlocked };
  }
  let extensionStore;
  let saveQueue = Promise.resolve();

  async function useExtensionStorage(area) {
    try {
      const values = await area.get([STORAGE_KEY, QUARANTINE_KEY]);
      extensionStore = {
        getItem: (key) => values[key] ?? null,
        async refresh() {
          const latest = await area.get([STORAGE_KEY, QUARANTINE_KEY]);
          values[STORAGE_KEY] = latest[STORAGE_KEY];
          values[QUARANTINE_KEY] = latest[QUARANTINE_KEY];
        },
        async setItem(key, value) {
          await area.set({ [key]: value });
          values[key] = value;
        },
      };
      const changes = (globalThis.browser ?? globalThis.chrome)?.storage
        ?.onChanged;
      changes?.addListener((items, namespace) => {
        if (namespace !== "local") return;
        for (const key of [STORAGE_KEY, QUARANTINE_KEY]) {
          if (items[key]) values[key] = items[key].newValue;
        }
        if (items[STORAGE_KEY] || items[QUARANTINE_KEY]) {
          window.dispatchEvent(new Event("thunderbucket:save-changed"));
        }
      });
    } catch {
      // The page still runs with whatever local storage the browser exposes.
    }
  }

  function memory() {
    if (extensionStore) return extensionStore;
    const nativeSave = globalThis.ThunderBucketNativeSave;
    const bridge = globalThis.webkit?.messageHandlers?.cabinetSave;
    if (nativeSave && bridge) {
      return {
        getItem: (key) =>
          Object.hasOwn(nativeSave, key) ? nativeSave[key] : null,
        setItem(key, value) {
          bridge.postMessage({ key, value });
          nativeSave[key] = value;
        },
      };
    }
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  function saveItem(key, value) {
    try {
      const store = memory();
      if (!store) return Promise.resolve(false);
      return Promise.resolve(store.setItem(key, value)).then(
        () => true,
        () => false,
      );
    } catch {
      return Promise.resolve(false);
    }
  }

  function loadSave({ strict = false } = {}) {
    const fresh = { save: defaultSave(), persist: true };
    const store = memory();
    const unavailable = {
      ...fresh,
      unavailable: true,
      notice: "Storage is unavailable. Export a backup to keep changes.",
    };
    if (!store) return unavailable;
    let raw;
    try {
      raw = store.getItem(STORAGE_KEY);
    } catch {
      if (strict) throw new Error("Could not read the save before writing");
      return unavailable;
    }
    if (!raw) return fresh;
    try {
      const result = sanitize(JSON.parse(raw));
      if (result.ok) return { save: result.save, persist: true };
      if (result.error.includes("newer")) {
        return { ...fresh, persist: false, notice: result.error };
      }
    } catch {
      // Preserve the original JSON for recovery.
    }
    if (!readQuarantine()) void saveItem(QUARANTINE_KEY, raw);
    return {
      ...fresh,
      notice:
        "A damaged save was quarantined. You can download it from settings.",
    };
  }

  // Run each edit against the latest persisted data so a busy cabinet cannot
  // overwrite another tab's coins, settings or finished runs with a stale copy.
  function updateSave(edit, { replace = false } = {}) {
    async function apply() {
      if (extensionStore) await extensionStore.refresh();
      const current = loadSave({ strict: true });
      if (current.unavailable) return {};
      if (!current.persist && !replace)
        return { readOnly: true, notice: current.notice };

      const save = edit(current.save);
      const written = await saveItem(STORAGE_KEY, JSON.stringify(save));
      return written ? { save } : {};
    }

    const pending = saveQueue.then(() => {
      // The native bridge has one WebView, and file URLs can have an opaque origin.
      const locks =
        globalThis.location?.protocol === "file:"
          ? null
          : globalThis.navigator?.locks;
      return locks ? locks.request(STORAGE_KEY, apply) : apply();
    });
    const result = pending.catch(() => ({}));
    saveQueue = result;
    return result;
  }

  function readQuarantine() {
    try {
      return memory()?.getItem(QUARANTINE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  Object.assign(Arcade, {
    SCHEMA,
    STORAGE_KEY,
    QUARANTINE_KEY,
    PRODUCT,
    defaultSave,
    sanitize,
    exportPayload,
    importPayload,
    submitScore,
    markPlayed,
    applyAchievements,
    loadSave,
    updateSave,
    readQuarantine,
    useExtensionStorage,
  });
})();
