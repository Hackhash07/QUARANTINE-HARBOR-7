const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--disable-webgl"],
  });
  try {
    for (const mode of process.argv.length > 2
      ? process.argv.slice(2)
      : ["compat", "cpu", "missing", "engine", "stall"]) {
      const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
      const errors = [];
      p.on("pageerror", (e) => {
        console.log(e.stack?.slice(0, 320));
        errors.push(e.message);
      });
      const base =
        "https://harbor-7-last-survivor.butterycycle130.chatgpt.site/";
      const requests = [];
      await p.route(base + "**", (route) => {
        const name =
          new URL(route.request().url()).pathname.slice(1) || "index.html";
        requests.push(name);
        if (mode === "stall" && name === "game.js") return;
        if (mode === "missing" && name === "rapier.mjs") return route.abort();
        if (mode === "engine" && name === "babylon.js") return route.abort();
        return route.fulfill({ path: "dist/" + name });
      });
      const time = Date.now();
      await p.goto(base + (mode === "compat" ? "compat.html" : ""), {
        waitUntil: "commit",
      });
      await p.locator("#start").click({ timeout: 5000, noWaitAfter: true });
      try {
        await p.locator("#hud").waitFor({ timeout: 22500 });
        await p.locator("#clock").getByText("00:01").waitFor({ timeout: 5000 });
        console.log(
          mode,
          p.url(),
          Date.now() - time,
          "ms",
          await p.locator("#hud").innerText(),
        );
        await p.mouse.click(550, 350);
        await p.waitForFunction(
          () => !document.getElementById("count").textContent.startsWith("42"),
          null,
          { timeout: 3000 },
        );
        if (mode === "compat") {
          await p.keyboard.down("w");
          await p.waitForTimeout(400);
          await p.keyboard.up("w");
          await p.keyboard.press("5");
          await p.getByText("RPG-9 LEVIATHAN").waitFor({ timeout: 3000 });
          await p.keyboard.press("p");
          await p.getByText("Paused").waitFor({ timeout: 3000 });
          await p.click("#start");
          await p.locator("#menu").waitFor({ state: "hidden" });
        }
        if (mode === "compat")
          assert(
            !requests.some(
              (f) =>
                f.endsWith(".mjs") ||
                f.endsWith(".glb") ||
                f === "babylon.js" ||
                f === "recast.es6.js",
            ),
          );
        assert.equal(errors.length, 0);
      } catch (e) {
        console.log(
          p.url(),
          await p.locator("body").innerText(),
          requests.slice(0, 20),
        );
        throw e;
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
