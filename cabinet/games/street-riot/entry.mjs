import { createStreetRiot } from "./app.mjs";

const arcade = globalThis.ThunderBucket;
arcade.registerCartridge({
  ...arcade.cartridgeById("street-riot"),
  installed: true,
  create: createStreetRiot,
});
