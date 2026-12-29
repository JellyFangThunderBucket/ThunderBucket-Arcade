<p align="center">
  <img src="./logo.png" width="180" alt="ThunderBucket Arcade">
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

## Philosophy

- Zero runtime dependencies
- Zero servers
- Zero tracking
- Zero advertisements
- Fully offline
- Ridiculously lightweight

## Development

Version 1.0.0 is currently in development.

The arcade is designed to grow. Five games are only the beginning.

## Developer

[JellyFangThunderBucket](https://github.com/JellyFangThunderBucket)

Insert coin. We've already paid for it.

### Phase I cabinet

Open [cabinet/index.html](cabinet/index.html) directly in a browser or serve the `cabinet/` directory with a static file server. The cabinet runs offline and needs no package install or compilation. The five cartridge slots, high-score boards, and game-screen previews are available. Game code ships in a later phase.

For iPhone and iPad, open [ThunderBucketArcade.xcodeproj](apple/ThunderBucketArcade.xcodeproj) in Xcode. The project builds the native cabinet app and embeds the Safari Web Extension. See the [Safari setup and device checks](docs/SAFARI.md).

Run the cabinet unit tests with `node --test tests/arcade.test.mjs`. See the [implementation audit](docs/AUDIT.md) and [cartridge contract](docs/CARTRIDGE.md).

Try the [corner launcher](cabinet/launcher.html) on a static host. Tap the lightning bucket to toggle the arcade drawer. Choose its corner in **Gear → Launcher**.
