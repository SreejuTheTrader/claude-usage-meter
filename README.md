# Claude Usage Meter

A tiny, open-source Chrome extension that shows your **claude.ai** usage at a glance — your 5-hour session and 7-day weekly limits, right in your toolbar, with a live countdown to each reset.

No account. No API key. No data leaves your machine.

![Claude Usage Meter popup](assets/preview.png)

> **Not affiliated with Anthropic.** This is a community tool that reads the same
> usage data the Claude.ai web app already receives in your browser. See
> [How it works](#how-it-works) and [Caveats](#caveats).

## Features

- **Two rings, one glance** — 5-hour session and 7-day weekly utilization, colored teal → amber → coral as you approach the limit.
- **Live reset countdown** — know exactly when each limit refreshes.
- **Toolbar badge** — your highest current utilization %, always visible, color-coded.
- **Raw inspector** — see the exact data Claude.ai sent, in case you want the unrounded numbers (or the field names change).
- **Local-first & private** — `storage` + access to `claude.ai` only. Nothing is sent to any server.
- **Manifest V3**, dependency-free, ~35 KB.

## Install (load unpacked)

1. Download or clone this repo, and unzip it somewhere permanent (Chrome loads
   the extension live from this folder — don't delete or move it afterward).
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and select the `claude-usage-meter` folder (the one
   with `manifest.json`).
5. Pin the extension (puzzle icon → pin) so the badge stays visible.
6. Open **claude.ai** and send any message. Your usage appears within a few seconds.

Works in Chrome, Edge, Brave, Arc, Opera, and other Chromium browsers.

## How it works

Claude.ai has **no documented public usage API**. But the web app itself receives
your usage from two undocumented internal sources:

1. a `/usage`-style endpoint it polls when the page loads, and
2. a `message_limit` object embedded in the message stream (SSE) returned when
   you send a message.

The extension wraps `fetch`/`XHR` in the page, reads any usage-shaped data that
flows through, and normalizes it into two simple buckets. It does **not** hardcode
the response schema, so if Anthropic changes field names it keeps working — and the
raw inspector still shows you everything.

```
interceptor.js (page) ──CustomEvent──▶ content.js (normalize) ──message──▶ background.js (badge + storage)
                                                                                      │
                                                                              popup.html/js (rings)
```

## Caveats

- The endpoints are **undocumented**; Anthropic can change them at any time. If the
  rings go blank, open **Raw data** to see what's coming through — that's where the
  parser in `content.js` would need a small tweak.
- The first reading appears only **after** the app fetches usage (page load and/or
  sending a message in the current tab).
- Percentages mirror Claude.ai's own values, which are themselves approximate.

## Permissions

| Permission | Why |
|------------|-----|
| `storage` | Keep your latest reading locally. |
| host: `https://claude.ai/*` | Read the usage data on that page. |

That's it. No analytics, no telemetry, no remote calls.

## Project layout

| File | Role |
|------|------|
| `manifest.json` | Extension config (MV3) |
| `interceptor.js` | Runs in the page, captures usage traffic |
| `content.js` | Normalizes captured data, refreshes it |
| `background.js` | Merges data, drives the toolbar badge |
| `popup.html` / `.css` / `.js` | The two-ring readout |
| `icons/` | Toolbar icons |

## Contributing

Issues and PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). The most useful
contribution right now is reporting the **Raw data** shape if your usage stops
rendering, so the parser can keep up with Claude.ai changes.

## License

[MIT](LICENSE) © 2026 M S Sreejith · [LinkedIn](https://www.linkedin.com/in/sreejithmsthetrader/) · [X](https://x.com/SreejuSDR)
