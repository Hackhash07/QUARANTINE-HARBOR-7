const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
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

    await p.keyboard.press("=");
    for (let i = 0; i < 40; i++) {
      await p.waitForTimeout(1000);
      const tm = await p.locator("#clock").innerText();
      console.log(
        tm,
        await p.locator("#health").innerText(),
        await p.locator("#count").innerText(),
      );
      if (!(await p.locator("#menu").isHidden())) {
        console.log(await p.locator("body").innerText());
        break;
      }
      if (tm >= "00:21") break;
      if (["00:04", "00:08", "00:12", "00:15"].includes(tm))
        await p.mouse.click(640, 360);
      if (tm === "00:13") await p.keyboard.press("q");
      if (tm === "00:17") await p.keyboard.press("g");
    }
    await p.screenshot({ path: "captures/brineback.jpg", quality: 95 });
    console.log(await p.locator("body").innerText());
    await p
      .getByText("Signal lost", { exact: true })
      .waitFor({ timeout: 55000 });
    console.log(await p.locator("#report").innerText());
    await p.click("#start");
    await p.locator("#hud").waitFor({ timeout: 14000 });
    console.log(await p.locator("body").innerText());
  } finally {
    await b.close();
  }
})();
