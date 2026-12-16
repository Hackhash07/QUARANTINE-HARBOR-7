const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("fs");
(async () => {
  const mode = process.argv[2] || "cpu";
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["cpu", "startup"].includes(mode)
      ? ["--disable-webgl"]
      : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 850, height: 500 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 125));
    });
    const url = "https://harbor-7-last-survivor.butterycycle130.chatgpt.site/";
    let visits = 0;
    await page.route(url + "**", (route) => {
      const file =
        new URL(route.request().url()).pathname.slice(1) || "index.html";
      if (file === "index.html") visits++;
      if (mode === "broken" && file === "infected.glb") return route.abort();
      if (file === "game.js")
        return route.fulfill({
          contentType: "text/javascript",
          body:
            (mode === "startup"
              ? fs
                  .readFileSync("dist/game.js", "utf8")
                  .replace(
                    "s = new B.Scene(engine);",
                    'if(!window.failedOnce){window.failedOnce=true;throw Error("Simulated startup failure")} s = new B.Scene(engine);',
                  )
              : fs.readFileSync("dist/game.js", "utf8")) +
            "\nwindow.endTest=()=>{port.smash(port.fragile[0]);port.supplies[0].setEnabled(false);hp=0;tick(.016)};window.state=()=>[hp,armor,defeated,weapon,ammo[0],port.fragile.length,port.supplies[0].isEnabled(),monsters.length,playing,snd.ac.state]",
        });
      return route.fulfill({ path: "dist/" + file });
    });
    if (!["cpu", "startup"].includes(mode))
      await page.addInitScript(() => localStorage.setItem("quality", "Low"));
    await page.goto(url);
    await page.waitForFunction(() => typeof window.endTest === "function");
    if (mode === "startup")
      await page
        .getByText("Retry", { exact: true })
        .waitFor({ timeout: 10000 });
    await page.click("#start");
    if (mode === "broken") {
      await page.waitForFunction(
        () =>
          document.querySelector("#label").textContent.includes("Retry") ||
          !document.querySelector("#hud").hidden,
      );
      if (await page.isVisible("#menu")) await page.click("#start");
    }
    await page.locator("#hud").waitFor({ timeout: 14000 });
    for (let n = 1; n <= 2; n++) {
      await page.keyboard.press("5");
      await page.evaluate(() => window.endTest());
      await page.getByText("Signal lost").waitFor();
      await page.click("#start");
      await page.locator("#hud").waitFor({ timeout: 12000 });
      await page.waitForFunction(
        () => document.querySelector("#clock").textContent === "00:01",
      );
      console.log(
        mode,
        "retry",
        n,
        "page loads",
        visits,
        await page.evaluate(() => window.state()),
      );
      assert.equal(visits, 1);
      assert.deepEqual(await page.evaluate(() => window.state()), [
        100,
        80,
        0,
        0,
        42,
        5,
        true,
        6,
        true,
        "running",
      ]);
      await page.mouse.click(425, 250);
      await page.waitForFunction(() => window.state()[4] < 42);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
