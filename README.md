<p align="center">
  <img src="./logo.png" width="180" alt="ThunderBucket Arcade">
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Games-6-F3CF75?labelColor=23334D">
  <a href="https://github.com/JellyFangThunderBucket/ThunderBucket-Arcade/releases/tag/v1.0.0">
    <img src="https://img.shields.io/badge/iOS_v1.0.0-5_games-F3CF75?labelColor=23334D&logo=apple&logoColor=white" alt="iOS v1.0.0 release with five games">
  </a>
  <img src="https://img.shields.io/badge/Coins-FREE-F3CF75?labelColor=23334D">
  <br>
  <img src="https://img.shields.io/badge/Offline-READY-A8BCD6?labelColor=23334D">
  <img src="https://img.shields.io/badge/Dependencies-ZERO-A8BCD6?labelColor=23334D">
  <img src="https://img.shields.io/badge/HTML5-ARCADE-F3CF75?labelColor=23334D&logo=html5&logoColor=white">
</p>

<p align="center">
  <img src="2.PNG" width="15.5%">
  <img src="1.PNG" width="15.5%">
  <img src="3.PNG" width="15.5%">
  <img src="4.PNG" width="15.5%">
  <img src="5.PNG" width="15.5%">
  <img src="6.PNG" width="15.5%">
</p>
<h1 align="center">⚡ThunderBucket Arcade</h1>

<p align="center">
  it’s a pocket arcade. acquire coins. We also supply the coins. Everything is free. Thanks for shopping. 
</p>

<p align="center">
  <code>OFFLINE</code> ·
  <code>ZERO DEPENDENCIES</code> ·
  <code>FREE COINS</code>
</p>


I know what you’re thinking “but Mr. Jellyfang, sir nothing in life is free… “ right you are, my friend, except for now. Normally you are right, but right now here you are wrong. That is not the truth. I decided that my games would cost 1 coin and that I would make that coin and then give you the coin. 

Just go play games, bro. Take a second. It’s all good. I know that last chapter was tough. But you made it. 

## Why?

Because not everything needs to be productive. Sometimes you just need to play a damn game.

## Features

- Original retro arcade games
- Persistent personal high scores
- Pixel themes and animated interfaces
- Retro sound effects
- Haptic feedback where supported
- Mobile-first controls
- Expandable game cartridge architecture
- Unlimited complimentary arcade coins

## Cartridges

- **Bucket Panic** — catch storm energy, bank charges, dodge shards.
- **Thunder Squadron** — fly three lightning craft in any direction and upgrade their guns and airframes between waves.
- **BrickFang** — break two-hit bricks and redirect the ball with SNAP.
- **Jelly Escape** — collect three keys in a shifting maze and find the exit.
- **Timber Trouble** — steer a raft, hop logs, collect acorns.
- **Fuse Trail** — collect sparks, grow your fuse, and avoid your own tail.
- **Bolt Stack** — drop moving beams with one button and build the tallest tower you can.

## Philosophy

- Zero runtime dependencies
- Zero servers
- Zero tracking
- Zero advertisements
- Fully offline
- Ridiculously lightweight

## Development

The cabinet contains seven playable cartridges.

The arcade is designed to grow.

## Developer

[JellyFangThunderBucket](https://github.com/JellyFangThunderBucket)

Insert coin. We've already paid for it.

## Play

Open [cabinet/index.html](cabinet/index.html) directly in a browser or serve the `cabinet/` directory with a static file server. The cabinet runs offline and needs no package install or compilation. All seven cartridges are bundled and playable offline. Each has its own rules, controls, achievements and local high-score board.

The published unsigned [v1.0.0 IPA](https://github.com/JellyFangThunderBucket/ThunderBucket-Arcade/releases/tag/v1.0.0) contains the original five games. For a build with the current lineup, use the [Build iOS IPA workflow](https://github.com/JellyFangThunderBucket/ThunderBucket-Arcade/actions/workflows/build-ios.yml) on the current branch or open [ThunderBucketArcade.xcodeproj](apple/ThunderBucketArcade.xcodeproj) in Xcode. The device build includes the native cabinet and embedded Safari Web Extension. See the [IPA, signing and device checks](docs/SAFARI.md).

Run the cabinet unit tests with `node --test tests/*.test.mjs`. See the [implementation audit](docs/AUDIT.md) and [cartridge contract](docs/CARTRIDGE.md).

Try the [corner launcher](cabinet/launcher.html) on a static host. Tap the lightning bucket to toggle the arcade drawer. Choose its corner in **Gear → Launcher**.
