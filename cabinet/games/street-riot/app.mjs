import { FIGHTERS, STAGES, BUTTON as B, byId } from "./fighters.mjs";
import { match, step, TICK, resetTraining } from "./combat.mjs";
import { createAI, think, dummy, DIFFICULTIES } from "./ai.mjs";
import { sound } from "./audio.mjs";
import { attachInput } from "./input.mjs";
import { renderer, portrait, backdrop } from "./render.mjs";
import { drawSprite, releaseSprites } from "./sprites.mjs";
import {
  readSave,
  saveGame,
  campaign,
  awardVictory,
  recorder,
  playback,
} from "./progress.mjs";

const styleURL = new URL("./street-riot.css", import.meta.url).href;
const lineup = ["arcade", "versus", "training", "survival", "guide", "options"];
const modes = {
  arcade: "Arcade",
  versus: "Versus",
  training: "Training",
  survival: "Survival",
  guide: "Fighter Guide",
  options: "Options",
  replay: "Last Replay",
};
const buttonNames = {
  light: "Light",
  medium: "Medium",
  heavy: "Heavy",
  special: "Special",
  super: "Super",
  guard: "Guard",
};
const commandText = {
  light: "Light",
  medium: "Medium",
  heavy: "Heavy",
  lowLight: "Down + Light",
  lowMedium: "Down + Medium",
  lowHeavy: "Down + Heavy",
  airLight: "Air + Light",
  airMedium: "Air + Medium",
  airHeavy: "Air + Heavy",
  throw: "Light + Medium",
  special: "Special",
  forward: "Forward + Special",
  motion: "↓ ↘ → + Special",
  stance: "Down + Special",
  super: "Super • full meter",
};
const keyLabel = (code) =>
  code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace(/^Numpad/, "Num ")
    .replace(/^Arrow/, "");
