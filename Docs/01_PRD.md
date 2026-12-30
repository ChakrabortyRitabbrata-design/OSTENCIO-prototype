# OSTENCIO — Product Requirements Document (PRD)

Version 1.0 · 30 December 2026 · Source: project plan. Items marked **(proposed)** are additions for the owner to confirm.

## 1. Summary
OSTENCIO is a Windows desktop app that plays video, image, GIF and (later) interactive web wallpapers behind the desktop icons. It is local-only: no account, no cloud.

## 2. Problem
Windows offers limited control over animated wallpapers. Users want to use their own media, control playback, and not lose performance in other apps.

## 3. Target users (proposed)
| Persona | Need |
|---|---|
| Personalizer | Set a looping video in a few clicks |
| Gamer / power user | Wallpaper must get out of the way during fullscreen apps |
| Creator / developer (later) | Run own HTML/CSS/JS wallpapers |

## 4. Goals and non-goals
**Goals:** reliable desktop placement; simple library; predictable playback control; original files preserved; recovery from failures.

**Non-goals for the MVP:** cloud accounts, marketplace, editor, AI generation, Linux/macOS, multiple monitors, web wallpapers, playlists, screensaver.

## 5. Functional requirements
Priority: P0 = MVP blocker, P1 = MVP, P2 = after MVP.

| ID | Requirement | Pri | Milestone | Acceptance criteria |
|---|---|---|---|---|
| FR-01 | Apply wallpaper behind desktop icons | P0 | M1–M3 | Icons remain visible and clickable; taskbar unaffected; no extra Alt+Tab entry |
| FR-02 | Import local video | P0 | M4 | Supported file appears in library with thumbnail; unsupported file shows the reason |
| FR-03 | Library (list, preview, remove) | P0 | M4 | Persists across restart; removing never deletes the user's source file |
| FR-04 | Looping video playback | P0 | M3 | Loops continuously without user action |
| FR-05 | Pause, resume, mute, volume, stop | P0 | M3, M5 | Available in app and tray; stop restores the normal Windows wallpaper |
| FR-06 | Persist settings and last wallpaper | P0 | M4–M5 | State restored on relaunch |
| FR-07 | Basic recovery | P0 | M5 | A crashed player or restarted Explorer reattaches, or a clear error is shown |
| FR-08 | Image and GIF wallpapers | P1 | M6 | PNG, JPEG, WebP, GIF render; static images do no continuous rendering |
| FR-09 | Scaling: Fit, Fill, Stretch, Center | P1 | M6 | Change applies to the live wallpaper |
| FR-10 | Tray controls and runtime status | P1 | M5 | Closing the window keeps the wallpaper running |
| FR-11 | Multi-monitor assignment | P2 | M7 | Different wallpaper per monitor; hot-plug handled |
| FR-12 | Fullscreen pause and performance policies | P2 | M8 | Pause and resume follow the user's rule |
| FR-13 | Sandboxed web wallpapers | P2 | M9 | No Node access; network blocked by default |
| FR-14 | Installer and uninstaller | P1 | M10 | Clean install and removal; desktop restored |
| FR-15 | Playlists, scheduling, extensions/API, screensaver | P2 | Post-release | Specified separately |

**MVP release scope (proposed):** FR-01 to FR-10 and FR-14, meaning milestones M0–M6 plus packaging from M10.

## 6. Non-functional requirements
- **Privacy:** no telemetry, no network calls by default.
- **Security:** API bound to 127.0.0.1 and authenticated.
- **Performance:** measure CPU, memory and GPU first; set budgets at M8.
- **Reliability (proposed):** recover within 10 s of an Explorer restart; 8-hour soak run without crash or steady memory growth.
- **Accessibility:** full keyboard use, visible focus, WCAG 2.1 AA contrast.
- **Compatibility:** Windows 10 22H2 and Windows 11 (both desktop layouts, see TRD §5).

## 7. Success measures (proposed)
Measured in manual testing, since there is no telemetry: first wallpaper applied within 2 minutes of first launch; all P0 criteria pass on every supported Windows build.

## 8. Open questions
1. Keep Windows 10? Regular support ended 14 October 2025; consumer security updates run to 12 October 2027.
2. Should web wallpapers be interactive? Windows behind the icons do not receive normal mouse input, so this needs input forwarding.
3. Is the app free or paid, and under which licence? This affects the FFmpeg build choice.
