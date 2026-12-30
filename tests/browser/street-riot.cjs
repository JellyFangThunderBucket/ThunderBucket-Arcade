const { chromium, webkit, devices } = require(
  process.env.STREET_RIOT_PLAYWRIGHT || "playwright",
);
const assert = require("node:assert/strict");
const path = require("node:path");
const shots = process.env.STREET_RIOT_SCREENSHOTS;
const base = process.env.STREET_RIOT_URL || "http://127.0.0.1:3000/";
(async () => {
  const engine = process.argv[2] || "chromium";
  const mode = process.argv[3] || "desktop";
  const b = await (engine === "webkit"
    ? webkit.launch()
    : chromium.launch({
        executablePath: process.env.STREET_RIOT_CHROMIUM,
        args: ["--no-sandbox"],
      }));
  const screen =
    mode === "desktop"
      ? { viewport: { width: 1260, height: 900 } }
      : {
          ...devices["iPhone 13"],
          deviceScaleFactor: 1,
          viewport:
            mode === "landscape"
              ? { width: 844, height: 390 }
              : { width: 390, height: 844 },
        };
  try {
    const p = await b.newPage(screen);
    p.setDefaultTimeout(8500);
    const issues = [],
      reqs = [];
    p.on("pageerror", (e) => issues.push(e.stack));
    p.on("request", (r) => {
      if (r.url().includes("street-riot")) reqs.push(r.url());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.status() + " " + r.url());
    });
    await p.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      const known = new WeakMap();
      window.fightFrames = [];
      window.fighterPositions = [];
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        if (
          this.canvas.classList.contains("sr-world") &&
          args.length === 9 &&
          args[3] === 176
        ) {
          let t = performance.now();
          if (t - (known.get(this) || 0) > 5) {
            fightFrames.push(t);
            known.set(this, t);
            fighterPositions.length = 0;
          }
          if (this.globalAlpha === 1)
            fighterPositions.push(this.getTransform().e);
        }
        return draw.apply(this, args);
      };
    });
    await p.goto(base);
    const pick = (name) => p.getByRole("button", { name, exact: true });
    await pick("Power on").click();
    await p
      .locator(".tb-bezel[data-screen=note],.tb-bezel[data-screen=gallery]")
      .waitFor();
    if (await pick("Thanks").count()) await pick("Thanks").click();
    await p.locator("[data-cart=street-riot]").click();
    assert.equal(
      reqs.length,
      0,
      "loaded game media at homepage or cartridge info",
    );
    await p.locator(".tb-start-game").click();
    await p.locator(".sr-title").waitFor();
    await p.waitForTimeout(300);
    if (shots)
      await p.screenshot({
        path: path.join(shots, engine + "-" + mode + "-title.png"),
      });
    await pick("Start").click();
    await pick("Versus").click();
    await p.locator(".sr-select").waitFor();
    await p.waitForTimeout(300);
    if (shots)
      await p.screenshot({
        path: path.join(shots, engine + "-" + mode + "-roster.png"),
      });
    await pick("Start match").click();
    await p.locator(".sr-world").waitFor();
    await p.waitForTimeout(2470);
    const dims = await p.locator(".sr-arena").boundingBox(),
      options = await p.locator(".sr-stick").boundingBox(),
      action = await pick("Medium").boundingBox();
    assert.ok(
      dims.width > 280 &&
        dims.height > 117 &&
        options.y + options.height < screen.viewport.height + 3 &&
        action.x + action.width < screen.viewport.width + 3,
      { dims, options, action },
    );
    if (mode === "desktop") {
      await p.keyboard.down("d");
      await p.waitForTimeout(1050);
      await p.keyboard.up("d");
      await p.keyboard.press("k");
      await p.waitForTimeout(260);
    } else {
      await p.evaluate(() => {
        const el = document.querySelector(".sr-stick"),
          r = el.getBoundingClientRect();
        el.dispatchEvent(
          new PointerEvent("pointerdown", {
            pointerId: 21,
            button: 0,
            pointerType: "touch",
            clientX: r.right - 4,
            clientY: r.top + r.height / 2,
            bubbles: true,
          }),
        );
      });
      assert.equal(await p.locator(".sr-stick").getAttribute("data-dirs"), "2");
      await p.waitForFunction(
        () =>
          fighterPositions.length === 2 &&
          Math.abs(fighterPositions[0] - fighterPositions[1]) <= 57,
      );
      await p.evaluate(() => {
        const btn = document.querySelector("[data-sr-button=medium]");
        btn.dispatchEvent(
          new PointerEvent("pointerdown", {
            pointerId: 22,
            button: 0,
            pointerType: "touch",
            bubbles: true,
          }),
        );
        btn.dispatchEvent(
          new PointerEvent("pointerup", {
            pointerId: 22,
            button: 0,
            pointerType: "touch",
            bubbles: true,
          }),
        );
      });
      await p.waitForTimeout(250);
      await p.evaluate(() =>
        document.querySelector(".sr-stick").dispatchEvent(
          new PointerEvent("pointerup", {
            pointerId: 21,
            button: 0,
            pointerType: "touch",
            bubbles: true,
          }),
        ),
      );
    }
    await p.waitForTimeout(330);
    const health = await p
      .locator(".sr-hud-1 .sr-health i")
      .evaluate((e) => e.style.transform);
    assert.notEqual(health, "scaleX(1)");
    if (shots)
      await p.screenshot({
        path: path.join(shots, engine + "-" + mode + "-play.png"),
      });
    await p.evaluate(() => {
      fightFrames.length = 0;
    });
    await p.waitForTimeout(2000);
    const perf = await p.evaluate(() => {
      const delays = fightFrames
        .slice(1)
        .map((x, i) => x - fightFrames[i])
        .sort((a, b) => a - b);
      return {
        frames: delays.length,
        median: delays[Math.floor(delays.length / 2)],
        p95: delays[Math.floor(delays.length * 0.95)],
      };
    });
    assert.ok(perf.frames > 37 && perf.median < 50, JSON.stringify(perf));
    await pick("Pause").click();
    const t = await p.locator(".sr-time").textContent();
    await p.waitForTimeout(1050);
    assert.equal(await p.locator(".sr-time").textContent(), t);
    await pick("Resume").click();
    await p.waitForTimeout(1100);
    assert.notEqual(await p.locator(".sr-time").textContent(), t);
    await pick("Pause").click();
    await pick("Main menu").click();
    await pick("Training").click();
    await pick("Enter training").click();
    await p.locator(".sr-world").waitFor();
    assert.equal(await p.locator(".sr-time").textContent(), "∞");
    await p
      .locator(".sr-match-top")
      .getByRole("button", { name: "Training", exact: true })
      .click();
    await pick("Frame overlay").click();
    await pick("Resume").click();
    await p
      .locator(".sr-match-top")
      .getByRole("button", { name: "Training", exact: true })
      .click();
    await pick("No Surrender").click();
    await p.waitForTimeout(420);
    if (shots)
      await p.screenshot({
        path: path.join(shots, engine + "-" + mode + "-super.png"),
      });
    if (mode !== "desktop") {
      await p.setViewportSize({
        width: screen.viewport.height,
        height: screen.viewport.width,
      });
      await p.waitForTimeout(350);
      const canvas = p.locator(".sr-world");
      const sizing = await canvas.evaluate((el) => ({
        w: el.width,
        h: el.height,
        css: el.clientWidth / el.clientHeight,
      }));
      assert.ok(
        Math.abs(sizing.w / sizing.h - sizing.css) < 0.12,
        JSON.stringify(sizing),
      );
    }
    if (mode === "desktop") {
      // Inject two standard Gamepad API objects without changing game state.
      await pick("Pause").click();
      await pick("Main menu").click();
      await pick("Versus").click();
      await pick("Start match").click();
      await p.locator(".sr-world").waitFor();
      await p.evaluate(() => {
        window.testPads = [
          { index: 0, connected: true, direction: 0, button: -1 },
          { index: 1, connected: true, direction: 0, button: -1 },
        ];
        Object.defineProperty(navigator, "getGamepads", {
          configurable: true,
          value: () =>
            testPads.map((f) => ({
              ...f,
              axes: [f.direction, 0],
              buttons: Array.from({ length: 17 }, (_, i) => ({
                pressed: i === f.button,
                value: Number(i === f.button),
              })),
            })),
        });
      });
      await p.waitForTimeout(2600);
      await p.evaluate(() => {
        testPads[0].direction = 1;
        testPads[1].direction = -1;
      });
      await p.waitForTimeout(1130);
      await p.evaluate(() => {
        testPads[0].direction = testPads[1].direction = 0;
        testPads[0].button = 2;
      });
      await p.waitForFunction(
        () =>
          document.querySelector(".sr-hud-1 .sr-health i").style.transform !==
          "scaleX(1)",
      );
      await p.evaluate(() => {
        testPads[0].button = -1;
        testPads.pop();
      });
      await p.waitForFunction(
        () =>
          document.querySelector("[data-controller-status]").textContent ===
          "1 CONTROLLER",
      );
      await p.evaluate(() => {
        testPads.push({ index: 2, connected: true, direction: 0, button: -1 });
      });
      await p.waitForFunction(
        () =>
          document.querySelector("[data-controller-status]").textContent ===
          "2 CONTROLLERS",
      );
      if (shots)
        await p.screenshot({
          path: path.join(shots, engine + "-" + mode + "-controllers.png"),
        });
    }
    assert.deepEqual(issues, []);
    console.log(engine, mode, {
      health,
      dims,
      perf,
      assetRequests: reqs.length,
    });
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
