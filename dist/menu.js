const $ = (id) => document.getElementById(id);
for (let name of ["sense", "quality", "volume", "stats"]) {
  const el = $(name);
  let v;
  try {
    v = localStorage.getItem(name);
  } catch {}
  if (v != null) name == "stats" ? (el.checked = v == "true") : (el.value = v);
  el.onchange = () => {
    try {
      localStorage.setItem(name, name == "stats" ? el.checked : el.value);
    } catch {}
    window.configure?.();
  };
}
for (let name of ["controls", "settings"])
  $(name).onclick = () => {
    $("guide").hidden = name != "controls";
    $("options").hidden = name != "settings";
    $("panel").showModal();
  };
$("close").onclick = () => $("panel").close();
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("sound").onclick = () => {
  $("sound").classList.toggle("muted");
  window.configure?.();
};
const lightweight = document.documentElement.hasAttribute("data-compat");
let timer,
  active = false,
  online = false,
  failed = false,
  stage = "Starting engine",
  started;
window.phase = (name) => {
  stage = name;
  if (!online) $("status").textContent = name.toUpperCase();
};
window.stopWaiting = () => {
  clearInterval(timer);
  active = false;
};
window.gameReady = () => {
  failed = false;
  online = true;
  stopWaiting();
  $("quick").hidden = true;
  $("status").textContent = lightweight
    ? "COMPATIBILITY MODE"
    : "SYSTEM ONLINE";
};
function openCompat() {
  const next = new URL("compat.html", location.href);
  if (window.queued) next.searchParams.set("start", "1");
  location.replace(next);
}
window.recover = () => {
  if (online) return;
  stopWaiting();
  if (!lightweight) {
    openCompat();
    return;
  }
  failed = true;
  $("status").textContent =
    "Game download interrupted. Check connection and retry.";
  $("label").textContent = "Retry";
};
window.waitForGame = () => {
  if (active || online) return;
  active = true;
  started = performance.now();
  $("quick").hidden = lightweight;
  function update() {
    const sec = Math.floor((performance.now() - started) / 1000);
    $("label").textContent = "Loading " + sec + "s";
    $("status").textContent = stage.toUpperCase();
    if (sec >= (lightweight ? 18 : 12)) recover();
  }
  timer = setInterval(update, 500);
  update();
};
$("quick").onclick = (e) => {
  e.preventDefault();
  openCompat();
};
$("start").onclick = () => {
  if (failed) {
    location.reload();
    return;
  }
  if (window.play) play();
  else {
    window.queued = true;
    waitForGame();
  }
};
$("exit").onclick = () => location.replace(location.pathname);
window.addEventListener(
  "error",
  (event) => {
    if (!online && event.target?.tagName === "SCRIPT") recover();
  },
  true,
);
window.onerror = (msg, url, line) => {
  if (!online && window.queued) {
    recover();
    return;
  }
  $("status").textContent = String(msg).slice(0, 95) + " " + line;
};
if (lightweight && new URLSearchParams(location.search).has("start")) {
  window.queued = true;
  waitForGame();
}
