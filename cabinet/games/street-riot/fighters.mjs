export const BUTTON = Object.freeze({
  left: 1,
  right: 2,
  up: 4,
  down: 8,
  light: 16,
  medium: 32,
  heavy: 64,
  special: 128,
  super: 256,
  guard: 512,
  throw: 1024,
});
export const DIR = 15;
export const ATTACK =
  BUTTON.light |
  BUTTON.medium |
  BUTTON.heavy |
  BUTTON.special |
  BUTTON.super |
  BUTTON.throw;
export const METER = 100;

function move(
  name,
  startup,
  active,
  recovery,
  damage,
  range,
  level,
  traits = {},
) {
  const low = level === "low";
  return Object.freeze({
    name,
    startup,
    active,
    recovery,
    damage,
    level,
    hitstun: 12 + Math.round(damage / 10),
    blockstun: 7 + Math.round(damage / 18),
    push: 2 + damage / 36,
    meter: 3 + Math.round(damage / 18),
    stop: 3 + Math.round(damage / 22),
    hitbox: [10, low ? -29 : -70, range, low ? 24 : 29],
    hurt: "extend",
    cancel: [],
    motion: null,
    pose: low ? "sweep" : "punch",
    sound: ["tap", "strike", "crush"][+(damage >= 57) + +(damage >= 100)],
    effect: ["light", "medium", "heavy"][+(damage >= 57) + +(damage >= 100)],
    ...traits,
  });
}

function normalSet(style) {
  const { short, reach, power, speed, kick } = style;
  return {
    light: move("Jab", 4 + speed, 3, 9, 39 + power, short, "mid", {
      cancel: ["medium", "special"],
      pose: "jab",
    }),
    medium: move("Step In", 8 + speed, 4, 14, 64 + power, reach, "mid", {
      cancel: ["heavy", "special", "super"],
      pose: kick ? "kick" : "hook",
    }),
    heavy: move(
      "Long Finish",
      14 + speed,
      4,
      24,
      106 + power,
      reach + 8,
      "mid",
      {
        cancel: ["special", "super"],
        knockdown: 26,
        pose: kick ? "kick" : "hammer",
      },
    ),
    lowLight: move(
      "Low Check",
      5 + speed,
      3,
      10,
      32 + power,
      short - 2,
      "low",
      { cancel: ["medium", "special"] },
    ),
    lowMedium: move(
      "Shin Tap",
      9 + speed,
      4,
      16,
      56 + power,
      reach - 2,
      "low",
      { cancel: ["special", "super"] },
    ),
    lowHeavy: move(
      "Floor Sweep",
      13 + speed,
      5,
      24,
      91 + power,
      reach + 4,
      "low",
      { knockdown: 34 },
    ),
    airLight: move("Air Jab", 5 + speed, 8, 8, 42 + power, short, "high", {
      pose: "jab",
      hitbox: [9, -68, short, 46],
    }),
    airMedium: move("Drop Knee", 8 + speed, 8, 12, 63 + power, reach, "high", {
      pose: "knee",
      hitbox: [9, -63, reach, 51],
    }),
    airHeavy: move(
      "Overhead Kick",
      12 + speed,
      8,
      17,
      98 + power,
      reach + 2,
      "high",
      { pose: "kick", knockdown: 26, hitbox: [-9, -62, reach + 20, 48] },
    ),
    throw: move("Clinch", 6 + speed, 3, 28, 124 + power, short - 1, "throw", {
      pose: "throw",
      knockdown: 39,
      hitbox: [-1, -58, short + 9, 52],
      sound: "throw",
      effect: "heavy",
    }),
  };
}

const special = (name, start, active, recover, damage, reach, traits = {}) =>
  move(name, start, active, recover, damage, reach, traits.level ?? "mid", {
    pose: "drive",
    cancel: ["super"],
    ...traits,
  });
const superMove = (name, damage, reach, traits = {}) =>
  move(name, 14, 16, 34, damage, reach, "mid", {
    cost: METER,
    push: 7,
    knockdown: 52,
    pose: "super",
    sound: "superHit",
    effect: "super",
    stop: 16,
    travel: 2.6,
    pulses: [0, 5, 11],
    ...traits,
  });

function fighter(data, style, techniques) {
  return Object.freeze({
    ...data,
    moves: Object.freeze({ ...normalSet(style), ...techniques }),
  });
}

