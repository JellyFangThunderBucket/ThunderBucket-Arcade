# Street Riot media

All files in this directory were made for ThunderBucket Arcade. The visual references supplied in the brief informed the style and were used as references only.

- `fighter-*.webp` and `stage-*.webp` are original generated portraits and environment panoramas. The portrait sheets were divided into individual fighter portraits. Stage panoramas were trimmed at the panel boundaries.
- `music-*.mp3` are original Sound-generated instrumental tracks. The local copies are edited loops.
- `announcer.mp3` is original generated speech using a Sound VoiceCaster voice. Ten calls share one local clip and are played by cue range.
- Combat sprites are drawn from the authored pose and costume tables in `../sprites.mjs`. Effects and ambience are synthesized by `../audio.mjs`.

The cartridge can play offline. The audio continuation files are production sources and are kept outside the runtime bundle.
