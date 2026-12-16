const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--disable-webgl", "--disable-dev-shm-usage"],
  });
  try {
    let p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on("console", (m) => {
      if (!m.text().includes("automatic fallback"))
        console.log(m.text().slice(0, 260));
    });
    p.on("pageerror", (e) => console.log(String(e).slice(0, 300)));
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url());
    });
    await p.route(
      "https://harbor-7-last-survivor.butterycycle130.chatgpt.site/**",
      (route) =>
        route.fulfill({
          path:
            "dist/" +
            (new URL(route.request().url()).pathname.slice(1) || "index.html"),
        }),
    );
    await p.route(/\/game\.js(?:\?|$)/, (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body:
          require("fs").readFileSync("dist/game.js", "utf8") +
          "\nwindow.advanceRound = () => {for(let i=0;i<810;i++){hp=100;tick(.1)} return monsters.filter(a=>a.b).map(a=>[a.b,a.life,a.p.asArray()])};window.finishRound=()=>{for(let a of [...monsters])hurt(a,10000);tick(.016)}",
      }),
    );
    await p.goto(
      "https://harbor-7-last-survivor.butterycycle130.chatgpt.site",
      { timeout: 60000 },
    );
    await p.waitForTimeout(3000);
    console.log(await p.locator("body").innerText());
    await p.click("#settings");
    await p.check("#stats");
    await p.click("#close");
    await p.click("#start");
    await p.locator("#hud").waitFor({ timeout: 24000 });
    console.log(await p.locator("body").innerText());

    const bosses = await p.evaluate(() => window.advanceRound());
    console.log("Bosses", bosses);
    require("assert").deepStrictEqual(
      bosses.map((a) => a[0]),
      [1, 2, 3, 4],
    );
    await p.evaluate(() => window.finishRound());
    await p.getByText("Harbor secured").waitFor({ timeout: 3000 });
    console.log(await p.locator("#report").innerText());
  } finally {
    await b.close();
  }
})();
