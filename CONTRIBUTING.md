# Contributing

Thanks for helping out! This is a small, dependency-free Manifest V3 extension —
no build step, no toolchain. Edit the files and reload.

## Dev loop

1. Clone the repo.
2. `chrome://extensions` → **Developer mode** → **Load unpacked** → select the folder.
3. Make a change, then hit the **reload** icon on the extension card.
4. For popup changes: close and reopen the popup.
   For content/interceptor changes: reload the claude.ai tab.
   For background changes: use the **service worker** link on the extension card
   to inspect logs.

## Most wanted

Claude.ai's usage data is undocumented and can change. The single most useful
contribution is keeping the parser current:

- If your rings stop populating, open the popup → **Raw data**, copy the JSON,
  and open an issue with it (redact anything you consider sensitive).
- The normalizer lives in `content.js` (`normalize()`), and the capture filter
  lives in `interceptor.js` (`looksLikeUsage()` + the `RELEVANT` regex).

## Guidelines

- Keep it dependency-free and local-first. No analytics, no remote calls, no new
  permissions without a clear reason in the PR description.
- Match the existing plain-JS style (no framework, no bundler).
- Test on at least Chrome before opening a PR; note other browsers if you checked them.
- One focused change per PR is easier to review than a grab-bag.

## Reporting bugs

Open an issue with: browser + version, what you expected, what happened, and the
**Raw data** payload if it's a parsing problem.
