/*
 * content.js  (isolated world, has chrome.* APIs)
 *
 * Listens for usage payloads captured by interceptor.js, normalizes them into
 * a stable shape, and hands them to the background service worker (which owns
 * storage + the toolbar badge). Also re-fetches the last seen usage endpoint
 * periodically so the numbers stay fresh while a Claude tab is open.
 */
(function () {
  "use strict";

  var lastUsageUrl = null;

  function toMs(t) {
    if (t == null) return null;
    if (typeof t === "number") return t < 2e10 ? Math.round(t * 1000) : Math.round(t); // sec vs ms
    var n = Date.parse(t);
    return isNaN(n) ? null : n;
  }

  function pctFrom(node) {
    var u = node.utilization;
    if (u == null) u = node.usage;
    if (u == null) u = node.used;
    if (u == null) return null;
    if (typeof u !== "number") return null;
    if (u <= 1) u = u * 100;
    return Math.max(0, Math.min(100, Math.round(u)));
  }

  // Walk the payload and slot anything usage-shaped into session / weekly.
  function normalize(payload) {
    var out = {
      session: { pct: null, resetsAt: null },
      weekly: { pct: null, resetsAt: null },
      remaining: null,
      updatedAt: Date.now(),
      raw: payload
    };

    function walk(node, key) {
      if (!node || typeof node !== "object") return;
      var pk = (key || "").toLowerCase();
      var hasUtil = "utilization" in node || "usage" in node || "used" in node;
      var reset = node.resets_at != null ? node.resets_at
                : node.resetsAt != null ? node.resetsAt
                : node.reset_at != null ? node.reset_at
                : node.resetAt != null ? node.resetAt
                : null;

      if (hasUtil || reset != null) {
        var bucket = /seven|7d|7_day|week/.test(pk) ? "weekly"
                   : /five|5h|5_hour|session|hour/.test(pk) ? "session"
                   : null;
        if (bucket) {
          var p = pctFrom(node);
          if (p != null) out[bucket].pct = p;
          var r = toMs(reset);
          if (r != null) out[bucket].resetsAt = r;
        }
      }
      if (typeof node.remaining === "number") out.remaining = node.remaining;

      for (var k in node) {
        if (Object.prototype.hasOwnProperty.call(node, k)) walk(node[k], k);
      }
    }
    walk(payload, "");

    // message_limit live event: its reset is the rolling 5-hour session.
    var ml = payload && (payload.message_limit || payload.messageLimit);
    if (ml && out.session.resetsAt == null) {
      var r = toMs(ml.resetsAt != null ? ml.resetsAt : ml.resets_at);
      if (r != null) out.session.resetsAt = r;
    }

    var any = out.session.pct != null || out.session.resetsAt != null ||
              out.weekly.pct != null || out.weekly.resetsAt != null ||
              out.remaining != null;
    return any ? out : null;
  }

  function send(normalized) {
    try {
      chrome.runtime.sendMessage({ type: "cum:usage", data: normalized });
    } catch (e) {
      /* service worker asleep; it will read storage on wake */
    }
  }

  window.addEventListener("cum:usage-data", function (ev) {
    try {
      var d = ev.detail || {};
      if (d.sourceUrl && /usage/i.test(d.sourceUrl) && !d.isStream) {
        lastUsageUrl = d.sourceUrl; // the real endpoint — reuse it for refresh
      }
      var norm = normalize(d.payload);
      if (norm) send(norm);
    } catch (e) {}
  });

  // Periodic refresh: re-hit the exact endpoint the app used (same-origin,
  // your session cookie rides along automatically). Schema-agnostic.
  function refresh() {
    if (!lastUsageUrl || document.hidden) return;
    fetch(lastUsageUrl, { credentials: "include", headers: { accept: "application/json" } })
      .then(function (r) { return r.ok ? r.text() : null; })
      .then(function (t) {
        if (!t) return;
        try {
          var norm = normalize(JSON.parse(t));
          if (norm) send(norm);
        } catch (e) {}
      })
      .catch(function () {});
  }
  setInterval(refresh, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
})();
