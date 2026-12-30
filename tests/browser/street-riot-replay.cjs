const { chromium } = require(
  process.env.STREET_RIOT_PLAYWRIGHT || "playwright",
);
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.STREET_RIOT_CHROMIUM,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 770 },
    });
    const issues = [];
    page.on("pageerror", (e) => issues.push(e.message));
    await page.addInitScript(() => {
      const nativeRAF = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) =>
        nativeRAF((t) => fn(window.fastFight ? t * 8 : t));
      window.stick = 0;
      window.button = -1;
      Object.defineProperty(navigator, "getGamepads", {
        value: () => [
          {
            index: 0,
            connected: true,
            axes: [stick, 0],
            buttons: Array.from({ length: 17 }, (_, i) => ({
              pressed: i === button,
            })),
          },
        ],
      });
    });
    const source = process.env.STREET_RIOT_URL || "http://127.0.0.1:3000/";
    await page.goto(source);
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Power on").click();
    await page
      .locator(".tb-bezel[data-screen=note],.tb-bezel[data-screen=gallery]")
      .waitFor();
    if (await button("Thanks").count()) await button("Thanks").click();
    await page.locator("[data-cart=street-riot]").click();
    await page.locator(".tb-start-game").click();
    await button("Start").click();
    await button("Versus").click();
    await button("Start match").click();
    await page.locator(".sr-world").waitFor();
    await page.evaluate(() => {
      window.fastFight = true;
      window.stick = 1;
    });
    let cycles = 0;
    for (
      ;
      cycles < 125 && (await page.locator(".sr-fight").count());
      cycles++
    ) {
      await page.evaluate(() => {
        button = 3;
      });
      await page.waitForTimeout(85);
      await page.evaluate(() => {
        button = -1;
      });
      await page.waitForTimeout(55);
    }
    await page
      .getByRole("heading", { name: "You win", exact: true })
      .waitFor({ timeout: 5000 });
    const tape = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("thunderbucket.street-riot")).replay,
    );
    assert.ok(tape.frames.length > 25);
    await button("Watch replay").click();
    await page.locator(".sr-world").waitFor();
    await page.getByText("RECORDED INPUT PLAYBACK", { exact: true }).waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector(".sr-hud-1 .sr-health i")?.style.transform !==
        "scaleX(1)",
    );
    await page.locator(".sr-menu-grid").waitFor({ timeout: 21000 });
    assert.deepEqual(issues, []);
    console.log(
      source,
      cycles +
        " input sequences, two KO rounds, saved " +
        tape.frames.length +
        " input runs, and played the replay to completion",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