export const FIGHTERS = [
  fighter(
    {
      id: "cody",
      name: "Cody",
      title: "The Unyielding",
      origin: "Cork / back-room boxing",
      health: 1000,
      width: 16,
      height: 86,
      mass: 1,
      walk: 2.25,
      dash: 5.2,
      jump: 8.7,
      accel: 0.55,
      color: "#d74a38",
      alt: "#5bb4a1",
      skin: ["#512e2c", "#965538", "#ca8a59", "#efb880"],
      hair: "#2e1f22",
      tendency: "counter",
      intro:
        "The ring was supposed to settle a debt. Cody came to settle who gets to collect.",
      win: "You gave me a second. That was plenty.",
      ending:
        "Cody leaves the prize on the table and takes the debt ledger. By dawn, its pages are heating the neighborhood.",
      rival: "rook",
      bonus: "A successful counter awards extra meter.",
    },
    { short: 33, reach: 44, power: 0, speed: 0 },
    {
      special: special("Thistle Strike", 10, 5, 18, 113, 41, { travel: 3.7 }),
      forward: special("Lion’s Advance", 15, 6, 24, 144, 40, {
        travel: 4,
        armor: 1,
        knockdown: 30,
      }),
      motion: special("Crimson Breaker", 11, 5, 22, 147, 46, {
        motion: "quarter",
        counter: true,
        pose: "hook",
      }),
      stance: special("Unyielding", 3, 18, 19, 0, 0, {
        stance: true,
        pose: "guard",
        cancel: [],
      }),
      super: superMove("No Surrender", 280, 58, { sequence: "boxing" }),
    },
  ),
  fighter(
    {
      id: "rook",
      name: "Rook",
      title: "The Industrial Giant",
      origin: "Bristol / catch wrestling",
      health: 1180,
      width: 22,
      height: 97,
      mass: 1.48,
      walk: 1.48,
      dash: 4.2,
      jump: 7.6,
      accel: 0.35,
      color: "#bc813d",
      alt: "#a98fba",
      skin: ["#352020", "#673929", "#9a6243", "#c38757"],
      hair: "#241e24",
      tendency: "grapple",
      intro:
        "The Foundry’s old foreman got one call about a rigged match. He brought his boots.",
      win: "Take your time. The floor’s good steel.",
      ending:
        "Rook takes the circuit's shuttered mill and gives the keys to the night shift. The first whistle sounds at six.",
      rival: "cody",
      bonus: "Command grabs beat guard and carry opponents toward the wall.",
    },
    { short: 36, reach: 49, power: 15, speed: 2 },
    {
      special: special("Furnace Grip", 9, 4, 33, 189, 36, {
        level: "throw",
        pose: "throw",
        knockdown: 42,
        hitbox: [0, -75, 46, 61],
      }),
      forward: special("Iron Shoulder", 14, 7, 25, 153, 39, {
        travel: 3.8,
        armor: 1,
        knockdown: 34,
      }),
      motion: special("Foundation Break", 13, 5, 30, 209, 40, {
        motion: "quarter",
        level: "throw",
        pose: "throw",
        knockdown: 45,
        hitbox: [0, -75, 50, 62],
      }),
      stance: special("Steel Brace", 5, 12, 20, 88, 35, {
        armor: 1,
        pose: "hammer",
      }),
      super: superMove("Structural Failure", 335, 45, {
        level: "throw",
        hitbox: [0, -80, 52, 68],
        sequence: "slam",
        travel: 1.6,
        pulses: null,
      }),
    },
  ),
  fighter(
    {
      id: "vesper",
      name: "Vesper",
      title: "The Phantom",
      origin: "Osaka / kickboxing",
      health: 890,
      width: 14,
      height: 79,
      mass: 0.77,
      walk: 2.9,
      dash: 6.7,
      jump: 9.2,
      accel: 0.76,
      color: "#a677cd",
      alt: "#80bec4",
      skin: ["#512f42", "#8d504c", "#c18a70", "#e7ae86"],
      hair: "#272136",
      tendency: "rush",
      intro:
        "She used to carry messages for the circuit. This time she’s delivering one in person.",
      win: "Funny. I thought you were quicker.",
      ending:
        "Vesper clears every courier’s name from the circuit. The replacement manifest lists only one entry: Return to sender.",
      rival: "sable",
      bonus:
        "False Step is evasive during the startup. Close the distance with Slipstream.",
    },
    { short: 28, reach: 43, power: -7, speed: -1, kick: true },
    {
      special: special("Slipstream", 7, 6, 14, 90, 38, {
        travel: 6,
        pose: "knee",
      }),
      forward: special("Nightfall Kick", 12, 5, 21, 116, 53, {
        level: "high",
        travel: 3.8,
        pose: "kick",
      }),
      motion: special("Violet Relay", 7, 5, 15, 104, 44, {
        motion: "quarter",
        travel: 5,
        pose: "kick",
      }),
      stance: special("False Step", 6, 9, 13, 74, 30, {
        evade: 8,
        travel: -3,
        pose: "knee",
      }),
      super: superMove("Vanishing Point", 243, 70, {
        sequence: "phantom",
        travel: 5.6,
      }),
    },
  ),
  fighter(
    {
      id: "sable",
      name: "Sable",
      title: "The Precision Fighter",
      origin: "Taipei / sanda",
      health: 950,
      width: 15,
      height: 83,
      mass: 0.92,
      walk: 2.55,
      dash: 5.1,
      jump: 8.9,
      accel: 0.64,
      color: "#4ba98d",
      alt: "#e1a870",
      skin: ["#42272c", "#81523d", "#bd8257", "#e6ae78"],
      hair: "#25242b",
      tendency: "spacing",
      intro:
        "Sable trained her whole life to make one strike count. The circuit gave her eight chances.",
      win: "Three inches. Measure again.",
      ending:
        "Sable opens a free school on the twenty-seventh floor. The sign gives hours, a phone number, and no tournament rules.",
      rival: "vesper",
      bonus:
        "Strike near the tip of Needlepoint or Severance for bonus damage.",
    },
    { short: 31, reach: 54, power: -1, speed: 0, kick: true },
    {
      special: special("Needlepoint", 8, 4, 15, 109, 57, { tip: true }),
      forward: special("Black Horizon", 13, 5, 19, 116, 62, { pose: "kick" }),
      motion: special("Severance", 11, 5, 20, 142, 64, {
        motion: "quarter",
        tip: true,
        pose: "kick",
      }),
      stance: special("Cut Angle", 7, 5, 20, 98, 50, { evade: 6 }),
      super: superMove("Perfect Measure", 276, 78, {
        tip: true,
        sequence: "precision",
      }),
    },
  ),
  fighter(
    {
      id: "ember",
      name: "Ember",
      title: "The Pressure Fighter",
      origin: "Detroit / Dutch kickboxing",
      health: 970,
      width: 15,
      height: 82,
      mass: 0.93,
      walk: 2.47,
      dash: 5.9,
      jump: 8.6,
      accel: 0.62,
      color: "#e1783b",
      alt: "#d8bf60",
      skin: ["#572f32", "#9f5540", "#ce8758", "#ecad75"],
      hair: "#6b302b",
      tendency: "pressure",
      intro:
        "Ember grew up two blocks from the freight line. The last thing she needed was a reason to start trouble.",
      win: "Still warm. You want another?",
      ending:
        "Ember spends the winnings on the Freight Yard lights. The neighborhood holds its first midnight street fair.",
      rival: "glacier",
      bonus: "Sustained offense builds Heat and raises special damage.",
    },
    { short: 30, reach: 46, power: 4, speed: 0, kick: true },
    {
      special: special("Flashpoint", 8, 5, 16, 98, 43, { travel: 3.2 }),
      forward: special("Burn Through", 14, 7, 21, 129, 45, {
        armor: 1,
        travel: 4,
      }),
      motion: special("Overpressure", 12, 6, 21, 132, 49, {
        motion: "quarter",
        knockdown: 30,
      }),
      stance: special("Heat Check", 9, 4, 17, 103, 47, {
        level: "low",
        pose: "sweep",
      }),
      super: superMove("Thermal Collapse", 282, 63, { sequence: "thermal" }),
    },
  ),
  fighter(
    {
      id: "glacier",
      name: "Glacier",
      title: "The Defensive Specialist",
      origin: "Addis Ababa / defensive kickboxing",
      health: 1030,
      width: 16,
      height: 88,
      mass: 1.08,
      walk: 1.94,
      dash: 4.7,
      jump: 8.1,
      accel: 0.46,
      color: "#7ec5e4",
      alt: "#b1d575",
      skin: ["#352530", "#754a3e", "#aa7460", "#d39d80"],
      hair: "#bfc4c5",
      tendency: "zone",
      intro:
        "The circuit called his patience a weakness. He waits for them to repeat that to his face.",
      win: "I didn’t move. You did.",
      ending:
        "Glacier has the final bell melted down. The circuit gets a clock instead, and all future fights end at a decent hour.",
      rival: "ember",
      bonus:
        "Back charge into forward + Special launches Perimeter. Down + Special checks rushes.",
    },
    { short: 33, reach: 47, power: 0, speed: 1 },
    {
      special: special("Cold Front", 16, 1, 24, 91, 42, {
        shot: 4.7,
        pose: "cast",
        hitbox: null,
      }),
      forward: special("Perimeter", 11, 1, 20, 125, 50, {
        motion: "charge",
        shot: 6.3,
        pose: "cast",
        hitbox: null,
      }),
      motion: special("Rime Line", 17, 1, 23, 103, 43, {
        motion: "quarter",
        shot: 3.8,
        pose: "cast",
        hitbox: null,
      }),
      stance: special("Stillness", 4, 15, 20, 0, 0, {
        stance: true,
        pose: "guard",
        cancel: [],
      }),
      super: superMove("Absolute Zero", 258, 90, {
        shot: 5.3,
        hitbox: null,
        sequence: "ice",
        travel: 0,
        pulses: null,
      }),
    },
  ),
  fighter(
    {
      id: "codex",
      name: "Codex",
      title: "The Chief Engineer",
      origin: "ThunderBucket / mechanical counterwork",
      health: 970,
      width: 16,
      height: 84,
      mass: 1.02,
      walk: 2.28,
      dash: 5.45,
      jump: 8.7,
      accel: 0.57,
      color: "#a1cb7e",
      alt: "#74a8db",
      skin: ["#4b3031", "#875746", "#bb8062", "#e0a781"],
      hair: "#292e32",
      tendency: "technical",
      unlock: "codex",
      team: "ThunderBucket",
      intro:
        "Codex repaired the bracket machine. The bracket machine took that personally.",
      win: "Reproduced. Resolved.",
      ending:
        "Codex archives the match and repairs the cabinet's change drawer. It now pays out in compliments.",
      rival: "founder",
      bonus:
        "Cancel a connected normal into Hard Reset to exit safely and build meter.",
    },
    { short: 34, reach: 48, power: 2, speed: 0 },
    {
      special: special("Stack Overflow", 9, 5, 20, 113, 48, {
        travel: 2.7,
        pose: "hammer",
      }),
      forward: special("Null Pointer", 11, 1, 21, 89, 50, {
        shot: 5.6,
        pose: "cast",
        hitbox: null,
      }),
      motion: special("Critical Patch", 10, 5, 18, 123, 49, {
        motion: "quarter",
        counter: true,
      }),
      stance: special("Hard Reset", 4, 5, 12, 0, 0, {
        reset: true,
        travel: -5,
        evade: 10,
        pose: "guard",
      }),
      super: superMove("MERGE CONFLICT", 277, 66, {
        sequence: "glitch",
        travel: 3.1,
      }),
    },
  ),
  fighter(
    {
      id: "founder",
      name: "The Founder",
      title: "The Ringkeeper",
      origin: "Underground / hybrid striking",
      health: 1080,
      width: 19,
      height: 92,
      mass: 1.2,
      walk: 2.24,
      dash: 5.15,
      jump: 8.45,
      accel: 0.53,
      color: "#d7af69",
      alt: "#bf818e",
      skin: ["#4b3132", "#765747", "#a68164", "#cfaa87"],
      hair: "#8a8277",
      tendency: "adapt",
      unlock: "founder",
      intro: "The Founder opens the gate alone. There is no second key.",
      win: "I’ll keep the lights on.",
      ending:
        "For the first time since he built the pit, the Founder hands the winner’s key to somebody else. The doors stay open.",
      rival: "codex",
      bonus:
        "Last Word absorbs a hit. A charged Due Process controls the space it leaves.",
    },
    { short: 36, reach: 49, power: 7, speed: 0 },
    {
      special: special("House Rule", 9, 5, 18, 112, 48, { travel: 3 }),
      forward: special("Last Word", 14, 6, 25, 157, 50, {
        travel: 3.9,
        armor: 1,
        knockdown: 31,
      }),
      motion: special("Due Process", 14, 1, 24, 109, 48, {
        motion: "quarter",
        shot: 5.1,
        hitbox: null,
        pose: "cast",
      }),
      stance: special("Closed Session", 5, 15, 22, 0, 0, {
        stance: true,
        pose: "guard",
        cancel: [],
      }),
      super: superMove("Final Ruling", 303, 65, { sequence: "verdict" }),
    },
  ),
];

