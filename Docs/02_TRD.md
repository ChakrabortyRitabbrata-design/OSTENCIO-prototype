# OSTENCIO — Technical Requirements Document (TRD)

## 1. Stack
| Area | Choice |
|---|---|
| Shell / UI | Electron, React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn, Pydantic v2 |
| Data | SQLite, SQLAlchemy 2.0, Alembic **(decision)** |
| Media tools | FFmpeg / FFprobe (bundled; review licence, prefer LGPL build) |
| Native helper | C# on a current .NET LTS, Win32 via P/Invoke |
| Tests | Pytest, Vitest, Playwright, xUnit |
| Tooling | pnpm, uv **(decision)**; PyInstaller for packaging **(proposed)** |

Pin exact versions in lockfiles at M0.

## 2. Process model
| Process | Role |
|---|---|
| Electron main | Starts backend; owns tray, app windows and **wallpaper windows** (player host) |
| Electron renderer | React UI |
| Player renderers | One hidden-then-shown BrowserWindow per active wallpaper |
| Python backend | State owner: library, settings, policies, orchestration |
| Windows helper | Attaches windows to the desktop; reports system events |

**Important:** Python cannot create Electron windows. Electron main therefore opens a WebSocket to the backend (`/ws/host`) and executes player commands:

1. Backend sends `player.load` (media URL, scaling, volume).
2. Electron main creates a hidden window, loads the media, replies `player.ready` with the native window handle (HWND).
3. Backend asks the helper to `attach` that HWND.
4. On success, backend sends `player.show`; on failure or timeout, `player.destroy` and the previous wallpaper stays.

## 3. Startup and shutdown
- Electron main picks a free port and random 256-bit token, passes both to the backend by environment variable.
- Backend starts the helper with a random pipe name, restricted to the current user.
- Single-instance lock. If the parent process dies, backend and helper exit.
- On quit: detach players, restore the desktop, stop children.

## 4. Security
- Bind to `127.0.0.1` only. Require the token on every HTTP request and as the first WebSocket message. Reject unexpected `Origin` and `Host` headers.
- Never log the token.
- Electron: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, narrow preload API, strict CSP, block navigation and new windows.
- Media is served through a custom `ostencio-media://` protocol by wallpaper ID, with range-request support. Renderers never receive arbitrary file access.
- Run FFprobe/FFmpeg with argument arrays (no shell), timeouts and local-file protocols only.
- Web wallpapers: separate session partition, no preload beyond a minimal bridge, network and permissions denied, paths confined to the wallpaper folder.

## 5. Desktop integration (main risk)
Windows has two layouts that must be detected at runtime:

| Layout | Approach to validate in M1 |
|---|---|
| Classic (Windows 10, Windows 11 before 24H2) | Send `0x052C` to Progman; parent the player into the `WorkerW` behind the icon layer |
| Raised desktop (Windows 11 24H2 and later) | `SHELLDLL_DefView` and `WorkerW` are children of Progman; attach a layered child of Progman below the icons and above `WorkerW` |

These rely on undocumented shell behaviour. Keep all of it inside the helper, behind `attach`/`detach`. M1 must prove that an **Electron GPU-rendered window** works in both layouts, at mixed DPI. If it does not, evaluate a native player (for example mpv) before building the runtime.

## 6. Playback
- HTML5 `<video loop muted playsinline>`; mute by default **(proposed)**.
- Disable background throttling and test occlusion handling so hidden-behind-icons windows keep playing.
- Supported in MVP: MP4 (H.264), WebM (VP8, VP9, AV1). HEVC and other codecs are reported as unsupported.
- Pause uses reasons (`user`, `fullscreen`, `locked`, `battery`). Playback runs only when the reason set is empty, so automatic resume never overrides a user pause.
- FastAPI never decodes or streams video frames.

## 7. Errors and recovery
| Failure | Response |
|---|---|
| Player renderer crash | Recreate, at most 3 times in 60 s, then stop and report |
| Helper exit | Restart, reattach active players |
| Explorer restart | Helper detects `TaskbarCreated`; rediscover layout and reattach |
| Display change | Re-enumerate and reposition |
| Missing media file | Mark wallpaper `missing`; do not apply |
| Backend exit | Electron restarts it and restores state |

## 8. Observability and testing
Rotating local logs in `%LOCALAPPDATA%\OSTENCIO\logs`, without tokens. Unit and integration tests run in CI on Windows; desktop placement is tested manually on the matrix: Windows 10 22H2, Windows 11 23H2 (classic), 24H2 or later (raised), single and mixed-DPI displays.
