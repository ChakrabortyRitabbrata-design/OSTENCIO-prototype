# OSTENCIO — Implementation Plan

Work in milestone order. No dates are given, since team size and available hours are unknown.

## M0 — Foundation
- [x] Repo structure, pnpm and uv, lockfiles, lint, format, CI on Windows
- [x] Electron + React shell with secure defaults
- [x] FastAPI health endpoint with token auth; Electron starts and stops it
- [x] Shared API/WS/pipe contracts in `shared/`

**Done when:** one command launches app and API, tests pass, no orphan processes remain.

## M1 — Windows integration (go/no-go)
- [ ] Helper prints the desktop layout (classic or raised)
- [ ] Attach a plain Win32 test window, then an Electron window playing video
- [ ] Test matrix in TRD §8, including mixed DPI and Explorer restart
- [ ] Write the findings in `docs/decisions/001-desktop-host.md`

**Done when:** video renders behind clickable icons on every matrix entry. **If Electron fails,** prototype a native player and revise the TRD before M2.

## M2 — Runtime
- [ ] `/ws/host` channel and named pipe protocol
- [ ] Wallpaper manager, player interface, state machine, pause reasons
- [ ] Atomic apply/replace with timeouts

**Done when:** a test wallpaper starts, replaces and stops reliably; state machine is unit tested.

## M3 — Video MVP
- [ ] `ostencio-media://` protocol with range requests
- [ ] Video player, looping, pause, mute, volume, stop

**Done when:** a local video runs as wallpaper and all controls work.

## M4 — Library
- [ ] Database and migrations
- [ ] Import pipeline (FFprobe, hash, copy, thumbnail)
- [ ] Library grid, preview, rename, remove

**Done when:** the library survives restart and bad files are rejected cleanly.

## M5 — Controls and basic recovery
- [ ] Settings, tray, single instance, restore last wallpaper
- [ ] Recovery for player crash, helper exit, Explorer restart (pulled forward from M8 because the MVP requires it)

**Done when:** MVP P0 criteria in the PRD pass.

## M6 — Image/GIF
- [ ] Image and GIF player, four scaling modes

## M7 — Multi-monitor
- [ ] Stable monitor identity, per-monitor assignment, hot-plug

## M8 — Performance
- [ ] Baseline CPU, memory, GPU; set budgets
- [ ] Fullscreen, lock and battery policies; 8-hour soak

## M9 — Web wallpapers
- [ ] Sandbox per TRD §4, manifest format, extension contract, security tests

## M10 — Release
- [ ] Bundle backend, helper and FFmpeg; installer and uninstaller
- [ ] Code signing **(proposed)**, licence notices, clean-machine test

**MVP release = M0–M6 plus the packaging tasks of M10.**

## Definition of done (every task)
Acceptance criteria met, tests added, lint and tests pass, errors handled, docs and contracts updated.

## MVP checklist
- [ ] Install and launch on Windows
- [ ] Import a supported video and see it in the library
- [ ] Apply it behind desktop icons
- [ ] Pause, resume, mute and stop
- [ ] Restart without losing the library
- [ ] Recover from basic player or desktop-host failures
- [ ] Image and GIF wallpapers with scaling
