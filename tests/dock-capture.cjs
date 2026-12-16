const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const out = process.argv[2] || "/tmp/harbor-capture";
const mode = process.argv[3] || "cpu";
const dir = process.argv[4] || "dist";
(async () => {
 const args = mode === "cpu" ? ["--disable-webgl"] : ["--disable-features=WebGPU","--disable-gpu-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"];
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",args:[...args,"--no-zygote","--disable-dev-shm-usage"]});
 try {
 const page = await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
 const errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on("console",m=>{if(m.type()==="error" || /automatic fallback/.test(m.text())) console.log(m.text().slice(0,500));});
 const base = "https://harbor-7-last-survivor.butterycycle130.chatgpt.site/";
 await page.route(base+"**",route=>route.fulfill({path:dir+"/"+(new URL(route.request().url()).pathname.slice(1)||"index.html")}));
 await page.route(/\/game\.js(?:\?|$)/, async route => route.fulfill({contentType:"text/javascript",body:
 fs.readFileSync(dir+"/game.js","utf8")+
 '\nwindow.dockCapture=(x,y,z,yaw,pitch)=>{cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0);cam.getViewMatrix(true);if(cpu)draw(t,monsters,0,0,false,[]);else{s.render();s.render();}return {cpu,meshes:s.meshes.length,engine:engine.getClassName(),ready:s.isReady(),road:s.getMeshByName("quay").material.getClassName(),scan:!!s.getTransformNodeByName("dock-barrier-appearance")};};window.dockBarrierCheck=()=>{const mount=s.getTransformNodeByName("dock-barrier-appearance");const proxy=mount.parent;const start=mount.isEnabled()&&!proxy.isVisible&&port.solid.includes(proxy);port.smash(proxy);const broken=!mount.isEnabled()&&!port.solid.includes(proxy);port.reset();return [start,broken,mount.isEnabled()&&port.solid.includes(proxy)];};'
 }));
 if(mode!=="cpu") await page.addInitScript(()=>localStorage.setItem("quality","Low"));
 await page.goto(base);
 await page.click("#start");await page.locator("#hud").waitFor({timeout:36000});await page.locator("#clock").getByText("00:01").waitFor({timeout:20000});
 await page.keyboard.press("p");
 await page.addStyleTag({content:"#menu,#hud,#notice,#vitals,#build-proof,#h7-fx-status {display:none!important}"});
 await page.waitForTimeout(120);
 for(const [key,...coords] of [["entry",0,1.68,-26,0,.03],["close",6.15,1.68,-22.3,.72,.11],["road",0,1.68,-22,0,.29]]){
  const data=await page.evaluate(v=>window.dockCapture(...v),coords);
  console.log(key,data);
  assert.equal(data.cpu,mode==="cpu");
  await page.screenshot({path:out+"-"+key+".jpg",quality:90,timeout:25000});
 }
 if (mode === "gl" && process.argv.includes("--scan")) assert.deepEqual(await page.evaluate(()=>window.dockBarrierCheck()), [true,true,true]);
 assert.deepEqual(errors,[]);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
