/*
 * interceptor.js  (runs in the page's MAIN world, at document_start)
 *
 * claude.ai has no documented public usage API. But the web app itself
 * receives your usage from two places:
 *   1. an internal "/usage"-style endpoint it polls on load, and
 *   2. a "message_limit" object embedded in the message stream (SSE)
 *      returned when you send a message.
 *
 * Rather than hardcode a schema that Anthropic can change at any time, we
 * wrap fetch + XHR and forward any response that *looks like* usage data to
 * the isolated content script via a CustomEvent. The content script does the
 * parsing and talks to the extension. This way we capture the real endpoint
 * and the real shape, whatever they are today.
 */
(function () {
  "use strict";

  function emit(payload, sourceUrl, isStream) {
    try {
      window.dispatchEvent(
        new CustomEvent("cum:usage-data", {
          detail: { payload: payload, sourceUrl: sourceUrl, isStream: !!isStream, at: Date.now() }
        })
      );
    } catch (e) {
      /* swallow */
    }
  }

  // Cheap pre-filter so we don't JSON.parse every response body.
  function looksLikeUsage(text) {
    if (!text || text.length > 2_000_000) return false;
    return /message_limit|messageLimit|utilization|five_hour|seven_day|resets_at|resetsAt/i.test(text);
  }

  function handleText(text, url, isStream) {
    if (!looksLikeUsage(text)) return;

    // Whole-body JSON (the /usage poll)
    try {
      const obj = JSON.parse(text);
      emit(obj, url, isStream);
      return;
    } catch (e) {
      /* not whole-body JSON; treat as SSE below */
    }

    // SSE: scan "data: {...}" lines for message_limit-bearing objects
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^data:\s*(\{.*\})\s*$/);
      if (m) {
        try {
          const obj = JSON.parse(m[1]);
          if (looksLikeUsage(m[1])) emit(obj, url, true);
        } catch (e) {
          /* ignore partial frames */
        }
      }
    }
  }

  function urlOf(input) {
    try {
      if (typeof input === "string") return input;
      if (input && input.url) return input.url;
      return String(input || "");
    } catch (e) {
      return "";
    }
  }

  const RELEVANT = /(usage|completion|message|chat_conversations)/i;

  // ---- patch fetch ----
  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function () {
      const res = await origFetch.apply(this, arguments);
      try {
        const url = urlOf(arguments[0]);
        if (RELEVANT.test(url)) {
          const ct = (res.headers && res.headers.get("content-type")) || "";
          const clone = res.clone(); // never disturb the app's own copy
          if (ct.indexOf("text/event-stream") !== -1 && clone.body) {
            pumpStream(clone, url);
          } else {
            clone.text().then(function (t) { handleText(t, url, false); }).catch(function () {});
          }
        }
      } catch (e) {
        /* swallow */
      }
      return res;
    };
  }

  async function pumpStream(clone, url) {
    try {
      const reader = clone.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const r = await reader.read();
        if (r.done) break;
        buf += dec.decode(r.value, { stream: true });
        let idx;
        while ((idx = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          const m = line.match(/^data:\s*(\{.*\})\s*$/);
          if (m && looksLikeUsage(m[1])) {
            try { emit(JSON.parse(m[1]), url, true); } catch (e) {}
          }
        }
      }
    } catch (e) {
      /* stream ended / aborted */
    }
  }

  // ---- patch XHR (belt and suspenders) ----
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__cum_url = url;
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    try {
      const self = this;
      this.addEventListener("load", function () {
        try {
          const url = self.__cum_url || "";
          if (RELEVANT.test(url) && typeof self.responseText === "string") {
            handleText(self.responseText, url, false);
          }
        } catch (e) {}
      });
    } catch (e) {}
    return origSend.apply(this, arguments);
  };
})();