const allActions = Object.keys(B);
const optionLabels = {
  music: "Music",
  effectsVolume: "Effects audio",
  announcer: "Announcer",
  effects: "Combat effects",
  visibility: "Text size",
  size: "Touch size",
  opacity: "Touch opacity",
  sensitivity: "Stick dead zone",
  touchSide: "Touch edge inset",
  touchBottom: "Touch bottom inset",
  deadzone: "Controller dead zone",
  motion: "Reduce motion",
  shake: "Screen shake",
  flashes: "Screen flashes",
  contrast: "High-contrast effects",
  leftHand: "Left-handed controls",
  simplified: "Simplified charge inputs",
};
const options = {
  music: [0, 1, 0.05],
  effectsVolume: [0, 1, 0.05],
  announcer: [0, 1, 0.05],
  effects: [0, 1, 0.05],
  visibility: [0.8, 1.35, 0.05],
  size: [0.75, 1.35, 0.05],
  opacity: [0.25, 1, 0.05],
  sensitivity: [0.12, 0.54, 0.01],
  touchSide: [0, 32, 2],
  touchBottom: [0, 30, 2],
  deadzone: [0.1, 0.7, 0.01],
};
const audioFor = ["music", "effectsVolume", "announcer"];
function menuButton(text, action, value = "", cls = "") {
  return (
    '<button type="button" class="sr-button ' +
    cls +
    '" data-action="' +
    action +
    '" data-value="' +
    value +
    '">' +
    text +
    "</button>"
  );
}
function sectionHeader(kicker, title, link = "Menu") {
  return (
    '<header class="sr-section-head"><div><p class="sr-eyebrow">' +
    kicker +
    "</p><h1>" +
    title +
    "</h1></div>" +
    menuButton(link, "back", "", "sr-bare") +
    "</header>"
  );
}
function selected(list, value) {
  return list
    .map(
      ([v, name]) =>
        '<option value="' +
        v +
        '"' +
        (String(value) === String(v) ? " selected" : "") +
        ">" +
        name +
        "</option>",
    )
    .join("");
}
function chooseAttr(p, value) {
  return p === value ? "true" : "false";
}
function docStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createStreetRiot(ctx) {
  const storage = docStorage();
  const session = readSave(storage);
  const data = session.data,
    prefs = data.prefs;
  const mix = Object.create(prefs);
  for (const channel of audioFor)
    Object.defineProperty(mix, channel, {
      get: () => (ctx.audio?.prefs?.muted ? 0 : prefs[channel]),
    });
  const audio = sound(mix);
  const osMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const visuals = Object.create(prefs);
  Object.defineProperty(visuals, "motion", {
    get: () => prefs.motion || osMotion.matches || ctx.reducedMotion,
  });
  const life = new AbortController();
  let host,
    root,
    input,
    observer,
    paused = false,
    stopped = false,
    started = false;
  let screen = "title",
    mode = "arcade",
    prevScreen = "menu",
    waitingKey = null,
    raf = 0,
    wakeTimer = 0,
    last = 0,
    accum = 0;
  let pick = ["cody", "rook"],
    palette = [0, 0],
    target = 0,
    stageIndex = 0,
    local = true,
    controllers = 0;
  let previewFrame = 0,
    menuTime = 0,
    matchState = null,
    display = null,
    cpu = null,
    log = null,
    replay = null;
  let campaignRun = null,
    survival = null,
    outcome = null,
    score = 0,
    cleared = false,
    debug = false;
  let fightDOM = null,
    savedNotice = "",
    demo = null,
    demoMove = "motion";
  const training = {
    motion: "stand",
    guard: "off",
    meter: true,
    counter: false,
  };
  function persist() {
    savedNotice = saveGame(storage, session)
      ? ""
      : "Local records are unavailable in this browser profile.";
  }
  function addScore(n) {
    score = Math.min(99999999, Math.max(score, n));
    ctx.scoring?.checkpoint?.(score);
  }
  function isUnlocked(f) {
    return !f.unlock || data.unlocks.includes(f.unlock);
  }
  function css() {
    root.style.setProperty("--sr-touch-size", String(prefs.size));
    root.style.setProperty("--sr-opacity", String(prefs.opacity));
    root.style.setProperty("--sr-side", prefs.touchSide + "px");
    root.style.setProperty("--sr-bottom", prefs.touchBottom + "px");
    root.style.setProperty("--sr-type", String(prefs.visibility));
    root.dataset.hand = prefs.leftHand ? "left" : "right";
    root.dataset.still = String(visuals.motion);
  }
  function applySettings(name, value) {
    prefs[name] = value;
    if (audioFor.includes(name)) audio.update();
    css();
    persist();
  }
  function show(next) {
    input?.clear();
    screen = next;
    root.dataset.srScreen = next;
    paused = false;
    waitingKey = null;
    last = 0;
    accum = 0;
    if (next !== "fight") audio.song("menu");
    drawScreen();
    if (!next.match(/title|fight/))
      root.querySelector("h1")?.setAttribute("tabindex", "-1");
    if (next !== "fight")
      root.querySelector("h1")?.focus({ preventScroll: true });
  }
  function records() {
    const n = Object.keys(data.completions).length;
    return (
      '<div class="sr-records"><span>ARCADE CLEARS <b>' +
      n +
      "</b></span><span>SURVIVAL BEST <b>" +
      data.survival.wins +
      "</b></span></div>"
    );
  }
  function title() {
    return (
      '<section class="sr-title" style="--sr-art:url(' +
      backdrop("foundry") +
      ')">' +
      '<div class="sr-title-copy"><p class="sr-eyebrow">THUNDERBUCKET ARCADE</p><h1>STREET<span>RIOT</span></h1>' +
      "<p>Eight fighters. Six arenas. One way out.</p>" +
      menuButton("Start", "menu", "", "sr-primary") +
      "</div>" +
      "<footer>UNDERGROUND FIGHT CIRCUIT <span>LOCAL PLAY</span></footer></section>"
    );
  }
  function menu() {
    return (
      '<section class="sr-page sr-lobby" style="--sr-art:url(' +
      backdrop("underground") +
      ')">' +
      sectionHeader(
        "UNDERGROUND FIGHT CIRCUIT",
        "Street Riot",
        "Cabinet",
      ).replace('data-action="back"', 'data-action="exit"') +
      '<div class="sr-menu-grid">' +
      lineup
        .map((key) =>
          menuButton(
            modes[key],
            "mode",
            key,
            key === "arcade" ? "sr-primary" : "",
          ),
        )
        .join("") +
      (data.replay ? menuButton(modes.replay, "replay") : "") +
      menuButton("Return to ThunderBucket", "exit", "", "sr-bare") +
      "</div>" +
      records() +
      (savedNotice ? '<p class="sr-small">' + savedNotice + "</p>" : "") +
      "</section>"
    );
  }
  function card(f, i) {
    const own = isUnlocked(f),
      p1 = pick[0] === f.id,
      p2 = pick[1] === f.id;
    return (
      '<button type="button" data-action="fighter" data-value="' +
      f.id +
      '" class="sr-card' +
      (own ? "" : " sr-locked") +
      '" aria-pressed="' +
      chooseAttr(pick[target], f.id) +
      '" aria-label="' +
      f.name +
      (own ? "" : ", locked") +
      '">' +
      '<img alt="" src="' +
      portrait(f.id) +
      '"><span>' +
      f.name +
      "</span>" +
      (p1 ? '<b class="sr-p1">P1</b>' : "") +
      (p2 && mode !== "guide"
        ? '<b class="sr-p2">' +
          (mode === "versus" && local ? "P2" : "CPU") +
          "</b>"
        : "") +
      (!own ? "<small>LOCKED</small>" : "") +
      "</button>"
    );
  }
  function selection() {
    const f = byId[pick[target]],
      stage = STAGES[stageIndex];
    const button =
      mode === "guide"
        ? menuButton("Open move list", "moves", "", "sr-primary")
        : menuButton(
            mode === "training"
              ? "Enter training"
              : mode === "arcade"
                ? "Enter the circuit"
                : "Start match",
            "fight",
            "",
            "sr-primary",
          );
    const players =
      mode === "versus" || mode === "training"
        ? '<div class="sr-tabs">' +
          menuButton(
            target === 0 ? "P1 • Selecting" : "Select P1",
            "target",
            "0",
            target === 0 ? "sr-selected" : "",
          ) +
          menuButton(
            target === 1 ? "Opponent • Selecting" : "Select opponent",
            "target",
            "1",
            target === 1 ? "sr-selected" : "",
          ) +
          (mode === "versus"
            ? menuButton(local ? "Opponent • Local" : "Opponent • CPU", "local")
            : "") +
          "</div>"
        : "";
    const changedMode = mode !== "guide";
    return (
      '<section class="sr-page sr-select">' +
      sectionHeader(
        modes[mode].toUpperCase(),
        mode === "guide" ? "Fighter Guide" : "Choose your fighter",
      ) +
      players +
      '<div class="sr-select-grid"><div class="sr-grid">' +
      FIGHTERS.map(card).join("") +
      "</div>" +
      '<div class="sr-fighter-detail" style="--sr-cast:' +
      f.color +
      '"><img alt="" src="' +
      portrait(f.id) +
      '"><canvas data-sr-preview width="144" height="116" aria-label="Animated fighter preview"></canvas>' +
      '<div><p class="sr-eyebrow">' +
      f.origin +
      "</p><h2>" +
      f.name +
      '</h2><p class="sr-archetype">' +
      f.title +
      "</p>" +
      '<p class="sr-fighter-stats">VITALITY <b>' +
      f.health +
      "</b> · SPEED <b>" +
      f.walk.toFixed(2) +
      "</b></p><p>" +
      f.bonus +
      "</p></div></div></div>" +
      '<footer class="sr-select-actions">' +
      (changedMode
        ? '<label>Stage<select name="stage" aria-label="Stage">' +
          selected(
            STAGES.map((s, i) => [i, s.name]),
            stageIndex,
          ) +
          "</select></label>"
        : "") +
      menuButton("Palette " + (palette[target] + 1), "palette", "", "sr-bare") +
      button +
      "</footer>" +
      (mode === "arcade"
        ? '<p class="sr-small">' +
          stage.name +
          " opens the circuit. Clear Arcade to unlock Codex and The Founder.</p>"
        : "") +
      "</section>"
    );
  }
  function frameGuide(f, inline = false) {
    return (
      '<table class="sr-frames"><caption>Moves and frame data</caption><thead><tr><th>Move</th><th>Command</th><th>Start / Active / Recover</th><th>Hit</th><th>Damage</th></tr></thead><tbody>' +
      Object.entries(f.moves)
        .map(
          ([id, m]) =>
            '<tr><th scope="row">' +
            (inline ? menuButton(m.name, "demo", id, "sr-bare") : m.name) +
            "</th><td>" +
            (m.motion === "charge"
              ? "Hold Back, Forward + Special"
              : commandText[id]) +
            (id === "motion" && prefs.simplified ? " or Guard + Special" : "") +
            "</td>" +
            "<td>" +
            m.startup +
            " / " +
            m.active +
            " / " +
            m.recovery +
            "</td><td>" +
            m.level +
            "</td><td>" +
            m.damage +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table>"
    );
  }
  function guide() {
    const f = byId[pick[0]];
    return (
      '<section class="sr-page sr-guide">' +
      sectionHeader(f.title, f.name, "Roster") +
      "<p>" +
      f.bonus +
      "</p><p><strong>Start here</strong> · Light → Medium → Special. Cancel a connected attack during its impact freeze. Super cancels work with full meter.</p>" +
      frameGuide(f) +
      "</section>"
    );
  }
  function checkbox(name) {
    return (
      '<label class="sr-check"><input type="checkbox" name="' +
      name +
      '" ' +
      (prefs[name] ? "checked" : "") +
      ">" +
      optionLabels[name] +
      "</label>"
    );
  }
  function slider(name) {
    const [min, max, step] = options[name];
    return (
      '<label class="sr-setting">' +
      optionLabels[name] +
      '<input type="range" name="' +
      name +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      prefs[name] +
      '"></label>'
    );
  }
  function settingsPanel() {
    return (
      '<section class="sr-page sr-options">' +
      sectionHeader("CABINET SETUP", "Options") +
      '<div class="sr-options-grid"><fieldset><legend>Audio</legend>' +
      audioFor.map(slider).join("") +
      "</fieldset>" +
      "<fieldset><legend>Visuals</legend>" +
      ["effects", "visibility"].map(slider).join("") +
      ["motion", "shake", "flashes", "contrast"].map(checkbox).join("") +
      "</fieldset>" +
      "<fieldset><legend>Touch</legend>" +
      ["size", "opacity", "sensitivity", "touchSide", "touchBottom"]
        .map(slider)
        .join("") +
      ["leftHand", "simplified"].map(checkbox).join("") +
      "</fieldset>" +
      '<fieldset><legend>Match setup</legend><label>CPU difficulty<select name="difficulty">' +
      selected(
        DIFFICULTIES.map((v, i) => [i, v]),
        prefs.difficulty,
      ) +
      "</select></label>" +
      slider("deadzone") +
      '<p class="sr-small">Controllers detected · ' +
      controllers +
      "</p>" +
      menuButton("Remap controls", "remap") +
      "</fieldset></div></section>"
    );
  }
  function remap() {
    return (
      '<section class="sr-page sr-remap">' +
      sectionHeader("CONTROLS", "Remap controls", "Options") +
      "<p data-bind-message>Choose an action to remap it. Keyboard and controller can be mixed in local Versus.</p>" +
      '<div class="sr-options-grid">' +
      prefs.bindings
        .map(
          (binding, i) =>
            "<fieldset><legend>Player " +
            (i + 1) +
            '</legend><div class="sr-remap-grid">' +
            allActions
              .map((id) =>
                menuButton(
                  id + " <kbd>" + keyLabel(binding[id]) + "</kbd>",
                  "bind",
                  i + "-" + id,
                ),
              )
              .join("") +
            "</div></fieldset>",
        )
        .join("") +
      '<fieldset><legend>Controller</legend><div class="sr-remap-grid">' +
      Object.entries(prefs.pad)
        .map(
          ([id, value]) =>
            "<label>" +
            id +
            '<select name="pad-' +
            id +
            '" aria-label="Controller ' +
            id +
            '">' +
            selected(
              Array.from({ length: 32 }, (_, i) => [i, "Button " + i]),
              value,
            ) +
            "</select></label>",
        )
        .join("") +
      '</div><p class="sr-small">Move with the left stick or D-pad. Start pauses.</p></fieldset></div></section>'
    );
  }
  function briefing() {
    let h, desc, kicker;
    if (mode === "arcade") {
      const bout = campaignRun.route[campaignRun.index];
      h = byId[bout.opponent].name;
      kicker =
        (bout.boss ? "FINAL" : "MATCH " + (campaignRun.index + 1)) +
        " / " +
        STAGES.find((x) => x.id === bout.stage).name.toUpperCase();
      desc =
        campaignRun.index === 0
          ? byId[pick[0]].intro
          : bout.rival
            ? "“" + byId[bout.opponent].win + "”"
            : byId[bout.opponent].intro;
      return (
        '<section class="sr-page sr-brief" style="--sr-art:url(' +
        backdrop(bout.stage) +
        ')">' +
        sectionHeader(kicker, h) +
        '<img alt="" src="' +
        portrait(bout.opponent) +
        '"><p>' +
        desc +
        "</p>" +
        menuButton("Ready", "begin", "", "sr-primary") +
        "</section>"
      );
    }
    return "";
  }
  function matchOver() {
    const f = byId[pick[0]],
      success = outcome.win;
    const heading = outcome.clear
      ? "Circuit champion"
      : success
        ? "You win"
        : "Continue?";
    const content = outcome.clear
      ? f.ending
      : success
        ? "“" + f.win + "”"
        : "The next round is still yours to earn.";
    const stats =
      mode === "survival"
        ? '<div class="sr-records"><span>DEFEATED <b>' +
          survival.wins +
          "</b></span><span>TOP COMBO <b>" +
          survival.combo +
          "</b></span><span>DAMAGE <b>" +
          survival.damage +
          "</b></span><span>TIME <b>" +
          Math.floor(survival.ticks / 60) +
          "s</b></span></div>"
        : '<div class="sr-records"><span>ROUNDS <b>' +
          outcome.wins.join("–") +
          "</b></span><span>BEST COMBO <b>" +
          outcome.combo +
          "</b></span></div>";
    const again = outcome.clear
      ? ""
      : menuButton(
          success && (mode === "arcade" || mode === "survival")
            ? "Next match"
            : "Rematch",
          "again",
          "",
          "sr-primary",
        );
    return (
      '<section class="sr-page sr-brief" style="--sr-art:url(' +
      backdrop(outcome.stage) +
      ')">' +
      sectionHeader(modes[mode] ?? "MATCH", heading) +
      '<img alt="" src="' +
      portrait(outcome.winner) +
      '"><p>' +
      content +
      "</p>" +
      stats +
      (outcome.clear
        ? '<p class="sr-small">Codex, The Founder, and ' +
          f.name +
          "’s alternate palette unlocked.</p>"
        : "") +
      '<div class="sr-buttons">' +
      again +
      menuButton("Main menu", "menu") +
      (data.replay ? menuButton("Watch replay", "replay") : "") +
      "</div></section>"
    );
  }

  function drawScreen() {
    css();
    switch (screen) {
      case "title":
        root.innerHTML = title();
        break;
      case "menu":
        root.innerHTML = menu();
        break;
      case "select":
        root.innerHTML = selection();
        break;
      case "guide":
        root.innerHTML = guide();
        break;
      case "options":
        root.innerHTML = settingsPanel();
        break;
      case "remap":
        root.innerHTML = remap();
        break;
      case "brief":
        root.innerHTML = briefing();
        break;
      case "result":
        root.innerHTML = matchOver();
        break;
      case "fight":
        buildFight();
        break;
    }
    previewFrame = 0;
  }
  function selectMode(next) {
    audio.play("select");
    if (next === "options") {
      prevScreen = "menu";
      show("options");
      return;
    }
    mode = next;
    target = 0;
    campaignRun = null;
    survival = null;
    show("select");
    audio.say("choose");
  }
  function confirmSelection() {
    if (mode === "arcade") {
      campaignRun = {
        route: campaign(byId[pick[0]], stageIndex),
        index: 0,
        score: 0,
      };
      show("brief");
      return;
    }
    if (mode === "survival")
      survival = {
        wins: 0,
        combo: 0,
        damage: 0,
        ticks: 0,
        hp: byId[pick[0]].health,
      };
    begin();
  }
  function survivalOpponent() {
    const available = FIGHTERS.filter((f) => f.id !== pick[0]);
    const index =
      (survival.wins + FIGHTERS.findIndex((f) => f.id === pick[0]) * 3) %
      available.length;
    return available[index].id;
  }
  function begin(savedReplay = null) {
    let stage = STAGES[stageIndex].id,
      p2 = pick[1],
      difficulty = prefs.difficulty;
    let inputMode = mode;
    if (mode === "arcade") {
      const entry = campaignRun.route[campaignRun.index];
      stage = entry.stage;
      p2 = entry.opponent;
      difficulty = Math.min(
        4,
        Math.max(
          prefs.difficulty,
          Math.floor(campaignRun.index / 2) + (entry.boss ? 2 : 0),
        ),
      );
    }
    if (mode === "survival") {
      p2 = survivalOpponent();
      stage = STAGES[(stageIndex + survival.wins) % STAGES.length].id;
      difficulty = Math.min(
        4,
        prefs.difficulty + Math.floor(survival.wins / 2),
      );
    }
    if (p2 === pick[0] && palette[0] === palette[1])
      palette[1] = 1 - palette[0];
    const config = savedReplay?.config ?? {
      p1: pick[0],
      p2,
      stage,
      colors: [...palette],
      seed: (Date.now() ^ 0x9e3779b9) >>> 0 || 39991,
      mode: inputMode,
      rounds: inputMode === "survival" ? 1 : 2,
      intro: inputMode === "training" ? 0 : 104,
      simplified: prefs.simplified,
      startHP: survival?.hp ?? null,
      startMeter: mode === "training" && training.meter ? 100 : 0,
      training: { meter: training.meter, counter: training.counter },
    };
    if (config.mode !== "training")
      config.training = { meter: false, counter: false };
    matchState = match(config);
    replay = savedReplay ? playback(savedReplay) : null;
    log = !savedReplay && inputMode !== "training" ? recorder(config) : null;
    cpu =
      inputMode === "arcade" ||
      inputMode === "survival" ||
      (inputMode === "versus" && !local)
        ? createAI(difficulty, config.seed)
        : null;
    demo = null;
    if (mode === "training") resetTraining(matchState);
    show("fight");
    audio.song(config.stage);
    audio.play("entrance");
    sendEvents(matchState.events);
  }
  function hudFighter(f, i) {
    const face = '<img alt="" src="' + portrait(f.def.id) + '">';
    return (
      '<div class="sr-hud-fighter sr-hud-' +
      i +
      '">' +
      face +
      '<div><div class="sr-hud-name"><b>' +
      f.def.name +
      '</b><span></span></div><div class="sr-health"><i></i></div>' +
      '<div class="sr-meter"><i></i></div><div class="sr-hud-detail"><span class="sr-rounds">◆ ◆</span><span class="sr-combo"></span></div></div></div>'
    );
  }
  function buildFight() {
    const s = matchState;
    const stage = STAGES.find((item) => item.id === s.settings.stage);
    const trainingTools =
      mode === "training" ? menuButton("Training", "train", "", "sr-bare") : "";
    root.innerHTML =
      '<section class="sr-fight" aria-label="Street Riot match"><div class="sr-match-top"><span>STREET RIOT</span><small>' +
      stage.name.toUpperCase() +
      "</small><div>" +
      trainingTools +
      menuButton("Pause", "pause", "", "sr-bare") +
      menuButton("Fullscreen", "fullscreen", "", "sr-bare sr-full") +
      "</div></div>" +
      '<div class="sr-arena"><canvas class="sr-world" tabindex="0" aria-label="Fight view"></canvas><div class="sr-hud">' +
      hudFighter(s.fighters[0], 0) +
      '<div class="sr-time" aria-label="Round timer">99</div>' +
      hudFighter(s.fighters[1], 1) +
      "</div></div>" +
      '<div class="sr-touch" aria-label="Touch controls"><button type="button" class="sr-stick" aria-label="Direction pad"><i aria-hidden="true"></i>' +
      '<span class="sr-north">▲</span><span class="sr-west">◀</span><span class="sr-east">▶</span><span class="sr-south">▼</span></button>' +
      '<div class="sr-actions">' +
      Object.entries(buttonNames)
        .map(
          ([id, name]) =>
            '<button type="button" data-sr-button="' +
            id +
            '" aria-label="' +
            name +
            '">' +
            name +
            "</button>",
        )
        .join("") +
      '</div></div><div class="sr-match-footer"><span data-controller-status>LOCAL PLAY</span><span>' +
      (mode === "training"
        ? "Train for spacing, timing, and clean inputs"
        : mode === "replay"
          ? "RECORDED INPUT PLAYBACK"
          : "Hold Guard · Down + Guard blocks low") +
      "</span></div>" +
      '<aside class="sr-fight-overlay" hidden></aside></section>';
    const field = root.querySelector(".sr-world");
    display = renderer(field, stage, visuals);
    fightDOM = {
      overlay: root.querySelector(".sr-fight-overlay"),
      time: root.querySelector(".sr-time"),
      fighters: [...root.querySelectorAll(".sr-hud-fighter")].map((el) => ({
        hp: el.querySelector(".sr-health i"),
        meter: el.querySelector(".sr-meter i"),
        rounds: el.querySelector(".sr-rounds"),
        combo: el.querySelector(".sr-combo"),
        name: el.querySelector(".sr-hud-name span"),
        last: {},
      })),
    };
    updateHUD();
    display.draw(s, 1, debug, cpu);
  }
  function updateHUD() {
    const s = matchState;
    const time =
      mode === "training"
        ? "∞"
        : String(Math.ceil(s.timer / 60)).padStart(2, "0");
    if (fightDOM.time.textContent !== time) fightDOM.time.textContent = time;
    for (const [i, f] of s.fighters.entries()) {
      const h = fightDOM.fighters[i];
      const showCombo =
        f.combo > 1
          ? f.combo + " HITS · " + f.comboDamage
          : mode === "training" && i === 0
            ? "ADV " + (f.lastAdvantage >= 0 ? "+" : "") + f.lastAdvantage
            : "";
      const tag = f.heat ? "HEAT " + f.heat : f.meter === 100 ? "SUPER" : "";
      if (h.last.hp !== f.hp)
        h.hp.style.transform =
          "scaleX(" + Math.max(0, f.hp / f.def.health) + ")";
      if (h.last.meter !== f.meter)
        h.meter.style.transform = "scaleX(" + f.meter / 100 + ")";
      if (h.last.wins !== s.wins[i])
        h.rounds.textContent =
          "◆".repeat(s.wins[i]) +
          "◇".repeat(Math.max(0, s.settings.rounds - s.wins[i]));
      if (h.last.combo !== showCombo) h.combo.textContent = showCombo;
      if (h.last.tag !== tag) h.name.textContent = tag;
      h.last = {
        hp: f.hp,
        meter: f.meter,
        wins: s.wins[i],
        combo: showCombo,
        tag,
      };
    }
  }
  function sendEvents(events) {
    display?.events(events);
    for (const e of events) {
      if (e.type === "text") {
        audio.say(e.name);
        if (e.name === "YOU WIN") audio.play("win");
      } else if (e.type === "sound") audio.play(e.name);
      else if (e.type === "land") audio.play(e.heavy ? "down" : "land");
      else if (e.type === "foot")
        audio.play(matchState.settings.stage === "rain" ? "splash" : "foot");
      else if (e.type === "super") {
        audio.play("super");
        ctx.feedback?.("confirm");
      } else if (e.type === "impact") {
        audio.play(
          e.effect === "block"
            ? "block"
            : e.effect === "super"
              ? "superHit"
              : e.sound,
        );
        if (
          e.effect === "super" ||
          e.effect === "heavy" ||
          e.effect === "counter"
        )
          ctx.feedback?.(e.effect === "super" ? "achievement" : "warning");
      }
    }
  }
  function saveSurvival() {
    const best = data.survival;
    for (const k of ["wins", "combo", "damage", "ticks"])
      best[k] = Math.max(best[k], survival[k]);
    persist();
  }
  function finishMatch() {
    const s = matchState;
    const [a, b] = s.fighters,
      win = s.winner === 0;
    if (log) {
      const recorded = log.result();
      if (recorded) data.replay = recorded;
      log = null;
      persist();
    }
    if (mode === "replay") {
      show("menu");
      return;
    }
    const gold =
      mode === "arcade" &&
      win &&
      campaignRun.index === campaignRun.route.length - 1;
    outcome = {
      win,
      clear: gold,
      wins: [...s.wins],
      combo: a.highestCombo,
      winner: (win ? a : b).def.id,
      stage: s.settings.stage,
    };
    if (mode === "arcade" && win) {
      campaignRun.score += 1000 + Math.floor(a.hp * 2) + a.highestCombo * 175;
      addScore(campaignRun.score);
      if (gold) {
        cleared = true;
        awardVictory(data, a.def.id);
        ctx.scoring?.award?.("street-riot-champion");
        persist();
      }
    }
    if (mode === "survival") {
      survival.wins += Number(win);
      survival.combo = Math.max(survival.combo, a.highestCombo);
      survival.damage += a.totalDamage;
      survival.ticks += s.fightTicks;
      survival.hp = Math.min(
        a.def.health,
        Math.max(1, a.hp) + Math.round(a.def.health * 0.16),
      );
      addScore(survival.wins * 1200 + survival.damage);
      saveSurvival();
    }
    if (a.highestCombo >= 3 && mode !== "training")
      ctx.scoring?.award?.("street-riot-chain");
    show("result");
    if (!win) {
      audio.play("loss");
      audio.say("continue");
    }
  }
  function nextMatch() {
    if (mode === "arcade") {
      if (outcome.win) campaignRun.index++;
      show("brief");
      return;
    }
    if (mode === "survival" && !outcome.win)
      survival = {
        wins: 0,
        combo: 0,
        damage: 0,
        ticks: 0,
        hp: byId[pick[0]].health,
      };
    begin();
  }
  function queueDemo(id) {
    resetTraining(matchState);
    const [a, b] = matchState.fighters;
    Object.assign(a, { x: 430, px: 430, meter: 100 });
    Object.assign(b, { x: 489, px: 489 });
    let steps = [];
    if (id.startsWith("air")) steps.push([6, B.up]);
    if (id === "motion")
      steps.push(
        [3, B.down],
        [3, B.down | B.right],
        [2, B.right],
        [1, B.right | B.special],
      );
    else if (id === "forward" && a.def.moves.forward.motion === "charge")
      steps.push([30, B.left], [1, B.right | B.special]);
    else if (id === "stance") steps.push([1, B.down | B.special]);
    else if (id === "throw") steps.push([9, B.right], [1, B.throw]);
    else {
      const key = id.replace(/^low|^air/, "").toLowerCase();
      steps.push([
        1,
        (B[key] ?? B.special) |
          (id.startsWith("low") ? B.down : 0) |
          (id === "forward" ? B.right : 0),
      ]);
    }
    demo = { steps, index: 0, left: steps[0][0] };
    resume();
  }
  function demoInput() {
    if (!demo) return null;
    const frame = demo.steps[demo.index],
      min = frame[1];
    if (--demo.left <= 0) {
      demo.index++;
      if (demo.index === demo.steps.length) demo = null;
      else demo.left = demo.steps[demo.index][0];
    }
    return min;
  }
  function renderPause(panel = "pause") {
    const f = matchState.fighters[0].def;
    const trainingOptions =
      '<div class="sr-train-grid"><label>Dummy movement<select name="dummy-motion">' +
      selected(
        [
          ["stand", "Stand"],
          ["approach", "Approach"],
          ["retreat", "Retreat"],
          ["jump", "Jump"],
          ["jab", "Repeat jab"],
        ],
        training.motion,
      ) +
      '</select></label><label>Dummy guard<select name="dummy-guard">' +
      selected(
        [
          ["off", "Off"],
          ["high", "Standing"],
          ["low", "Crouching"],
          ["after", "After first hit"],
        ],
        training.guard,
      ) +
      "</select></label>" +
      '<label class="sr-check"><input type="checkbox" name="dummy-meter" ' +
      (training.meter ? "checked" : "") +
      "> Unlimited meter</label>" +
      '<label class="sr-check"><input type="checkbox" name="dummy-counter" ' +
      (training.counter ? "checked" : "") +
      "> Force counterhit</label></div>";
    return (
      '<div class="sr-pause-panel"><p class="sr-eyebrow">STREET RIOT</p><h2>' +
      (panel === "training" ? "Training" : "Paused") +
      "</h2>" +
      (panel === "training" ? trainingOptions : "") +
      '<div class="sr-buttons">' +
      menuButton("Resume", "resume", "", "sr-primary") +
      (mode === "training"
        ? menuButton("Reset positions", "reset") +
          menuButton("Frame overlay", "debug") +
          menuButton(
            panel === "training" ? "Practice settings" : "Training tools",
            panel === "training" ? "pause" : "train",
          )
        : "") +
      menuButton("Main menu", "menu") +
      "</div>" +
      (panel === "training" ? frameGuide(f, true) : "") +
      "</div>"
    );
  }
  function pause(panel = "pause") {
    if (stopped) return;
    if (screen === "fight") {
      if (!paused) input.clear();
      paused = true;
      accum = 0;
      last = 0;
      fightDOM.overlay.innerHTML = renderPause(panel);
      fightDOM.overlay.hidden = false;
      fightDOM.overlay.querySelector("button")?.focus({ preventScroll: true });
      audio.pause();
    } else {
      audio.pause();
    }
  }
  function resume() {
    paused = false;
    input.clear();
    if (fightDOM && screen === "fight") {
      fightDOM.overlay.hidden = true;
      root.querySelector("canvas")?.focus({ preventScroll: true });
    }
    last = 0;
    accum = 0;
    audio.unlock();
  }
  function navBack() {
    if (screen === "remap") {
      show("options");
      return;
    }
    if (screen === "guide") {
      show("select");
      return;
    }
    if (screen === "options") {
      show(prevScreen);
      return;
    }
    show("menu");
  }
  function handleAction(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn || !root.contains(btn)) return;
    audio.unlock();
    const kind = btn.dataset.action,
      value = btn.dataset.value;
    if (kind !== "fight" && kind !== "begin") audio.play("menu");
    switch (kind) {
      case "menu":
        show("menu");
        break;
      case "back":
        navBack();
        break;
      case "exit":
        if (ctx.leave) ctx.leave(score);
        else ctx.finish?.(score);
        break;
      case "mode":
        selectMode(value);
        break;
      case "fighter": {
        const f = byId[value];
        if (!isUnlocked(f)) {
          const el = btn.querySelector("small");
          el.textContent = "CLEAR ARCADE";
          break;
        }
        pick[target] = value;
        palette[target] = 0;
        drawScreen();
        root
          .querySelector('[data-action="fighter"][data-value="' + value + '"]')
          ?.focus({ preventScroll: true });
        break;
      }
      case "target":
        target = Number(value);
        drawScreen();
        break;
      case "local":
        local = !local;
        drawScreen();
        break;
      case "palette": {
        const id = pick[target];
        if (data.completions[id] || mode === "versus" || mode === "training")
          palette[target] = 1 - palette[target];
        else if (!btn.textContent.includes("Earned"))
          btn.textContent = "Earned in Arcade";
        if (data.completions[id] || mode === "versus" || mode === "training")
          drawScreen();
        break;
      }
      case "moves":
        show("guide");
        break;
      case "fight":
        confirmSelection();
        break;
      case "begin":
        begin();
        break;
      case "again":
        nextMatch();
        break;
      case "pause":
        pause();
        break;
      case "train":
        pause("training");
        break;
      case "resume":
        resume();
        break;
      case "debug":
        debug = !debug;
        display?.draw(matchState, 1, debug, cpu);
        break;
      case "reset":
        resetTraining(matchState);
        resume();
        break;
      case "demo":
        demoMove = value;
        queueDemo(demoMove);
        break;
      case "remap":
        show("remap");
        break;
      case "bind":
        waitingKey = value;
        root.querySelector("[data-bind-message]").textContent =
          "Press a key for " + value.split("-")[1] + ". Escape cancels.";
        break;
      case "replay":
        if (data.replay) {
          mode = "replay";
          survival = null;
          begin(data.replay);
        }
        break;
      case "fullscreen": {
        if (document.fullscreenElement)
          void document.exitFullscreen?.().catch(() => {});
        else if (root.requestFullscreen)
          void root.requestFullscreen().catch(() => {
            btn.textContent = "Unavailable";
          });
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        else btn.textContent = "Use landscape";
        break;
      }
    }
  }
  function bind(e) {
    if (!waitingKey) return false;
    e.preventDefault();
    if (e.code !== "Escape" && /^[A-Za-z0-9]{2,20}$/.test(e.code)) {
      const [n, k] = waitingKey.split("-"),
        map = prefs.bindings[Number(n)];
      const previous = map[k];
      const collision = Object.keys(map).find((key) => map[key] === e.code);
      if (collision) map[collision] = previous;
      map[k] = e.code;
      persist();
    }
    waitingKey = null;
    drawScreen();
    return true;
  }
  function change(e) {
    const element = e.target;
    if (!(
      element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement
    ))
      return;
    const name = element.name,
      value = element.type === "checkbox" ? element.checked : element.value;
    if (name === "stage") {
      stageIndex = Number(value);
      return;
    }
    if (name.startsWith("dummy-")) {
      training[name.slice(6)] = value;
      if (name === "dummy-meter") matchState.settings.training.meter = value;
      if (name === "dummy-counter")
        matchState.settings.training.counter = value;
      return;
    }
    if (name.startsWith("pad-")) {
      prefs.pad[name.slice(4)] = Number(value);
      persist();
      return;
    }
    if (Object.hasOwn(prefs, name))
      applySettings(
        name,
        typeof prefs[name] === "number" ? Number(value) : value,
      );
  }
  function navigate(mask) {
    const area = screen === "fight" ? fightDOM?.overlay : root;
    if (screen === "fight" && !paused) return;
    if (mask & B.guard) {
      if (screen === "fight") resume();
      else navBack();
      return;
    }
    const choices = [...area.querySelectorAll("button:not([disabled])")];
    let idx = choices.indexOf(document.activeElement);
    const dx = mask & (B.down | B.right) ? 1 : mask & (B.up | B.left) ? -1 : 0;
    if (dx && choices.length) {
      idx = (idx + dx + choices.length) % choices.length;
      choices[idx].focus({ preventScroll: true });
    }
    if (mask & (B.light | B.medium | B.special))
      (choices[idx] ?? choices[0])?.click();
  }
  function loop(now) {
    if (stopped) return;
    if (screen === "fight" && !paused) {
      if (!last) last = now;
      accum += Math.min(0.14, (now - last) / 1000);
      last = now;
      while (accum >= TICK && screen === "fight" && !paused) {
        const controls = replay ? replay() : input.read();
        if (paused) break;
        if (!controls) {
          show("menu");
          break;
        }
        const commands = demoInput();
        const a = commands ?? controls[0];
        const b = cpu
          ? think(matchState, 1, cpu)
          : mode === "training"
            ? dummy(matchState, training)
            : controls[1];
        log?.push(a, b);
        sendEvents(step(matchState, a, b));
        display.advance();
        accum -= TICK;
        if (matchState.phase === "done") {
          finishMatch();
          break;
        }
      }
      if (screen === "fight") {
        updateHUD();
        display.draw(matchState, Math.min(1, accum / TICK), debug, cpu);
      }
    } else if (now - menuTime >= 1000 / 18) {
      menuTime = now;
      input.menuPad();
      const preview = root.querySelector("[data-sr-preview]");
      if (preview) {
        const g = preview.getContext("2d");
        g.clearRect(0, 0, preview.width, preview.height);
        drawSprite(
          g,
          {
            def: byId[pick[target]],
            color: palette[target],
            state: "idle",
            stateTime: visuals.motion ? 0 : previewFrame++,
            face: 1,
          },
          72,
          109,
          1.1,
        );
      }
    }
    raf = 0;
    scheduleFrame();
  }
  function scheduleFrame() {
    if (stopped || document.hidden || raf || wakeTimer) return;
    if (screen === "fight" && !paused) raf = requestAnimationFrame(loop);
    else
      wakeTimer = setTimeout(() => {
        wakeTimer = 0;
        raf = requestAnimationFrame(loop);
      }, 48);
  }
  function cancelFrame() {
    cancelAnimationFrame(raf);
    clearTimeout(wakeTimer);
    raf = wakeTimer = 0;
  }
  function mount(el) {
    if (!el) throw Error("Street Riot needs a cabinet host");
    host = el;
    host.classList.add("tb-street-riot-host");
    root = document.createElement("div");
    root.className = "sr-root";
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = styleURL;
    host.append(css, root);
    input = attachInput(root, prefs, {
      active: () => screen === "fight" && !paused && mode !== "replay",
      bind,
      pause: () => {
        if (screen === "fight") {
          if (paused) resume();
          else pause();
        } else if (screen !== "title") navBack();
      },
      navigate,
      debug: () => {
        debug = !debug;
        if (screen === "fight") display?.draw(matchState, 1, debug, cpu);
      },
      controllers(n) {
        controllers = n;
        const el = root.querySelector("[data-controller-status]");
        if (el)
          el.textContent = n
            ? n + " CONTROLLER" + (n === 1 ? "" : "S")
            : "LOCAL PLAY";
      },
    });
    root.addEventListener("click", handleAction, { signal: life.signal });
    root.addEventListener("change", change, { signal: life.signal });
    root.addEventListener(
      "input",
      (e) => {
        if (e.target.matches('input[type="range"]')) change(e);
      },
      { signal: life.signal },
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          pause();
          cancelFrame();
        } else if (started && !stopped) {
          last = 0;
          scheduleFrame();
        }
      },
      { signal: life.signal },
    );
    window.addEventListener("pagehide", () => pause(), { signal: life.signal });
    if (globalThis.ResizeObserver) {
      observer = new ResizeObserver(() => {
        if (screen === "fight" && paused)
          display?.draw(matchState, 1, debug, cpu);
      });
      observer.observe(root);
    }
    show("title");
  }
  return {
    mount,
    start() {
      if (started || stopped) return;
      started = true;
      scheduleFrame();
    },
    pause,
    resume,
    stop() {
      if (stopped) return;
      stopped = true;
      cancelFrame();
      life.abort();
      observer?.disconnect();
      input?.stop();
      audio.dispose();
      releaseSprites();
      host?.classList.remove("tb-street-riot-host");
      if (host) host.replaceChildren();
    },
    get score() {
      return score;
    },
    get cleared() {
      return cleared;
    },
    get finished() {
      return stopped;
    },
  };
}
