# Publishing

## 1. Put it on GitHub

From inside the `claude-usage-meter` folder:

```bash
git init
git add .
git commit -m "Claude Usage Meter v1.0.0"
git branch -M main
git remote add origin https://github.com/<you>/claude-usage-meter.git
git push -u origin main
```

Then paste that repo URL into your LinkedIn / X posts (the `[your repo link]` slot).

> The copyright lines in `LICENSE` and `README.md` are set to **M S Sreejith**.
> If you'd like to add links (e.g. LinkedIn/GitHub) next to your name in the
> README footer, edit the last line of `README.md` before pushing.

## 2. (Optional) Chrome Web Store

Loading unpacked is enough for most users. If you want a one-click install listing:

1. Register a developer account at the
   [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   (one-time fee applies).
2. Zip the **contents** of the `claude-usage-meter` folder (not the parent folder):
   ```bash
   cd claude-usage-meter
   zip -r ../claude-usage-meter-store.zip . -x ".git/*" "*.zip"
   ```
3. Upload the zip, fill in the listing (use the text from `README.md` and the
   `assets/preview.png` screenshot), and submit for review.

### A note on store review

Extensions that read another site's internal traffic sometimes draw extra
scrutiny during review. Be upfront in the listing: describe exactly what data it
reads, that it stays on-device, and link to this repo so reviewers can see the
source. Keeping permissions minimal (`storage` + `claude.ai` host only) helps.
