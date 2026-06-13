/*
 * background.js  (MV3 service worker)
 *
 * Owns chrome.storage + the toolbar badge. Merges incoming partial usage
 * snapshots so a session reading from one payload and a weekly reading from
 * another both persist.
 */

function colorFor(pct) {
  if (pct == null) return "#6E7681";   // unknown / grey
  if (pct >= 90) return "#F77268";      // coral  — almost out
  if (pct >= 65) return "#E3B341";      // amber  — heads up
  return "#3FB68B";                      // teal   — plenty left
}

function merge(prev, next) {
  var m = prev || { session: {}, weekly: {} };
  m.session = m.session || {};
  m.weekly = m.weekly || {};
  ["session", "weekly"].forEach(function (b) {
    if (next[b]) {
      if (next[b].pct != null) m[b].pct = next[b].pct;
      if (next[b].resetsAt != null) m[b].resetsAt = next[b].resetsAt;
    }
  });
  if (next.remaining != null) m.remaining = next.remaining;
  m.updatedAt = next.updatedAt || Date.now();
  if (next.raw != null) m.raw = next.raw;
  return m;
}

function paintBadge(usage) {
  var s = usage && usage.session ? usage.session.pct : null;
  var w = usage && usage.weekly ? usage.weekly.pct : null;
  var top = null;
  if (s != null) top = s;
  if (w != null) top = top == null ? w : Math.max(top, w);

  if (top == null) {
    chrome.action.setBadgeText({ text: "" });
    return;
  }
  chrome.action.setBadgeBackgroundColor({ color: colorFor(top) });
  chrome.action.setBadgeText({ text: String(top) });
}

chrome.runtime.onMessage.addListener(function (msg) {
  if (!msg || msg.type !== "cum:usage" || !msg.data) return;
  chrome.storage.local.get("usage", function (res) {
    var merged = merge(res.usage, msg.data);
    chrome.storage.local.set({ usage: merged }, function () {
      paintBadge(merged);
    });
  });
});

// Repaint badge on startup from whatever we last stored.
chrome.runtime.onStartup.addListener(function () {
  chrome.storage.local.get("usage", function (res) { paintBadge(res.usage); });
});
chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.get("usage", function (res) { paintBadge(res.usage); });
});
