/* popup.js — renders the stored usage snapshot and ticks the countdowns. */
(function () {
  "use strict";

  var CIRC = 326.726; // 2 * Math.PI * 52
  var usage = null;
  var tick = null;

  function colorFor(pct) {
    if (pct == null) return getCss("--grey");
    if (pct >= 90) return getCss("--high");
    if (pct >= 65) return getCss("--mid");
    return getCss("--low");
  }
  function getCss(v) {
    return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  }

  function fmtCountdown(ms) {
    if (ms == null) return "resets in —";
    var diff = ms - Date.now();
    if (diff <= 0) return "resetting…";
    var s = Math.floor(diff / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60);   s -= m * 60;
    if (d > 0) return "resets in " + d + "d " + h + "h";
    if (h > 0) return "resets in " + h + "h " + pad(m) + "m";
    if (m > 0) return "resets in " + m + "m " + pad(s) + "s";
    return "resets in " + s + "s";
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  function fmtFreshness(updatedAt) {
    if (!updatedAt) return "";
    var s = Math.floor((Date.now() - updatedAt) / 1000);
    if (s < 5) return "just now";
    if (s < 60) return s + "s ago";
    var m = Math.floor(s / 60);
    if (m < 60) return m + "m ago";
    var h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    return Math.floor(h / 24) + "d ago";
  }

  function paintGauge(bucket) {
    var data = usage && usage[bucket] ? usage[bucket] : {};
    var pct = data.pct;
    var dial = document.getElementById("dial-" + bucket);
    var pctEl = document.getElementById("pct-" + bucket);
    var resetEl = document.getElementById("reset-" + bucket);

    var color = colorFor(pct);
    dial.style.stroke = color;
    if (pct == null) {
      dial.style.strokeDashoffset = CIRC;
      pctEl.textContent = "—";
    } else {
      dial.style.strokeDashoffset = CIRC * (1 - pct / 100);
      pctEl.innerHTML = pct + '<span class="unit">%</span>';
    }
    resetEl.textContent = fmtCountdown(data.resetsAt);
  }

  function render() {
    var hasData =
      usage &&
      ((usage.session && (usage.session.pct != null || usage.session.resetsAt != null)) ||
       (usage.weekly && (usage.weekly.pct != null || usage.weekly.resetsAt != null)) ||
       usage.remaining != null);

    document.getElementById("cluster").hidden = !hasData;
    document.getElementById("empty").hidden = !!hasData;

    if (!hasData) {
      document.getElementById("freshness").textContent = "";
      document.getElementById("freshness").className = "freshness";
      document.getElementById("raw-toggle").hidden = true;
      return;
    }

    paintGauge("session");
    paintGauge("weekly");

    // remaining-messages fallback line
    var remEl = document.getElementById("remaining");
    if (usage.remaining != null) {
      remEl.hidden = false;
      remEl.innerHTML = "<strong>" + usage.remaining + "</strong> messages left this session";
    } else {
      remEl.hidden = true;
    }

    // freshness dot
    var f = document.getElementById("freshness");
    var age = Date.now() - (usage.updatedAt || 0);
    f.textContent = fmtFreshness(usage.updatedAt);
    f.className = "freshness " + (age < 60000 ? "live" : age < 600000 ? "stale" : "");

    document.getElementById("raw-toggle").hidden = !usage.raw;
  }

  function load() {
    chrome.storage.local.get("usage", function (res) {
      usage = res.usage || null;
      render();
    });
  }

  // wiring
  document.getElementById("open").addEventListener("click", function () {
    chrome.tabs.create({ url: "https://claude.ai/" });
  });

  var rawShown = false;
  document.getElementById("raw-toggle").addEventListener("click", function () {
    rawShown = !rawShown;
    var pre = document.getElementById("raw");
    pre.hidden = !rawShown;
    this.textContent = rawShown ? "Hide raw" : "Raw data";
    if (rawShown && usage && usage.raw) {
      pre.textContent = JSON.stringify(usage.raw, null, 2);
    }
  });

  // refresh storage + rerender, and tick countdowns once a second
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "local" && changes.usage) {
      usage = changes.usage.newValue;
      render();
    }
  });

  load();
  tick = setInterval(function () {
    if (!usage) return;
    document.getElementById("reset-session").textContent =
      fmtCountdown(usage.session ? usage.session.resetsAt : null);
    document.getElementById("reset-weekly").textContent =
      fmtCountdown(usage.weekly ? usage.weekly.resetsAt : null);
    var f = document.getElementById("freshness");
    if (usage.updatedAt) f.textContent = fmtFreshness(usage.updatedAt);
  }, 1000);

  window.addEventListener("unload", function () { if (tick) clearInterval(tick); });
})();