export const byId = Object.freeze(
  Object.fromEntries(FIGHTERS.map((f) => [f.id, f])),
);
export const STAGES = [
  {
    id: "foundry",
    name: "The Foundry",
    city: "BRISTOL • 01:24",
    color: "#df793e",
    shade: "#322127",
    floor: "#4b3833",
    weather: "sparks",
  },
  {
    id: "rain",
    name: "Rain District",
    city: "OSAKA • 03:17",
    color: "#76adc2",
    shade: "#182330",
    floor: "#344452",
    weather: "rain",
  },
  {
    id: "rooftop",
    name: "Rooftop 27",
    city: "TAIPEI • 18:46",
    color: "#de946c",
    shade: "#3a2a3e",
    floor: "#4a404a",
    weather: "wind",
  },
  {
    id: "freight",
    name: "The Freight Yard",
    city: "DETROIT • 00:38",
    color: "#a7a460",
    shade: "#1f2925",
    floor: "#3b4133",
    weather: "fog",
  },
  {
    id: "cathedral",
    name: "The Cathedral",
    city: "CORK • 02:08",
    color: "#ac88bf",
    shade: "#261e34",
    floor: "#493e59",
    weather: "dust",
  },
  {
    id: "underground",
    name: "The Underground",
    city: "LOCATION WITHHELD",
    color: "#e7b96c",
    shade: "#231f26",
    floor: "#454047",
    weather: "crowd",
  },
];
