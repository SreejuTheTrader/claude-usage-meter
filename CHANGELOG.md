# Changelog

All notable changes to this project are documented here.
Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [1.0.0] — 2026-06-13

### Added
- 5-hour session and 7-day weekly usage rings in the toolbar popup.
- Color thresholds: teal (< 65%), amber (65–89%), coral (≥ 90%).
- Live countdown to each limit's reset.
- Toolbar badge showing highest current utilization %.
- Raw data inspector for the unrounded values / schema debugging.
- Schema-agnostic capture of Claude.ai's internal usage data via `fetch`/`XHR`
  interception, with periodic refresh while a Claude tab is open.
- Local-first storage; no external network calls.
