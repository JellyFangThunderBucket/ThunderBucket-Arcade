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
      version: "1.1.0",
      title: "Thunder Squadron",
      tagline: "Three planes. One storm.",
      description: "Fly your formation anywhere in the field. Clear waves to trade your scout planes for faster ships with heavier guns.",
      artwork: "squadron",
      installed: true,
      players: "1",
      controls: [
        { action: "Fly", input: "Drag anywhere or use all four arrows" },
        { action: "Fire", input: "Automatic" },
        { action: "Focus", input: "Switch between wide fire and a faster, tight salvo" },
      ],
      scoring: [
        "Shoot down twelve drones to clear a wave and earn a bonus.",
        "The first three clears unlock new airframes and weapons. Each clear restores your shield.",
        "Focus kills and armored drones are worth more.",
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
      id: "fuse-trail",
      version: "1.0.0",
      title: "Fuse Trail",
      tagline: "One spark at a time.",
      description: "Steer a living fuse around the board. Every spark makes it longer, so leave yourself room to turn.",
      artwork: "fuseTrail",
      installed: true,
      players: "1",
      controls: [{ action: "Turn", input: "Swipe the playfield or use the four arrows" }],
      scoring: [
        "Collect sparks for 10 points. Five sparks earn a bonus and speed up the fuse.",
        "A wall or tail collision costs a life. The round's sparks and score carry over.",
      ],
      achievements: [
        { id: "fuse-trail-coil", title: "Long Fuse", detail: "Grow to fifteen links." },
        { id: "fuse-trail-three", title: "Bright Circuit", detail: "Clear three rounds in one run." },
        { id: "fuse-trail-full", title: "Full Circuit", detail: "Fill every square on the board." },
      ],
    },
    {
      id: "bolt-stack",
      version: "1.0.0",
      title: "Bolt Stack",
      tagline: "Catch the beam. Build it higher.",
      description: "Drop a moving beam onto the tower below. The overhanging ends break off, so every crooked placement leaves less room.",
      artwork: "boltStack",
      installed: true,
      players: "1",
      controls: [{ action: "Drop", input: "Tap the playfield, press DROP, or hit Space" }],
      scoring: [
        "A landed beam scores 30. A perfect drop scores 75.",
        "Three perfect drops in a row widen your platform. Every five beams speed up the crane.",
        "A complete miss costs a life. Your tower stays standing.",
      ],
      achievements: [
        { id: "bolt-stack-three", title: "Square Deal", detail: "Land three perfect drops in a row." },
        { id: "bolt-stack-twenty", title: "Sky High", detail: "Stack twenty beams in one run." },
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
