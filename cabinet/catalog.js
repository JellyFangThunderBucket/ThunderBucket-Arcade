(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const THEMES = [
    {
      id: "original",
      name: "ThunderBucket",
      hint: "Cream, navy, muted pastel",
    },
    { id: "lcd", name: "Pocket LCD", hint: "Monochrome green" },
    { id: "amber", name: "Amber Terminal", hint: "Amber on parchment" },
    { id: "midnight", name: "Midnight Storm", hint: "Navy and lavender" },
    { id: "candy", name: "Candy Cartridge", hint: "Pink, mint, butter" },
  ];
  const CARTRIDGES = [
    {
      id: "bucket-panic",
      version: "1.0.0",
      title: "Bucket Panic",
      tagline: "Keep the pail. Lose the calm.",
      description:
        "Catch falling storm energy, bank a full charge, and dodge red shards. The pail does not ask permission.",
      artwork: "bucket",
      installed: true,
      players: "1",
      controls: [
        { action: "Slide", input: "Drag or left / right" },
        { action: "Catch", input: "Hold the bucket under the bolt" },
        { action: "Dump", input: "Tap BANK at eight charges" },
      ],
      scoring: [
        "Bolts score 10; stars score 50; streaks earn bonuses.",
        "Miss a bolt or star and the chain resets.",
        "Bank eight charges for 80 points. Three shard hits end the run.",
      ],
      achievements: [
        {
          id: "bucket-panic-full",
          title: "Brimming",
          detail: "Fill the bucket without a drop.",
        },
        {
          id: "bucket-panic-chain",
          title: "Live Wire",
          detail: "Hold a chain of 25.",
        },
      ],
    },
    {
      id: "thunder-squadron",
      version: "1.0.0",
      title: "Thunder Squadron",
      tagline: "Three bolts. One formation.",
      description:
        "Pilot three lightning craft together. Switch between a broad firing spread and a focused formation while storm drones fight back.",
      artwork: "squadron",
      installed: true,
      players: "1",
      controls: [
        { action: "Bank", input: "Drag or left / right" },
        { action: "Fire", input: "Automatic" },
        { action: "Focus", input: "Tap FOCUS to toggle formation" },
      ],
      scoring: [
        "Focused hits score 30; wide hits score 20.",
        "Destroy twelve drones to advance a wave.",
        "Three collisions end the sortie.",
      ],
      achievements: [
        {
          id: "thunder-squadron-clear",
          title: "Clear Air",
          detail: "Finish a wave untouched.",
        },
        {
          id: "thunder-squadron-ace",
          title: "Ace Weather",
          detail: "Clear three waves in one credit.",
        },
      ],
    },
    {
      id: "brickfang",
      version: "1.0.0",
      title: "BrickFang",
      tagline: "The wall bites back.",
      description:
        "Break the courses. Some bricks have teeth, and they remember who hit them.",
      artwork: "brick",
      installed: true,
      players: "1",
      controls: [
        { action: "Move paddle", input: "Drag or left / right" },
        { action: "Serve", input: "Tap" },
        { action: "Snap", input: "Tap while the ball is live" },
      ],
      scoring: [
        "Use SNAP to redirect a ball upward once per paddle bounce.",
        "Fanged bricks take two hits; each destroyed brick scores 30.",
        "A clear board banks a bonus.",
      ],
      achievements: [
        {
          id: "brickfang-clear",
          title: "Gum Line",
          detail: "Clear a board containing fanged bricks.",
        },
        {
          id: "brickfang-no-snap",
          title: "Patient",
          detail: "Clear a board without snapping.",
        },
      ],
    },
    {
      id: "jelly-escape",
      version: "1.0.0",
      title: "Jelly Escape",
      tagline: "Soft body. Hard exit.",
      description:
        "Navigate a new maze each round, collect three keys and escape through the door before clockwork hazards catch you.",
      artwork: "jelly",
      installed: true,
      players: "1",
      controls: [
        { action: "Ooze", input: "Swipe or use direction buttons" },
        { action: "Escape", input: "Collect all three keys, then reach the door" },
      ],
      scoring: [
        "Keys score 75; a cleared door scores 150.",
        "Clockwork collisions or running out of time cost a life.",
        "Time left becomes bonus.",
      ],
      achievements: [
        {
          id: "jelly-escape-clean",
          title: "No Residue",
          detail: "Clear a maze without losing a life.",
        },
        {
          id: "jelly-escape-three",
          title: "Still Wiggling",
          detail: "Escape three doors in one run.",
        },
      ],
    },
    {
      id: "timber-trouble",
      version: "1.0.0",
      title: "Timber Trouble",
      tagline: "The log has opinions.",
      description:
        "Steer a tiny raft down the river. Hop over logs, dodge rocks, and collect acorns.",
      artwork: "timber",
      installed: true,
      players: "1",
      controls: [
        { action: "Steer", input: "Drag or left / right" },
        { action: "Hop", input: "Tap HOP or the playfield" },
      ],
      scoring: [
        "Distance scores.",
        "Clean hops build a bonus; acorns score 25.",
        "Three collisions end the run. Rocks cannot be hopped.",
      ],
      achievements: [
        {
          id: "timber-trouble-mile",
          title: "Long Lumber",
          detail: "Roll a full mile.",
        },
        {
          id: "timber-trouble-dry",
          title: "Dry Seat",
          detail: "Survive 25 seconds without a collision.",
        },
      ],
    },
    {
      id: "fighting-31",
      version: "1.1.0",
      title: "Fighting 31",
      tagline: "One cat. One deck. Short fuse.",
      description:
        "A storm has cut the power and a jet is coming home. Run, jump and climb through eight ship decks to clear the runway.",
      artwork: "fighting31",
      installed: true,
      players: "1",
      controls: [
        { action: "Run", input: "Drag or left / right" },
        { action: "Jump", input: "JUMP or Space. Hold to jump higher." },
        { action: "Climb", input: "Up / down at a ladder" },
        { action: "Light", input: "Tap LIGHT / TOSS" },
        { action: "Toss / kick", input: "Tap again, facing the target. Tap near a loose bomb to kick it." },
      ],
      scoring: [
        "Hold longer before the toss for a stronger blast. Hold too long and it costs a life.",
        "Clear marked targets, find secret lockers and reach each hatch. Spare fuel scores a bonus.",
        "Your own blast can launch you over obstacles.",
      ],
      achievements: [
        { id: "fighting-31-nerve", title: "Cold Nerve", detail: "Clear wreckage with a last-moment toss." },
        { id: "fighting-31-fuel", title: "Fuel to Spare", detail: "Clear a deck with half a tank." },
        { id: "fighting-31-home", title: "Good Cat", detail: "Bring the jet home." },
      ],
    },
    {
      id: "street-riot",
      version: "1.0.0",
      title: "Street Riot",
      tagline: "The circuit opens after midnight.",
      description: "Eight fighters enter an underground tournament. Fight through the circuit, challenge a friend, or practice until your timing is sharp.",
      artwork: "streetRiot",
      installed: true,
      players: "1–2 local",
      controls: [
        { action: "Move", input: "WASD, directional pad, or stick" },
        { action: "Attack", input: "J / K / L for Light / Medium / Heavy" },
        { action: "Techniques", input: "U for Special · I for Super · O to guard" },
        { action: "Throw", input: "Light + Medium at close range" },
      ],
      scoring: ["Win two rounds to take a match.", "Arcade and Survival runs count toward cabinet scores."],
      achievements: [
        { id: "street-riot-chain", title: "Clean String", detail: "Land a three-hit combo during a match." },
        { id: "street-riot-champion", title: "Ringkeeper", detail: "Defeat The Founder and finish the circuit." },
      ],
    },
  ];
  const CABINET_ACHIEVEMENTS = [
    {
      id: "power-on",
      title: "Power On",
      detail: "Bring the cabinet up.",
      test: (s) => s.bootCount >= 1,
    },
    {
      id: "on-the-house",
      title: "On the House",
      detail: "Read the note ThunderBucket left.",
      test: (s) => s.seenMessage,
    },
    {
      id: "insert-coin",
      title: "Insert Coin",
      detail: "Drop a complimentary coin in the slot.",
      test: (s) => s.coinsInserted >= 1,
    },
    {
      id: "free-refill",
      title: "Free Refill",
      detail: "Use the dispenser.",
      test: (s) => s.coinsDispensed >= 1,
    },
    {
      id: "cabinet-tour",
      title: "Cabinet Tour",
      detail: "Open games, scores, fangs, settings, and the coin door.",
      test: (s) =>
        ["gallery", "scores", "fangs", "settings", "coins"].every((id) =>
          s.visited.includes(id),
        ),
    },
    {
      id: "theme-hopper",
      title: "Theme Hopper",
      detail: "Leave the original palette.",
      test: (s) => s.themeChanges >= 1,
    },
    {
      id: "quiet-hours",
      title: "Quiet Hours",
      detail: "Mute the cabinet.",
      test: (s) => s.mutedOnce,
    },
    {
      id: "archivist",
      title: "Archivist",
      detail: "Export a backup.",
      test: (s) => s.exportedOnce,
    },
    {
      id: "southpaw",
      title: "Southpaw",
      detail: "Hang the launcher on the left.",
      test: (s) => s.hand === "left",
    },
    {
      id: "full-bleed",
      title: "Full Bleed",
      detail: "Open the cabinet fullscreen.",
      test: (s) => s.fullscreenOnce,
    },
    {
      id: "first-run",
      title: "First Credit",
      detail: "Start your first real cartridge.",
      test: (s) => Object.values(s.scores).some(game => game.played > 0),
    },
  ];
  function cartridgeById(id) {
    return CARTRIDGES.find((c) => c.id === id);
  }

  Object.assign(Arcade, {
    THEMES,
    CARTRIDGES,
    CABINET_ACHIEVEMENTS,
    cartridgeById,
  });
})();
