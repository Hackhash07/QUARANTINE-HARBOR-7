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
$("start").onclick = () => {
  if (window.play) play();
  else {
    $("label").textContent = "Loading…";
    window.queued = true;
  }
};
$("exit").onclick = () => location.reload();
window.onerror = (msg, url, line) => {
  $("status").textContent = String(msg).slice(0, 95) + " " + line;
};
