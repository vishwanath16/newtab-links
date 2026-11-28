const $ = (id) => document.getElementById(id);

let state = { enabled: true, allowed: [] };
let host = null; // current site, or null if unavailable

const norm = (h) => String(h || "").toLowerCase().replace(/^www\./, "");
const matches = (h, list) => list.some((s) => h === s || h.endsWith("." + s));

function save(patch) {
  Object.assign(state, patch);
  chrome.storage.sync.set(patch);
  render();
}

function setSite(on) {
  if (!host) return;
  const without = state.allowed.filter((s) => !(host === s || host.endsWith("." + s)));
  save({ allowed: on ? [...without, host].sort() : without });
}

function render() {
  $("master").checked = state.enabled;
  $("body").classList.toggle("off", !state.enabled);

  if (host) {
    const on = matches(host, state.allowed);
    $("host").textContent = host;
    $("site-switch").style.display = "";
    $("site").checked = on;
    $("site-hint").textContent = on
      ? "Links on this site open in a new tab."
      : "Off here. Turn on to open links in a new tab.";
  } else {
    $("host").textContent = "Not available on this page";
    $("site-switch").style.display = "none";
    $("site-hint").textContent = "Reload the page if it's a normal website.";
  }

  $("empty").textContent = state.allowed.length ? "" : "None yet. It's off on every site.";

  const ul = $("list");
  ul.textContent = "";
  for (const s of state.allowed) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = s;
    const rm = document.createElement("button");
    rm.textContent = "×";
    rm.title = "Remove " + s;
    rm.addEventListener("click", () => save({ allowed: state.allowed.filter((x) => x !== s) }));
    li.append(name, rm);
    ul.append(li);
  }
}

$("master").addEventListener("change", (e) => save({ enabled: e.target.checked }));
$("site").addEventListener("change", (e) => setSite(e.target.checked));

// Load settings, then ask the active tab's content script which site it is on
chrome.storage.sync.get(state, (v) => {
  state = v;
  render();
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab) return;
    chrome.tabs.sendMessage(tab.id, { type: "getHost" }, { frameId: 0 }, (res) => {
      void chrome.runtime.lastError; // no content script on this page (e.g. chrome:// pages)
      if (res && res.host) { host = norm(res.host); render(); }
    });
  });
});
