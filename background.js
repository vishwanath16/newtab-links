const DEFAULTS = { enabled: true, allowed: [] };

function updateBadge(enabled) {
  chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
  chrome.action.setBadgeBackgroundColor({ color: "#888888" });
}

// Fill in missing settings and drop keys from older versions (mode/blocked).
// The allowed list starts empty, so the extension is off on every site until the user enables one.
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(DEFAULTS, (v) => {
    chrome.storage.sync.set({ enabled: v.enabled, allowed: v.allowed });
    chrome.storage.sync.remove(["mode", "blocked"]);
    updateBadge(v.enabled);
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.sync.get({ enabled: true }, (v) => updateBadge(v.enabled));
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) updateBadge(changes.enabled.newValue);
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "open" && msg.url) {
    const props = { url: msg.url, active: true };
    if (sender.tab) {
      props.openerTabId = sender.tab.id;
      props.index = sender.tab.index + 1;
    }
    chrome.tabs.create(props);
  }
});
