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
      version: "0.0.0",
      title: "Bucket Panic",
      tagline: "Keep the pail. Lose the calm.",
      description:
        "A one-bucket scramble. Lightning falls in, and the pail does not ask permission.",
      artwork: "bucket",
      installed: false,
      players: "1",
      controls: [
        { action: "Slide", input: "Drag or left / right" },
        { action: "Catch", input: "Hold the bucket under the bolt" },
        { action: "Dump", input: "Tap when the pail sparks" },
      ],
      scoring: [
        "Each caught bolt adds to the chain.",
        "A drop resets the chain.",
        "Panic meter emptying ends the run.",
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
      version: "0.0.0",
      title: "Thunder Squadron",
      tagline: "Three bolts. One formation.",
      description:
        "A tight formation shooter. The squadron banks as a single animal made of weather.",
      artwork: "squadron",
      installed: false,
      players: "1",
      controls: [
        { action: "Bank", input: "Drag or left / right" },
        { action: "Fire", input: "Tap" },
        { action: "Focus", input: "Hold" },
      ],
      scoring: [
        "Hits score by formation tightness.",
        "A grazed wing is worth more than a safe lane.",
        "Losing a bolt ends the sortie.",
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
      version: "0.0.0",
      title: "BrickFang",
      tagline: "The wall bites back.",
      description:
        "Break the courses. Some bricks have teeth, and they remember who hit them.",
      artwork: "brick",
      installed: false,
      players: "1",
      controls: [
        { action: "Move paddle", input: "Drag or left / right" },
        { action: "Serve", input: "Tap" },
        { action: "Snap", input: "Tap while the ball is live" },
      ],
      scoring: [
        "Plain bricks score small.",
        "Fanged bricks score large and come back once.",
        "A clear board banks a bonus.",
      ],
      achievements: [
        {
          id: "brickfang-clear",
          title: "Gum Line",
          detail: "Clear a board of fanged bricks.",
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
      version: "0.0.0",
      title: "Jelly Escape",
      tagline: "Soft body. Hard exit.",
      description:
        "A jelly that will not hold a shape, looking for a door that will not hold still.",
      artwork: "jelly",
      installed: false,
      players: "1",
      controls: [
        { action: "Ooze", input: "Drag" },
        { action: "Hop", input: "Tap" },
        { action: "Squeeze", input: "Hold, then release" },
      ],
      scoring: [
        "Doors score when you clear them.",
        "Leftover jelly on the hinge is a penalty.",
        "Time left becomes bonus.",
      ],
      achievements: [
        {
          id: "jelly-escape-clean",
          title: "No Residue",
          detail: "Clear a door without a smear.",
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
      version: "0.0.0",
      title: "Timber Trouble",
      tagline: "The log has opinions.",
      description:
        "Roll, brake, and hop a log that would rather be a tree again. The river is not the hazard. The lumber is.",
      artwork: "timber",
      installed: false,
      players: "1",
      controls: [
        { action: "Roll", input: "Left / right or tilt drag" },
        { action: "Brake", input: "Hold" },
        { action: "Hop", input: "Tap" },
      ],
      scoring: [
        "Distance scores.",
        "Clean hops multiply.",
        "A soak ends the run.",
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
          detail: "Finish a stretch without a soak.",
        },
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
      id: "specimen",
      title: "Chrome Room",
      detail: "Open a pause, game-over, or record preview.",
      test: (s) => s.specimens >= 1,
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
