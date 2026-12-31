(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const { element, fragment, patch } = Arcade;
  const { CABINET_ACHIEVEMENTS, CARTRIDGES, THEMES, cartridgeById } = Arcade;
  const { audio, SOUND_BENCH } = Arcade;
  const { hapticLabel, hapticSupport, pulse } = Arcade;
  const { inspectCartridge, releaseActive } = Arcade;
  const {
    applyAchievements,
    defaultSave,
    exportPayload,
    importPayload,
    loadSave,
    readQuarantine,
    updateSave,
  } = Arcade;
  const { ART, SWATCH } = Arcade;
  const TABS = [
    { id: "gallery", label: "Play" },
    { id: "scores", label: "Scores" },
    { id: "fangs", label: "Fangs" },
    { id: "settings", label: "Gear" },
  ];
  function pad(n) {
    return String(Math.min(999, Math.max(0, n))).padStart(3, "0");
  }
  function visit(save, id) {
    if (save.visited.includes(id)) return save;
    return { ...save, visited: [...save.visited, id] };
  }
  async function mountCabinet() {
    const root = document.querySelector("#arcade");
    const extension =
      globalThis.browser ??
      (globalThis.chrome?.runtime?.id ? globalThis.chrome : null);
    if (extension?.storage?.local)
      await Arcade.useExtensionStorage(extension.storage.local);
    const embedded = window.parent !== window && location.search === "?drawer";
    const loaded = loadSave();
    let save = applyAchievements(loaded.save).save;
    let persist = loaded.persist;
    let notice = loaded.notice ?? null;
    let quarantine = readQuarantine();
    const hapticText = hapticLabel(hapticSupport());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motion.matches;
    let stack = [{ name: "power" }];
    let drawerOpen = false;
    let fx = "screen";
    let coinsOpen = false;
    let marksRevealed = false;
    let hopper = { tick: 0, count: 0, drop: 0 };
    let toast = null;
    let confirmReset = false;
    let lightning = false;
    let buzzing = false;
    let fullscreen = false;
    let bootDone = false;
    let cursor = 0;
    let stamped = false;
    let bootTimer, flashTimer, toastTimer, buzzTimer, pendingCoin;
    let queued = false;
    let lastDrawerLayout;
    let focusTarget,
      activeRun = null,
      loadToken = 0,
      pendingWrites = 0;
    const gameScripts = new Map();
    const settings = {
      "fuse-trail": {
        controls: "maze",
        hint: "D-pad or swipe. Collect sparks, avoid your tail.",
      },
      "bolt-stack": {
        controls: "action",
        actionLabel: "DROP",
        hint: "Tap the playfield, press DROP, or hit Space to drop the beam.",
      },
      "bucket-panic": {
        actionLabel: "BANK",
        hint: "Drag to catch gold bolts and stars. Avoid red shards. BANK at 8 charges.",
      },
      "thunder-squadron": {
        controls: "flight",
        actionLabel: "FOCUS",
        hint: "Drag anywhere or use all four arrows. Guns auto-fire. FOCUS switches formation.",
      },
      brickfang: {
        actionLabel: "SERVE / SNAP",
        hint: "Drag the paddle. Tap SERVE to launch or SNAP to redirect upward.",
      },
      "jelly-escape": {
        controls: "maze",
        hint: "Use the D-pad, right thumb buttons, or swipe. Collect three keys to open the door.",
      },
      "timber-trouble": {
        actionLabel: "HOP",
        hint: "Drag to steer. HOP over logs; dodge rocks and collect acorns.",
      },
    };
    function installGame(id) {
      if (inspectCartridge(id).ok) return Promise.resolve();
      if (!Object.hasOwn(settings, id))
        return Promise.reject(new Error("Unknown cartridge"));

      if (!gameScripts.has(id)) {
        const promise = new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "games/" + id + ".js";
          script.onload = () => {
            if (inspectCartridge(id).ok) resolve();
            else {
              script.remove();
              reject(new Error("Cartridge did not register"));
            }
          };
          script.onerror = () => {
            script.remove();
            reject(new Error("Cartridge did not load"));
          };
          document.head.append(script);
        }).catch((error) => {
          gameScripts.delete(id);
          throw error;
        });
        gameScripts.set(id, promise);
      }
      return gameScripts.get(id);
    }
    async function beginGame(id) {
      if (activeRun) return;
      const game = cartridgeById(id);
      if (!game?.installed) return;
      audio.unlock();
      const token = ++loadToken;
      setCoinsOpen(false);
      setToast(null);
      setFx("cart");
      setStack([{ name: "loading", game: id }]);
      audio.play("cartridge");
      buzz("selection");
      try {
        await installGame(id);
        // Give the short cartridge insertion ritual a chance to be seen; no fake progress.
        if (save.animations && !reduced)
          await new Promise((r) => setTimeout(r, 380));
        if (
          token !== loadToken ||
          stack.at(-1).name !== "loading" ||
          (embedded && !drawerOpen)
        )
          return;
        if (document.hidden) {
          setStack([{ name: "gallery" }]);
          return;
        }
        readLatest();
        const run = { id, best: save.scores[id]?.best || 0, session: null };
        const result = Arcade.loadCartridge(id, {
          ...settings[id],
          cartridgeId: id,
          title: game.title,
          best: run.best,
          reducedMotion: reduced || !save.animations,
          audio,
          feedback: (kind) => buzz(kind),
          scoring: {
            checkpoint(score) {
              if (
                activeRun !== run ||
                !Number.isFinite(score) ||
                score <= (save.scores[id]?.best ?? 0)
              )
                return;
              setSave(
                (s) => {
                  const board = s.scores[id] ?? {
                    best: 0,
                    top: [],
                    recent: [],
                    played: 0,
                  };
                  if (score <= board.best) return s;
                  return {
                    ...s,
                    scores: { ...s.scores, [id]: { ...board, best: score } },
                  };
                },
                { paint: false },
              );
            },
            award(achievement) {
              if (activeRun !== run || save.achievements[achievement]) return;
              const stamp = game.achievements.find(
                (item) => item.id === achievement,
              );
              if (!stamp) return;
              const at = Date.now();
              setSave((s) =>
                s.achievements[achievement]
                  ? s
                  : {
                      ...s,
                      achievements: { ...s.achievements, [achievement]: at },
                    },
              );
              audio.play("achievement");
              buzz("achievement");
              setToast({ title: stamp.title, detail: stamp.detail });
            },
          },
          finish: (score) => {
            if (activeRun === run) finishRun(score);
          },
        });
        if (!result.ok) throw new Error(result.reason);
        run.session = result.session;
        activeRun = run;
        setFx("screen");
        setStack([{ name: "playing", game: id }]);
        queueMicrotask(() => {
          if (activeRun !== run) return;
          try {
            run.session.mount(root.querySelector("[data-game-host]"));
            run.session.start();
          } catch {
            cancelGame("Cartridge could not start.", id);
            return;
          }
          const bypass = save.bypassCoins;
          commit(
            (s) =>
              Arcade.markPlayed(
                {
                  ...s,
                  credits: bypass ? s.credits : Math.max(0, s.credits - 1),
                  coinsDispensed:
                    s.coinsDispensed + (!bypass && s.credits === 0 ? 1 : 0),
                },
                id,
              ),
            false,
          );
          if (!bypass) {
            audio.play("coin");
            buzz("coin");
          }
          audio.play("loaded");
        });
      } catch (error) {
        if (token !== loadToken) return;
        cancelGame("Cartridge failed to load.", id);
      }
    }
    function cancelGame(message, id) {
      ++loadToken;
      activeRun = null;
      releaseActive();
      audio.stop();
      setStack([{ name: "gallery" }, { name: "info", game: id }]);
      setToast({ title: "Cartridge stopped", detail: message });
    }

    function finishRun(score, { announce = true } = {}) {
      const run = activeRun;
      if (!run) return;
      const cleared = run.session.cleared;
      activeRun = null;
      releaseActive();
      audio.stop();
      score = Number.isFinite(score)
        ? Math.max(0, Math.min(99_999_999, Math.round(score)))
        : 0;
      const initials = save.initials;
      const at = Date.now();
      setSave((s) => Arcade.submitScore(s, run.id, score, initials, at).save);
      const record = score > run.best && score > 0;
      setStack([{ name: "result", game: run.id, score, record, cleared }]);
      setFx("over");
      if (announce) {
        audio.play(record || cleared ? "record" : "gameover");
        if (record || cleared) {
          buzz("record");
          if (save.animations && !reduced) setLightning(true);
        }
      }
    }

    function leaveGame() {
      ++loadToken;
      if (activeRun) finishRun(activeRun.session.score, { announce: false });
      else if (stack.at(-1).name === "loading") setStack([{ name: "gallery" }]);
    }
    function redraw() {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        patch(root, render());
        if (focusTarget) {
          root.querySelector(focusTarget)?.focus({ preventScroll: true });
          focusTarget = null;
        }
        if (embedded) {
          const hand = save.launcher.hand;
          const layout = `${hand}:${drawerOpen}`;
          if (lastDrawerLayout !== layout) {
            lastDrawerLayout = layout;
            parent.postMessage(
              { type: "thunderbucket:layout", open: drawerOpen, hand },
              "*",
            );
          }
        }
      });
    }
    function adoptSave(next) {
      save = next;
      audio.setPrefs(save.audio);
    }
    function setSave(edit, { paint = true, replace = false, preview } = {}) {
      adoptSave(preview ?? edit(save));
      if (persist) {
        pendingWrites++;
        void updateSave(edit, { replace }).then((saved) => {
          pendingWrites--;
          if (pendingWrites) return;
          if (saved.save) {
            adoptSave(saved.save);
            if (paint) redraw();
          } else {
            if (saved.readOnly) persist = false;
            notice =
              saved.notice ??
              "Storage is unavailable. Export a backup to keep these changes.";
            redraw();
          }
        });
      }
      if (paint) redraw();
    }
    function setStack(next) {
      stack = typeof next === "function" ? next(stack) : next;
      clearTimeout(bootTimer);
      if (stack.at(-1).name === "boot") {
        bootTimer = setTimeout(
          finishBoot,
          save.animations && !reduced ? 1700 : 240,
        );
      }
      if (stack.at(-1).name !== "record") {
        cursor = 0;
        stamped = false;
      }
      redraw();
    }
    function setFx(value) {
      fx = value;
      redraw();
    }
    function setCoinsOpen(value) {
      coinsOpen = value;
      redraw();
    }
    function settleCoins(count) {
      hopper = {
        tick: hopper.tick + 1,
        count: Math.min(15, hopper.count + count),
        drop: count,
      };
      redraw();
    }
    function setConfirmReset(value) {
      confirmReset = value;
      redraw();
    }
    function setLightning(value) {
      clearTimeout(flashTimer);
      lightning = value;
      if (value) flashTimer = setTimeout(() => setLightning(false), 320);
      redraw();
    }
    function setToast(value) {
      clearTimeout(toastTimer);
      toast = value;
      if (value) toastTimer = setTimeout(() => setToast(null), 2400);
      redraw();
    }
    function setBuzzing(value) {
      clearTimeout(buzzTimer);
      buzzing = value;
      if (value) buzzTimer = setTimeout(() => setBuzzing(false), 180);
      redraw();
    }
    function park() {
      clearTimeout(pendingCoin);
      activeRun?.session.pause();
      audio.suspend();
    }
    motion.addEventListener("change", () => {
      reduced = motion.matches;
      if (reduced && stack.at(-1).name === "boot") skipBoot();
      redraw();
    });
    document.addEventListener("fullscreenchange", () => {
      fullscreen = Boolean(document.fullscreenElement);
      redraw();
    });
    function readLatest() {
      if (pendingWrites) return;
      const latest = loadSave();
      if (latest.unavailable) {
        notice = latest.notice;
        redraw();
        return;
      }
      if (latest.persist) {
        adoptSave(latest.save);
        persist = true;
      } else {
        persist = false;
      }
      notice = latest.notice ?? null;
      quarantine = readQuarantine();
      redraw();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (stack.at(-1).name === "loading") leaveGame();
        park();
      } else readLatest();
    });
    window.addEventListener("storage", (event) => {
      if (
        event.key === Arcade.STORAGE_KEY ||
        event.key === Arcade.QUARANTINE_KEY ||
        event.key === null
      )
        readLatest();
    });
    window.addEventListener("thunderbucket:save-changed", readLatest);
    window.addEventListener("pagehide", () => {
      leaveGame();
      park();
    });
    window.addEventListener("thunderbucket:park", park);
    if (embedded) {
      window.addEventListener("message", (event) => {
        if (
          event.source !== parent ||
          event.data?.type !== "thunderbucket:toggle"
        )
          return;
        if (event.data.open === true) {
          drawerOpen = true;
          redraw();
        } else if (event.data.open === false) {
          closeDrawer();
        }
      });
    }
    root.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (confirmReset) setConfirmReset(false);
      else if (coinsOpen) setCoinsOpen(false);
      else if (activeRun) activeRun.session.pause();
      else if (embedded) closeDrawer();
    });
    audio.setPrefs(save.audio);
    redraw();
    function commit(recipe, announce = true) {
      const at = Date.now();
      const { save: next, unlocked } = applyAchievements(recipe(save), at);
      setSave((s) => applyAchievements(recipe(s), at).save, { preview: next });
      const [first] = unlocked;
      if (announce && first && !["boot", "power"].includes(stack.at(-1).name)) {
        queueMicrotask(() => {
          audio.play("achievement");
          pulse("achievement", next.haptics);
          setBuzzing(true);
          setToast({
            title:
              unlocked.length > 1
                ? `${first.title} +${unlocked.length - 1}`
                : first.title,
            detail: first.detail,
          });
        });
      }
    }
    function setMasterVolume(master) {
      const previous = save.audio.master;
      if (master === previous) return;
      commit((s) => ({ ...s, audio: { ...s.audio, master } }), false);
      audio.previewVolume(previous);
    }
    function finishBoot() {
      if (bootDone) return;
      bootDone = true;
      const current = save;
      setLightning(true);
      audio.play("zap");
      pulse("confirm", current.haptics);
      const landOnGallery = current.seenMessage;
      focusTarget = landOnGallery ? ".tb-cart" : ".tb-note-continue";
      setStack([landOnGallery ? { name: "gallery" } : { name: "note" }]);
      setFx("menu");
      commit((s) => {
        const next = { ...s, bootCount: s.bootCount + 1 };
        return landOnGallery ? visit(next, "gallery") : next;
      }, false);
    }
    function powerOn() {
      bootDone = false;
      audio.unlock();
      audio.play("startup");
      pulse("confirm", save.haptics);
      setFx("screen");
      focusTarget = ".tb-boot-skip";
      setStack([{ name: "boot" }]);
    }
    function skipBoot() {
      audio.stop();
      finishBoot();
    }
    function buzz(kind) {
      pulse(kind, save.haptics);
      setBuzzing(true);
    }
    function tab(name) {
      leaveGame();
      audio.play("nav");
      buzz("selection");
      setCoinsOpen(false);
      setFx("menu");
      setStack([{ name }]);
      commit((s) => visit(s, name), false);
    }
    function openGame(id) {
      audio.play("cartridge");
      buzz("selection");
      setFx("cart");
      setStack((st) => [...st, { name: "info", game: id }]);
    }
    function back() {
      audio.play("nav");
      buzz("selection");
      setFx("screen");
      setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
    }
    function openCoins() {
      activeRun?.session.pause();
      audio.play("press");
      buzz("selection");
      hopper = { tick: 0, count: 0, drop: 0 };
      setCoinsOpen(true);
      commit((s) => visit(s, "coins"), false);
    }
    function insertCoin() {
      audio.unlock();
      audio.play("coin");
      buzz("coin");
      const full = save.credits === 999;
      settleCoins(full ? 0 : 1);
      commit((s) => ({
        ...s,
        credits: Math.min(999, s.credits + (s.credits >= 999 ? 0 : 1)),
        coinsInserted: s.coinsInserted + 1,
      }));
      if (full) {
        setToast({
          title: "Hopper full",
          detail: "The counter stops at 999. The door does not.",
        });
      }
    }
    function dispense() {
      audio.unlock();
      audio.play("coin");
      clearTimeout(pendingCoin);
      pendingCoin = setTimeout(() => audio.play("coin"), 120);
      buzz("coin");
      settleCoins(Math.min(5, 999 - save.credits));
      commit((s) => ({
        ...s,
        credits: Math.min(999, s.credits + 5),
        coinsDispensed: s.coinsDispensed + 1,
      }));
    }
    function closeDrawer() {
      if (!drawerOpen) return;
      drawerOpen = false;
      leaveGame();
      park();
      if (stack.at(-1).name === "boot") setStack([{ name: "power" }]);
      setCoinsOpen(false);
      setConfirmReset(false);
      setToast(null);
    }
    async function toggleFullscreen() {
      audio.play("press");
      buzz("confirm");
      const node = root.querySelector(".tb");
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (node?.requestFullscreen) await node.requestFullscreen();
        else {
          setToast({
            title: "No fullscreen",
            detail: "This browser did not allow the Fullscreen API.",
          });
          return;
        }
        commit((s) => ({ ...s, fullscreenOnce: true }));
      } catch {
        setToast({
          title: "Fullscreen blocked",
          detail: "The browser refused. The cabinet still fills this view.",
        });
      }
    }
    function preview(game, name) {
      if (name === "missing") {
        if (inspectCartridge(game).ok) return;
        focusTarget = ".tb-slot-result h1";
      }
      if (name === "over") audio.play("gameover");
      else if (name === "record") {
        audio.play("record");
        setLightning(true);
      } else if (name === "missing") audio.play("warn");
      else audio.play("press");
      buzz(
        name === "record"
          ? "record"
          : name === "missing"
            ? "warning"
            : "confirm",
      );
      setFx(name === "over" ? "over" : "screen");
      setStack((st) => [...st, { name, game }]);
      commit((s) => ({ ...s, specimens: s.specimens + 1 }));
    }
    function downloadBackup(text, filename) {
      const bridge = window.webkit?.messageHandlers?.cabinetExport;
      if (bridge) {
        bridge.postMessage({ text, filename });
        return;
      }
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    function exportBackup() {
      downloadBackup(exportPayload(save), "thunderbucket-arcade-backup.json");
      audio.play("loaded");
      buzz("confirm");
      commit((s) => ({ ...s, exportedOnce: true }));
      setToast({
        title: "Backup ready",
        detail: "A JSON file of this cabinet.",
      });
    }
    async function onImport(file) {
      let result;
      try {
        result =
          file.size > 2_000_000
            ? { ok: false, error: "That backup exceeds 2 MB." }
            : importPayload(await file.text());
      } catch {
        result = { ok: false, error: "The browser could not read that file." };
      }
      if (!result.ok) {
        audio.play("warn");
        setToast({ title: "Import refused", detail: result.error });
        return;
      }
      notice = null;
      persist = true;
      leaveGame();
      const restored = applyAchievements(result.save).save;
      setSave(() => restored, { replace: true });
      audio.play("loaded");
      setToast({
        title: "Cabinet restored",
        detail: "Backup replaced this save.",
      });
    }
    function downloadQuarantine() {
      if (quarantine)
        downloadBackup(quarantine, "thunderbucket-quarantine.json");
    }
    function render() {
      const screen = stack.at(-1);
      const chrome = !["power", "boot", "note", "playing", "loading"].includes(
        screen.name,
      );
      const still = !save.animations || reduced;
      return element(
        "div",
        {
          className: "tb-app",
          "data-embedded": embedded ? "true" : null,
        },
        element(
          "section",
          {
            className: `tb ${still ? "tb-still" : ""} ${buzzing ? "tb-buzz" : ""}`,
            "data-theme": save.theme,
            "aria-label": "ThunderBucket Arcade",
          },
          element("div", {
            className: `tb-lightning ${lightning ? "on" : ""}`,
          }),
          embedded
            ? element(
                "header",
                { className: "tb-drawer-bar" },
                element("strong", null, "ThunderBucket Arcade"),
                element(
                  "button",
                  {
                    type: "button",
                    className: "tb-iconbtn",
                    "aria-label": "Close drawer",
                    onClick: closeDrawer,
                  },
                  "×",
                ),
              )
            : null,
          toast
            ? element(
                "div",
                { className: "tb-toast", role: "status" },
                element(Pixel, { id: "fang", scale: 1, label: "" }),
                element(
                  "div",
                  null,
                  element("strong", null, toast.title),
                  element("span", null, toast.detail),
                ),
              )
            : null,
          chrome
            ? element(
                fragment,
                null,
                !embedded
                  ? element(
                      "header",
                      { className: "tb-top" },
                      element(
                        "div",
                        { className: "tb-brand" },
                        element(Pixel, {
                          id: "bucket",
                          scale: 1,
                          label: "ThunderBucket",
                        }),
                        element(
                          "div",
                          { className: "tb-word" },
                          element("strong", null, "THUNDERBUCKET"),
                          element("span", null, "ARCADE 1.0.0"),
                        ),
                      ),
                      element(
                        "div",
                        { className: "tb-tools" },
                        element(
                          "button",
                          {
                            type: "button",
                            className: "tb-iconbtn",
                            onClick: () => void toggleFullscreen(),
                            "aria-label": "Fullscreen",
                          },
                          fullscreen ? "FIT" : "FULL",
                        ),
                      ),
                    )
                  : null,
                element(
                  "div",
                  { className: "tb-creditbar" },
                  element(
                    "button",
                    {
                      type: "button",
                      className: "tb-credits",
                      onClick: openCoins,
                    },
                    element("span", null, "CREDITS"),
                    element("b", null, pad(save.credits)),
                  ),
                  save.bypassCoins
                    ? element("span", { className: "tb-chip" }, "BYPASS")
                    : null,
                  element(
                    "button",
                    {
                      type: "button",
                      className: "tb-iconbtn",
                      "aria-label": save.audio.muted ? "Unmute" : "Mute",
                      onClick: () => {
                        audio.play("press");
                        commit((s) => ({
                          ...s,
                          mutedOnce: true,
                          audio: { ...s.audio, muted: !s.audio.muted },
                        }));
                      },
                    },
                    save.audio.muted ? "OFF" : "SND",
                  ),
                ),
              )
            : null,
          element(
            "div",
            { className: "tb-bezel", "data-screen": screen.name },
            element(
              "div",
              {
                key: `${screen.name}-${"game" in screen ? screen.game : ""}-${stack.length}`,
                className: `tb-scroll fx-${fx}`,
              },
              screen.name === "power"
                ? element(PowerScreen, { onPower: powerOn })
                : null,
              screen.name === "boot"
                ? element(BootScreen, { onSkip: skipBoot })
                : null,
              screen.name === "note"
                ? element(NoteScreen, {
                    onThanks: () => {
                      audio.play("loaded");
                      buzz("confirm");
                      commit((s) =>
                        visit({ ...s, seenMessage: true }, "gallery"),
                      );
                      setStack([{ name: "gallery" }]);
                      setFx("menu");
                    },
                  })
                : null,
              screen.name === "gallery"
                ? element(GalleryScreen, { onOpen: openGame, save })
                : null,
              screen.name === "info"
                ? element(InfoScreen, {
                    game: cartridgeById(screen.game),
                    bypass: save.bypassCoins,
                    onBack: back,
                    onPreview: (name) => preview(screen.game, name),
                    onPlay: () => void beginGame(screen.game),
                    save,
                  })
                : null,
              screen.name === "loading"
                ? element(
                    "div",
                    { className: "tb-hero" },
                    element(Pixel, {
                      id: cartridgeById(screen.game).artwork,
                      scale: 3,
                      label: "",
                    }),
                    element("h1", null, "INSERTING CARTRIDGE"),
                    element(
                      "p",
                      { className: "tb-note" },
                      cartridgeById(screen.game).title,
                    ),
                    element(
                      "button",
                      {
                        type: "button",
                        className: "ghost",
                        onClick: () => {
                          ++loadToken;
                          tab("gallery");
                        },
                      },
                      "Cancel",
                    ),
                  )
                : null,
              screen.name === "playing"
                ? element(
                    "div",
                    { className: "tb-game-live" },
                    element(
                      "div",
                      { className: "tb-game-heading" },
                      element("strong", null, cartridgeById(screen.game).title),
                      element(
                        "button",
                        {
                          type: "button",
                          className: "tb-iconbtn",
                          "aria-label": save.audio.muted ? "Unmute" : "Mute",
                          onClick: () => {
                            commit(
                              (s) => ({
                                ...s,
                                mutedOnce: true,
                                audio: { ...s.audio, muted: !s.audio.muted },
                              }),
                              false,
                            );
                          },
                        },
                        save.audio.muted ? "OFF" : "SND",
                      ),
                    ),
                    element("div", {
                      "data-game-host": "",
                      className: "tb-game-host",
                    }),
                  )
                : null,
              screen.name === "result"
                ? element(ResultScreen, {
                    game: cartridgeById(screen.game),
                    screen,
                    best: save.scores[screen.game]?.best ?? screen.score,
                    saveNotice:
                      notice ||
                      (!persist
                        ? "Storage is read-only. Export a backup."
                        : null),
                    onPlay: () => void beginGame(screen.game),
                    onMenu: () => tab("gallery"),
                  })
                : null,
              screen.name === "scores"
                ? element(ScoresScreen, {
                    save: save,
                    onOpen: (game) => {
                      audio.play("nav");
                      setFx("screen");
                      setStack((st) => [...st, { name: "score", game }]);
                    },
                  })
                : null,
              screen.name === "score"
                ? element(ScoreDetail, {
                    game: cartridgeById(screen.game),
                    save: save,
                    onBack: back,
                  })
                : null,
              screen.name === "fangs"
                ? element(FangsScreen, {
                    save,
                    marksRevealed,
                    onToggleMarks: () => {
                      marksRevealed = !marksRevealed;
                      audio.play(marksRevealed ? "bonus" : "nav");
                      redraw();
                    },
                  })
                : null,
              screen.name === "settings"
                ? element(SettingsScreen, {
                    save: save,
                    notice: notice,
                    hapticText: hapticText,
                    quarantine: !!quarantine,
                    onTheme: (id) => {
                      audio.play("press");
                      buzz("selection");
                      commit((s) => ({
                        ...s,
                        theme: id,
                        themeChanges:
                          id === s.theme ? s.themeChanges : s.themeChanges + 1,
                      }));
                    },
                    onAudio: (patch) =>
                      commit(
                        (s) => ({
                          ...s,
                          mutedOnce: s.mutedOnce || patch.muted === true,
                          audio: { ...s.audio, ...patch },
                        }),
                        false,
                      ),
                    onMaster: setMasterVolume,
                    onHaptics: (haptics) => {
                      commit((s) => ({ ...s, haptics }), false);
                      if (haptics) buzz("confirm");
                    },
                    onAnimations: (animations) =>
                      commit((s) => ({ ...s, animations }), false),
                    onHand: (hand) => {
                      audio.play("press");
                      commit((s) => ({
                        ...s,
                        hand,
                        launcher: { ...s.launcher, hand },
                      }));
                    },
                    onBypass: (bypassCoins) =>
                      commit((s) => ({ ...s, bypassCoins }), false),
                    onPlay: (name) => {
                      audio.unlock();
                      audio.play(name);
                    },
                    onPattern: (kind) => buzz(kind),
                    onExport: exportBackup,
                    onImport: () => root.querySelector(".tb-file")?.click(),
                    onQuarantine: downloadQuarantine,
                    onReset: () => setConfirmReset(true),
                  })
                : null,
              screen.name === "pause"
                ? element(PauseScreen, {
                    game: cartridgeById(screen.game),
                    master: save.audio.master,
                    onMaster: setMasterVolume,
                    onBack: back,
                    onQuit: () => tab("gallery"),
                  })
                : null,
              screen.name === "over"
                ? element(OverScreen, {
                    game: cartridgeById(screen.game),
                    onBack: back,
                    onMenu: () => tab("gallery"),
                  })
                : null,
              screen.name === "record"
                ? element(RecordScreen, {
                    game: cartridgeById(screen.game),
                    initials: save.initials,
                    haptics: save.haptics,
                    cursor: cursor,
                    stamped: stamped,
                    setCursor: (next) => {
                      cursor = typeof next === "function" ? next(cursor) : next;
                      redraw();
                    },
                    setStamped: () => {
                      stamped = true;
                      redraw();
                    },
                    onInitials: (initials) =>
                      commit((s) => ({ ...s, initials }), false),
                    onBack: back,
                  })
                : null,
              screen.name === "missing"
                ? element(MissingScreen, {
                    game: cartridgeById(screen.game),
                    onBack: back,
                  })
                : null,
            ),
            coinsOpen
              ? element(CoinSheet, {
                  credits: save.credits,
                  bypass: save.bypassCoins,
                  hopper,
                  onInsert: insertCoin,
                  onDispense: dispense,
                  onBypass: (bypassCoins) =>
                    commit((s) => ({ ...s, bypassCoins }), false),
                  onClose: () => {
                    audio.play("nav");
                    setCoinsOpen(false);
                  },
                })
              : null,
          ),
          chrome
            ? element(
                "nav",
                { className: "tb-nav", "aria-label": "Cabinet" },
                TABS.map((item) =>
                  element(
                    "button",
                    {
                      key: item.id,
                      type: "button",
                      "aria-current":
                        screen.name === item.id ? "page" : undefined,
                      onClick: () => tab(item.id),
                    },
                    item.label,
                  ),
                ),
              )
            : null,
          confirmReset
            ? element(
                "div",
                {
                  className: "tb-dialog",
                  role: "alertdialog",
                  "aria-labelledby": "wipe-title",
                },
                element(
                  "div",
                  { className: "panel" },
                  element("h2", { id: "wipe-title" }, "Wipe the cabinet?"),
                  element(
                    "p",
                    { className: "tb-copy" },
                    "Scores, credits, stamps, and settings go back to the first boot. A backup file is not deleted.",
                  ),
                  element(
                    "div",
                    { className: "tb-grid-2" },
                    element(
                      "button",
                      {
                        type: "button",
                        className: "ghost",
                        onClick: () => setConfirmReset(false),
                      },
                      "Cancel",
                    ),
                    element(
                      "button",
                      {
                        type: "button",
                        className: "danger",
                        onClick: () => {
                          const next = defaultSave();
                          notice = null;
                          persist = true;
                          setSave(() => next, { replace: true });
                          releaseActive();
                          setConfirmReset(false);
                          setStack([{ name: "power" }]);
                          audio.play("shutdown");
                        },
                      },
                      "Wipe",
                    ),
                  ),
                ),
              )
            : null,
          element("input", {
            className: "tb-file",
            type: "file",
            accept: "application/json,.json",
            "aria-label": "Import backup",
            onChange: (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onImport(file);
            },
          }),
        ),
      );
    }
  }
  function ChargeBoard({ charging = false }) {
    return element(
      "div",
      { className: "tb-charge-board", "aria-hidden": "true" },
      element("img", {
        src: "art/charge-board.png",
        width: 216,
        height: 104,
        alt: "",
      }),
      charging ? element("span", { className: "tb-board-scan" }) : null,
      element(
        "span",
        { className: "tb-board-lamp" },
        element("i", null),
        charging ? "LIVE" : "STANDBY",
      ),
    );
  }

  function PowerScreen({ onPower }) {
    return element(
      "div",
      { className: "tb-hero tb-power" },
      element(
        "header",
        { className: "tb-marquee" },
        element("h1", null, "THUNDERBUCKET"),
        element("p", null, "ARCADE"),
      ),
      element(ChargeBoard),
      element(
        "button",
        {
          type: "button",
          className: "primary tb-power-switch",
          onClick: onPower,
        },
        element("i", { "aria-hidden": "true" }),
        "Power on",
      ),
      element(
        "div",
        { className: "tb-service-strip" },
        element(Pixel, { id: "attendant", scale: 2, label: "" }),
        element(
          "p",
          { className: "tb-note" },
          "JellyFangThunderBucket · EST. 1990",
        ),
      ),
    );
  }

  function BootScreen({ onSkip }) {
    return element(
      "div",
      { className: "tb-hero tb-boot" },
      element(
        "h1",
        { className: "tb-charge-title", "aria-label": "Charging" },
        Array.from("CHARGING", (letter, index) =>
          element(
            "span",
            {
              key: index,
              "aria-hidden": "true",
              style: { animationDelay: `${index * 40}ms` },
            },
            letter,
          ),
        ),
      ),
      element(ChargeBoard, { charging: true }),
      element(
        "div",
        { className: "tb-boot-bank", "aria-hidden": "true" },
        ["Power", "Hopper", "Slots"].map((label, index) =>
          element(
            "span",
            { key: label, style: { animationDelay: `${index * 340}ms` } },
            element("i", null),
            label,
          ),
        ),
      ),
      element(
        "button",
        { type: "button", className: "ghost tb-boot-skip", onClick: onSkip },
        "Skip boot",
      ),
    );
  }
  function NoteScreen({ onThanks }) {
    return element(
      "div",
      { className: "tb-hero" },
      element(Pixel, { id: "bucket", scale: 3, label: "ThunderBucket" }),
      element(
        "blockquote",
        { className: "tb-quote" },
        "\u201CTook the liberty of paying for your games.\u201D",
        element("footer", null, "\u2014 ThunderBucket"),
      ),
      element(
        "p",
        { className: "tb-note" },
        "Just go play games, bro. Take a second. It’s all good. I know that last chapter was tough. But you made it.",
      ),
      element(
        "div",
        { className: "tb-actions" },
        element(
          "button",
          {
            type: "button",
            className: "primary tb-note-continue",
            onClick: onThanks,
          },
          "Thanks",
        ),
      ),
    );
  }
  function GalleryScreen({ onOpen, save }) {
    return element(
      "div",
      { className: "tb-stack" },
      element("p", { className: "tb-kicker" }, "SIX SLOTS"),
      element("h1", null, "Pick a cartridge"),
      element(
        "p",
        { className: "tb-copy" },
        "Six original games. Free coins. Personal bests.",
      ),
      CARTRIDGES.map((game, index) =>
        element(
          "button",
          {
            key: game.id,
            type: "button",
            className: "tb-cart",
            "data-cart": game.id,
            onClick: () => onOpen(game.id),
          },
          element(
            "span",
            { className: "tb-sticker" },
            element(Pixel, { id: game.artwork, scale: 2, label: "" }),
          ),
          element(
            "span",
            { className: "tb-cart-copy" },
            element("span", { className: "tb-kicker" }, "0", index + 1),
            element("strong", null, game.title),
            element(
              "span",
              { className: "tb-kicker" },
              "BEST " +
                String(save.scores[game.id]?.best || 0).padStart(6, "0"),
            ),
          ),
        ),
      ),
    );
  }
  function InfoScreen({ game, bypass, onBack, onPreview, onPlay, save }) {
    if (!game) return element("p", null, "Missing slot.");
    return element(
      "div",
      { className: "tb-stack" },
      element(
        "button",
        { type: "button", className: "ghost", onClick: onBack },
        "Back",
      ),
      element(
        "div",
        { className: "tb-center", style: { minHeight: 0 } },
        element(
          "span",
          { className: "tb-sticker" },
          element(Pixel, { id: game.artwork, scale: 4, label: game.title }),
        ),
      ),
      element("h1", null, game.title),
      element("p", { className: "tb-copy" }, game.tagline),
      element("span", { className: "tb-chip" }, "Ready \u00B7 v", game.version),
      element("p", { className: "tb-copy" }, game.description),
      element(
        "p",
        { className: "tb-note" },
        bypass
          ? "Free play. Coin door bypassed."
          : "One complimentary credit per run. More coins are always free.",
      ),
      element(
        "button",
        { type: "button", className: "primary tb-start-game", onClick: onPlay },
        "PLAY · ",
        bypass ? "FREE PLAY" : "1 COIN",
      ),
      element(
        "p",
        { className: "tb-note" },
        "PERSONAL BEST " +
          String(save.scores[game.id]?.best || 0).padStart(6, "0"),
      ),
      element("h2", null, "Controls"),
      element(
        "div",
        null,
        game.controls.map((row) =>
          element(
            "div",
            { className: "tb-kv", key: row.action },
            element("span", null, row.action),
            element("span", null, row.input),
          ),
        ),
      ),
      element("h2", null, "Scoring"),
      element(
        "ul",
        { className: "tb-list" },
        game.scoring.map((line) =>
          element("li", { key: line, className: "tb-copy" }, line),
        ),
      ),
      element("h2", null, "Fang stamps"),
      game.achievements.map((item) =>
        element(
          "div",
          { key: item.id, className: "tb-ach", style: { boxShadow: "none" } },
          element(
            "span",
            { className: "tb-chip seal" },
            save.achievements[item.id] ? "Earned" : "Sealed",
          ),
          element(
            "span",
            { className: "tb-ach-copy" },
            element("strong", null, item.title),
            element("span", { className: "tb-note" }, item.detail),
          ),
        ),
      ),
    );
  }
  function ScoresScreen({ save, onOpen }) {
    const any = CARTRIDGES.some(
      (game) =>
        (save.scores[game.id]?.played ?? 0) > 0 ||
        (save.scores[game.id]?.top.length ?? 0) > 0,
    );
    return element(
      "div",
      { className: "tb-stack" },
      element("p", { className: "tb-kicker" }, "PERSONAL BOARD"),
      element("h1", null, "High scores"),
      !any
        ? element(
            "div",
            { className: "tb-center", style: { minHeight: 180 } },
            element(Pixel, { id: "skull", scale: 3, label: "Innocent skull" }),
            element(
              "p",
              { className: "tb-copy" },
              "No scores yet. Insert a free coin and play.",
            ),
          )
        : null,
      CARTRIDGES.map((game) => {
        const record = save.scores[game.id];
        return element(
          "button",
          {
            key: game.id,
            type: "button",
            className: "tb-score",
            onClick: () => onOpen(game.id),
          },
          element(
            "span",
            { className: "tb-sticker" },
            element(Pixel, { id: game.artwork, scale: 2, label: "" }),
          ),
          element(
            "span",
            { className: "tb-score-copy" },
            element("strong", null, game.title),
            element(
              "span",
              { className: "tb-note" },
              "BEST ",
              record?.best ? String(record.best).padStart(6, "0") : "------",
            ),
            element(
              "span",
              { className: "tb-note" },
              "PLAYED ",
              record?.played ?? 0,
            ),
          ),
        );
      }),
    );
  }
  function ScoreDetail({ game, save, onBack }) {
    if (!game) return element("p", null, "Missing board.");
    const record = save.scores[game.id] ?? {
      best: 0,
      top: [],
      recent: [],
      played: 0,
    };
    const rows = Array.from({ length: 10 }, (_, index) => record.top[index]);
    return element(
      "div",
      { className: "tb-stack" },
      element(
        "button",
        { type: "button", className: "ghost", onClick: onBack },
        "Back",
      ),
      element("h1", null, game.title),
      element(
        "div",
        { className: "tb-board", "aria-label": "Top ten" },
        rows.map((row, index) =>
          element(
            "div",
            { key: index },
            element("span", null, index + 1),
            element("span", null, row?.initials ?? "---"),
            element(
              "span",
              null,
              row ? String(row.score).padStart(6, "0") : "------",
            ),
          ),
        ),
      ),
      element("h2", null, "Recent"),
      record.recent.length === 0
        ? element("p", { className: "tb-note" }, "Nothing recent.")
        : null,
      record.recent.map((row) =>
        element(
          "div",
          { className: "tb-kv", key: `${row.at}-${row.score}` },
          element("span", null, row.initials),
          element("span", null, row.score),
        ),
      ),
    );
  }
  function FangsScreen({ save, marksRevealed, onToggleMarks }) {
    const gameStamps = CARTRIDGES.flatMap((game) => game.achievements);
    const allStamps = [...CABINET_ACHIEVEMENTS, ...gameStamps];
    const open = allStamps.filter((item) => save.achievements[item.id]).length;
    return element(
      "div",
      { className: "tb-stack" },
      element(
        "div",
        { className: "tb-fangs-header" },
        element("p", { className: "tb-kicker" }, "THUNDERFANG"),
        element(
          "button",
          {
            type: "button",
            className: "tb-maker-tab",
            "aria-label": "Cabinet maker’s mark",
            "aria-expanded": String(marksRevealed),
            "aria-controls": "tb-maker-marks",
            onClick: onToggleMarks,
          },
          "✦",
        ),
      ),
      element(
        "ul",
        {
          id: "tb-maker-marks",
          className: "tb-maker-marks",
          "aria-label": "Original cabinet marks",
          hidden: !marksRevealed,
        },
        [
          ["makerFang", "ThunderFang"],
          ["makerBucket", "ThunderBucket"],
          ["makerSkull", "Innocent Skull"],
        ].map(([id, name]) =>
          element(
            "li",
            { key: id },
            element(Pixel, { id, scale: 3 }),
            element("span", null, name),
          ),
        ),
      ),
      element("h1", null, "Stamps ", open, "/", allStamps.length),
      element(
        "p",
        { className: "tb-copy" },
        "Collect cabinet and cartridge stamps. Every stamp is yours to keep.",
      ),
      CABINET_ACHIEVEMENTS.map((item) => {
        const at = save.achievements[item.id];
        return element(
          "article",
          { key: item.id, className: "tb-ach" },
          element(
            "span",
            { className: "tb-sticker" },
            at
              ? element(Pixel, { id: "fang", scale: 2, label: "ThunderFang" })
              : element(Pixel, { id: "skull", scale: 2, label: "Sealed" }),
          ),
          element(
            "span",
            { className: "tb-ach-copy" },
            element("strong", null, item.title),
            element("span", { className: "tb-note" }, item.detail),
            element(
              "span",
              { className: at ? "tb-chip good" : "tb-chip seal" },
              at ? "Stamped" : "Locked",
            ),
          ),
        );
      }),
      element("h2", null, "Game stamps"),
      CARTRIDGES.flatMap((game) =>
        game.achievements.map((item) =>
          element(
            "article",
            { key: item.id, className: "tb-ach" },
            element(
              "span",
              {
                className: save.achievements[item.id]
                  ? "tb-chip good"
                  : "tb-chip seal",
              },
              save.achievements[item.id] ? "Stamped" : "Locked",
            ),
            element(
              "span",
              { className: "tb-ach-copy" },
              element("strong", null, item.title),
              element(
                "span",
                { className: "tb-note" },
                game.title,
                ". ",
                item.detail,
              ),
            ),
          ),
        ),
      ),
    );
  }
  function SettingsScreen(props) {
    const { save } = props;
    return element(
      "div",
      { className: "tb-stack" },
      element("p", { className: "tb-kicker" }, "CABINET"),
      element("h1", null, "Settings"),
      props.notice
        ? element("div", { className: "tb-banner" }, props.notice)
        : null,
      element("h2", null, "Launcher"),
      element(
        "div",
        { className: "tb-grid-2" },
        element(
          "button",
          {
            type: "button",
            className: save.launcher.hand === "left" ? "primary" : "",
            "aria-pressed": String(save.launcher.hand === "left"),
            onClick: () => props.onHand("left"),
          },
          "Bottom left",
        ),
        element(
          "button",
          {
            type: "button",
            className: save.launcher.hand === "right" ? "primary" : "",
            "aria-pressed": String(save.launcher.hand === "right"),
            onClick: () => props.onHand("right"),
          },
          "Bottom right",
        ),
      ),
      element("h2", null, "Theme"),
      element(
        "div",
        { className: "tb-stack" },
        THEMES.map((theme) =>
          element(
            "button",
            {
              key: theme.id,
              type: "button",
              className: save.theme === theme.id ? "primary" : "",
              onClick: () => props.onTheme(theme.id),
            },
            theme.name,
            element("span", { className: "tb-note" }, " \u2014 ", theme.hint),
          ),
        ),
      ),
      element("h2", null, "Sound"),
      element(
        "label",
        { className: "tb-copy", htmlFor: "vol" },
        "Master ",
        Math.round(save.audio.master * 100),
      ),
      element(
        "div",
        { className: "tb-level-meter", "aria-hidden": "true" },
        Array.from({ length: 12 }, (_, index) =>
          element("i", {
            key: index,
            className:
              index < Math.round(save.audio.master * 12) ? "is-lit" : "",
          }),
        ),
      ),
      element("input", {
        id: "vol",
        className: "tb-range",
        type: "range",
        min: 0,
        max: 100,
        value: Math.round(save.audio.master * 100),
        onPointerDown: () => audio.unlock(),
        onInput: (event) =>
          props.onMaster(Number(event.target.value) / 100),
      }),
      element(
        "div",
        { className: "tb-grid-2" },
        element(
          "button",
          {
            type: "button",
            className: save.audio.muted ? "primary" : "",
            onClick: () => props.onAudio({ muted: !save.audio.muted }),
          },
          save.audio.muted ? "Muted" : "Mute",
        ),
        element(
          "button",
          {
            type: "button",
            className: save.audio.ui ? "primary" : "",
            onClick: () => props.onAudio({ ui: !save.audio.ui }),
          },
          "UI ",
          save.audio.ui ? "on" : "off",
        ),
        element(
          "button",
          {
            type: "button",
            className: save.audio.coins ? "primary" : "",
            onClick: () => props.onAudio({ coins: !save.audio.coins }),
          },
          "Coins ",
          save.audio.coins ? "on" : "off",
        ),
        element(
          "button",
          {
            type: "button",
            className: save.audio.events ? "primary" : "",
            onClick: () => props.onAudio({ events: !save.audio.events }),
          },
          "Events ",
          save.audio.events ? "on" : "off",
        ),
      ),
      element(
        "div",
        { className: "tb-grid-2" },
        SOUND_BENCH.map((sound) =>
          element(
            "button",
            {
              key: sound.id,
              type: "button",
              className: "ghost",
              onClick: () => props.onPlay(sound.id),
            },
            sound.label,
          ),
        ),
      ),
      element("h2", null, "Haptics"),
      element(
        "button",
        {
          type: "button",
          className: save.haptics ? "primary" : "",
          onClick: () => props.onHaptics(!save.haptics),
        },
        "Haptics ",
        save.haptics ? "on" : "off",
      ),
      element("p", { className: "tb-note" }, props.hapticText),
      element(
        "div",
        { className: "tb-grid-2" },
        [
          "selection",
          "confirm",
          "coin",
          "warning",
          "achievement",
          "record",
        ].map((kind) =>
          element(
            "button",
            {
              key: kind,
              type: "button",
              className: "ghost",
              onClick: () => props.onPattern(kind),
            },
            kind,
          ),
        ),
      ),
      element("h2", null, "Motion"),
      element(
        "button",
        {
          type: "button",
          className: save.animations ? "primary" : "",
          onClick: () => props.onAnimations(!save.animations),
        },
        "Animations ",
        save.animations ? "on" : "off",
      ),
      element("h2", null, "Coins"),
      element(
        "button",
        {
          type: "button",
          className: save.bypassCoins ? "primary" : "",
          onClick: () => props.onBypass(!save.bypassCoins),
        },
        "Bypass coin door ",
        save.bypassCoins ? "on" : "off",
      ),
      element(
        "p",
        { className: "tb-note" },
        "Coins are complimentary. There is no store and no real currency.",
      ),
      element("h2", null, "Storage"),
      element(
        "div",
        { className: "tb-grid-2" },
        element(
          "button",
          { type: "button", onClick: props.onExport },
          "Export",
        ),
        element(
          "button",
          { type: "button", onClick: props.onImport },
          "Import",
        ),
      ),
      props.quarantine
        ? element(
            "button",
            { type: "button", className: "ghost", onClick: props.onQuarantine },
            "Download quarantined save",
          )
        : null,
      element(
        "button",
        { type: "button", className: "danger", onClick: props.onReset },
        "Reset cabinet",
      ),
      element("h2", null, "About"),
      element(
        "p",
        { className: "tb-copy" },
        "ThunderBucket Arcade 1.0.0. Six original cartridges. Made by JellyFangThunderBucket. EST. 1990.",
      ),
      element(
        "p",
        { className: "tb-note" },
        "Scores and settings stay in this browser. No accounts, ads, analytics, or network calls from the cabinet.",
      ),
      element(
        "p",
        { className: "tb-note" },
        "The iOS app can use the device\u2019s haptic engine. Safari uses the feedback available in the browser.",
      ),
      element(
        "p",
        { className: "tb-note" },
        "Type is Press Start 2P, SIL Open Font License, Cody Boisclair.",
      ),
      element("h2", null, "Cartridge contract"),
      element(
        "p",
        { className: "tb-copy" },
        "A game registers an id, version, title, art, controls, scoring, stamps, and lifecycle: mount, start, pause, resume, stop. The cabinet loads one module at a time and calls stop before the next.",
      ),
    );
  }
  function ResultScreen({ game, screen, best, saveNotice, onPlay, onMenu }) {
    const success = screen.cleared || screen.record;
    const title = screen.cleared
      ? "MISSION COMPLETE"
      : screen.record
        ? "NEW RECORD!"
        : "GAME OVER";
    return element(
      "div",
      { className: "tb-hero tb-result" },
      element(Pixel, {
        id: success ? "fang" : "skull",
        scale: 4,
        label: success ? "ThunderFang" : "Innocent skull",
      }),
      element("h1", null, title),
      screen.cleared && screen.record
        ? element("p", { className: "tb-note" }, "NEW RECORD!")
        : null,
      element("p", { className: "tb-copy" }, game.title),
      element(
        "div",
        { className: "tb-final-score" },
        String(screen.score).padStart(6, "0"),
      ),
      element(
        "p",
        { className: "tb-note" },
        "BEST " + String(best).padStart(6, "0"),
      ),
      element(
        "p",
        { className: "tb-note" },
        saveNotice || "Score saved locally.",
      ),
      element(
        "button",
        { type: "button", className: "primary", onClick: onPlay },
        "PLAY AGAIN",
      ),
      element(
        "button",
        { type: "button", className: "ghost", onClick: onMenu },
        "Back to games",
      ),
    );
  }
  function PauseScreen({ game, master, onMaster, onBack, onQuit }) {
    return element(
      "div",
      { className: "tb-stack" },
      element(
        "div",
        { className: "tb-banner" },
        "Interface preview. No game is running.",
      ),
      element("h1", null, "Paused"),
      element("p", { className: "tb-copy" }, game?.title ?? "Cartridge"),
      element(
        "button",
        { type: "button", className: "primary", onClick: onBack },
        "Resume",
      ),
      element(
        "button",
        { type: "button", disabled: true },
        "Restart \u2014 no cartridge",
      ),
      element("button", { type: "button", onClick: onQuit }, "Quit to games"),
      element(
        "label",
        { className: "tb-copy", htmlFor: "pause-vol" },
        "Volume ",
        Math.round(master * 100),
      ),
      element("input", {
        id: "pause-vol",
        className: "tb-range",
        type: "range",
        min: 0,
        max: 100,
        value: Math.round(master * 100),
        onPointerDown: () => audio.unlock(),
        onInput: (event) => onMaster(Number(event.target.value) / 100),
      }),
    );
  }
  function OverScreen({ game, onBack, onMenu }) {
    return element(
      "div",
      { className: "tb-hero" },
      element(Pixel, { id: "skull", scale: 4, label: "Innocent skull" }),
      element("h1", null, "Game over"),
      element("p", { className: "tb-copy" }, game?.title ?? "Cartridge"),
      element(
        "p",
        { className: "tb-note" },
        "No run. No score. The skull is just greeting you.",
      ),
      element(
        "div",
        { className: "tb-actions" },
        element(
          "button",
          { type: "button", disabled: true },
          "Retry \u2014 not installed",
        ),
        element(
          "button",
          { type: "button", className: "primary", onClick: onMenu },
          "Menu",
        ),
        element(
          "button",
          { type: "button", className: "ghost", onClick: onBack },
          "Back",
        ),
      ),
    );
  }
  function RecordScreen({
    game,
    initials,
    haptics,
    cursor,
    stamped,
    setCursor,
    setStamped,
    onInitials,
    onBack,
  }) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    function setChar(char) {
      const chars = initials.split("");
      chars[cursor] = char;
      onInitials(chars.join(""));
      setCursor((value) => Math.min(2, value + 1));
      audio.play("press");
    }
    return element(
      "div",
      { className: "tb-stack" },
      element(
        "div",
        { className: "tb-banner" },
        "Specimen. Stamping does not write a score.",
      ),
      element(
        "div",
        { className: "tb-center", style: { minHeight: 0 } },
        element(Pixel, { id: "fang", scale: 3, label: "ThunderFang" }),
      ),
      element("h1", null, "Personal record"),
      element(
        "p",
        { className: "tb-copy" },
        game?.title ?? "Cartridge",
        " \u00B7 score ------",
      ),
      element(
        "div",
        { className: "tb-letters", "aria-label": "Initials" },
        initials.split("").map((char, index) =>
          element(
            "button",
            {
              key: index,
              type: "button",
              className: cursor === index ? "on" : "",
              onClick: () => setCursor(index),
            },
            char,
          ),
        ),
      ),
      element(
        "div",
        { className: "tb-keys" },
        letters
          .split("")
          .map((char) =>
            element(
              "button",
              { key: char, type: "button", onClick: () => setChar(char) },
              char,
            ),
          ),
        element(
          "button",
          {
            type: "button",
            onClick: () => {
              const chars = initials.split("");
              chars[cursor] = "A";
              onInitials(chars.join(""));
              setCursor((value) => Math.max(0, value - 1));
            },
          },
          "DEL",
        ),
      ),
      element(
        "button",
        {
          type: "button",
          className: "primary",
          onClick: () => {
            audio.play("record");
            pulse("record", haptics);
            setStamped(true);
          },
        },
        "Stamp preview",
      ),
      stamped
        ? element(
            "p",
            { className: "tb-note" },
            "Preview stamped. The board was not touched.",
          )
        : null,
      element(
        "button",
        { type: "button", className: "ghost", onClick: onBack },
        "Back",
      ),
    );
  }
  function MissingScreen({ game, onBack }) {
    return element(
      "div",
      { className: "tb-hero tb-slot-result" },
      element(
        "div",
        { className: "tb-pin-reader", "aria-hidden": "true" },
        element(Pixel, { id: "attendant", scale: 3, label: "" }),
        element(
          "div",
          { className: "tb-pin-row" },
          Array.from({ length: 8 }, (_, index) => element("i", { key: index })),
        ),
        element("span", { className: "tb-pin-scan" }),
      ),
      element("h1", { tabindex: -1 }, "Not installed"),
      element(
        "p",
        { className: "tb-copy" },
        game?.title ?? "That slot",
        " is registered and empty.",
      ),
      element(
        "button",
        { type: "button", className: "primary", onClick: onBack },
        "Back to the slot",
      ),
    );
  }

  const SPARK_ORDER = [7, 4, 11, 6, 9, 2, 12, 13, 5, 1, 10, 3, 14, 8, 0];

  function HopperWindow({ tick, count, drop }) {
    return element(
      "div",
      { className: "tb-slot", "aria-hidden": "true" },
      element("div", { className: "tb-slot-mouth" }),
      element(
        "div",
        { key: tick, className: "tb-hopper-event" },
        Array.from({ length: drop }, (_, index) =>
          element(
            "span",
            {
              key: index,
              className: "tb-coin-fall",
              style: {
                animationDelay: `${index * 48}ms`,
                marginLeft: `${(index - (drop - 1) / 2) * 14}px`,
              },
            },
            element(Pixel, { id: "coin", scale: 2, label: "" }),
          ),
        ),
      ),
      element(
        "div",
        { className: "tb-hopper-sparks" },
        SPARK_ORDER.map((order) =>
          element("i", {
            key: order,
            className: order < count ? "is-lit" : "",
          }),
        ),
      ),
      element(
        "span",
        { className: "tb-hopper-attendant" },
        element(Pixel, { id: "attendant", scale: 2, label: "" }),
      ),
    );
  }

  function CoinSheet({
    credits,
    bypass,
    hopper,
    onInsert,
    onDispense,
    onBypass,
    onClose,
  }) {
    return element(
      "div",
      {
        className: "tb-sheet",
        role: "dialog",
        "aria-labelledby": "tb-coin-title",
      },
      element(
        "header",
        { className: "tb-coin-header" },
        element("h2", { id: "tb-coin-title" }, "Coin door"),
        element(
          "output",
          { className: "tb-hopper-count", "aria-label": "Credits" },
          pad(credits),
        ),
      ),
      element(HopperWindow, hopper),
      element("p", { className: "tb-copy" }, "Complimentary. Always."),
      element(
        "div",
        { className: "tb-grid-2" },
        element(
          "button",
          { type: "button", className: "primary", onClick: onInsert },
          "Insert coin",
        ),
        element(
          "button",
          { type: "button", className: "warm", onClick: onDispense },
          "Dispense 5",
        ),
      ),
      element(
        "div",
        { className: "tb-grid-2" },
        element(
          "button",
          {
            type: "button",
            className: bypass ? "primary" : "ghost",
            onClick: () => onBypass(!bypass),
          },
          "Bypass ",
          bypass ? "on" : "off",
        ),
        element(
          "button",
          { type: "button", className: "ghost", onClick: onClose },
          "Close door",
        ),
      ),
    );
  }
  function Pixel({ id, scale = 2, label }) {
    const art = ART[id];
    const height = art.length;
    const width = art[0]?.length ?? 0;
    const rects = [];
    for (let y = 0; y < height; y++) {
      const row = art[y] ?? "";
      for (let x = 0; x < row.length; x++) {
        const fill = SWATCH[row[x] ?? ""];
        if (!fill) continue;
        rects.push({ x, y, fill });
      }
    }
    const decorative = !label;
    return element(
      "svg",
      {
        className: "tb-pixel",
        viewBox: `0 0 ${width} ${height}`,
        width: width * scale,
        height: height * scale,
        role: decorative ? undefined : "img",
        "aria-label": decorative ? undefined : label,
        "aria-hidden": decorative ? true : undefined,
        "shape-rendering": "crispEdges",
        "data-sprite": JSON.stringify([id, scale, label]),
      },
      rects.map((rect) =>
        element("rect", {
          key: `${rect.x}-${rect.y}`,
          x: rect.x,
          y: rect.y,
          width: 1,
          height: 1,
          fill: rect.fill,
        }),
      ),
    );
  }

  mountCabinet();
})();
