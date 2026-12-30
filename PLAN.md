# OSTENCIO — Project Plan

**Product:** Desktop live-wallpaper application  
**Initial platform:** Windows 10/11  
**Goal:** Build a Lively Wallpaper-style application for video, image, GIF and interactive web wallpapers.

---

## 1. Product goals

### MVP
- Import and manage local wallpapers.
- Apply video wallpapers behind desktop icons.
- Support image and GIF wallpapers.
- Provide play, pause, mute and stop controls.
- Save the library and settings locally.
- Recover from basic player or desktop integration failures.

### Later features
- HTML/CSS/JavaScript wallpapers.
- Multiple monitors and per-monitor wallpapers.
- Fullscreen-app pause rules.
- Playlists and scheduled wallpaper changes.
- Wallpaper extensions and a developer API.
- Screensaver support.

**Not in the MVP:** cloud accounts, online marketplace, wallpaper editor, AI generation, Linux/macOS support.

---

## 2. Technology stack

| Area | Technology | Use |
|---|---|---|
| Desktop shell | Electron | Desktop app and Chromium renderer |
| Frontend | React + TypeScript | User interface |
| Styling | Tailwind CSS | UI styling |
| Frontend tooling | Vite | Development and build |
| Backend | Python + FastAPI | API and orchestration |
| API server | Uvicorn | Run FastAPI locally |
| Validation | Pydantic | Validate API data and settings |
| Database | SQLite | Wallpaper metadata and preferences |
| Database access | SQLAlchemy or SQLModel | Python database layer |
| Video playback | Chromium / HTML5 Video | Initial video rendering |
| Web wallpapers | Chromium in Electron | HTML, CSS, JS and WebGL |
| Media inspection | FFmpeg / FFprobe | Read media metadata and create thumbnails |
| Native integration | C# + .NET | Small Windows helper |
| Windows APIs | Win32 | Desktop window and monitor integration |
| Communication | HTTP + WebSocket | UI to FastAPI |
| Native communication | Named pipes | Backend to Windows helper |
| Testing | Pytest, Vitest, Playwright | Backend, UI and end-to-end tests |
| Version control | Git + GitHub | Source control |

### Technologies to learn
- **FastAPI, Pydantic and Uvicorn:** backend API.
- **Electron IPC and security:** desktop process boundaries.
- **FFmpeg / FFprobe:** media inspection.
- **C#/.NET and Win32:** Windows desktop integration.
- **WebSockets:** live runtime status updates.

Keep C#/.NET limited to the Windows helper. Main application logic stays in Python and JavaScript.

---

## 3. Architecture

### High-level architecture

```mermaid
flowchart TD
    USER([Desktop User]) --> UI

    subgraph APP[Desktop Application]
        UI[Electron + React UI]
        LIB[Wallpaper Library]
        SETTINGS[Settings]
        UI --> LIB
        UI --> SETTINGS
    end

    UI <-->|HTTP API / WebSocket| API

    subgraph BACKEND[Python Backend]
        API[FastAPI]
        MANAGER[Wallpaper Manager]
        POLICY[Playback Policies]
        QUALITY[Quality Manager]
        DB[(SQLite)]
        API --> MANAGER
        MANAGER --> POLICY
        MANAGER --> QUALITY
        LIB <--> DB
        SETTINGS <--> DB
    end

    MANAGER --> PLAYERS

    subgraph RENDER[Wallpaper Rendering]
        PLAYERS[Player Manager]
        VIDEO[Video Player]
        IMAGE[Image / GIF Player]
        WEB[Web Player]
        PLAYERS --> VIDEO
        PLAYERS --> IMAGE
        PLAYERS --> WEB
    end

    MANAGER <-->|Named pipes| NATIVE

    subgraph WINDOWS[Windows Platform]
        NATIVE[C#/.NET Helper]
        DISPLAY[Display Manager]
        DESKTOP[Windows Desktop]
        NATIVE --> DISPLAY
        VIDEO --> DESKTOP
        IMAGE --> DESKTOP
        WEB --> DESKTOP
    end
```

### Main responsibilities

| Module | Responsibility |
|---|---|
| Electron UI | Library, settings, preview and controls |
| FastAPI | API endpoints and orchestration |
| Wallpaper Manager | Apply, replace and stop wallpapers |
| Player Manager | Select and manage the correct renderer |
| Quality Manager | Inspect media and choose display settings |
| Playback Policies | Pause, resume and resource-saving rules |
| SQLite | Store metadata and settings |
| Windows Helper | Place wallpaper surfaces behind desktop icons |
| Display Manager | Detect monitors and display changes |

### Apply wallpaper flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as FastAPI
    participant WM as Wallpaper Manager
    participant Player as Renderer
    participant Win as Windows Helper

    User->>UI: Select wallpaper
    UI->>API: POST apply request
    API->>WM: Validate and start
    WM->>Player: Create rendering surface
    WM->>Win: Prepare desktop placement
    Win-->>WM: Desktop surface ready
    Player-->>WM: Wallpaper loaded
    WM-->>API: Applied status
    API-->>UI: Update state
    UI-->>User: Show active wallpaper
```

### Quality management flow

```mermaid
flowchart TD
    FILE[Imported wallpaper] --> CHECK[Inspect file and metadata]
    CHECK --> META[Resolution, aspect ratio, codec, FPS]
    META --> MONITOR[Read monitor resolution and refresh rate]
    MONITOR --> PROFILE[Choose quality and scaling profile]
    PROFILE --> RENDER[Render wallpaper]
    RENDER --> WATCH[Monitor playback and resource use]
    WATCH --> POLICY[Apply pause or performance policy]
```

---

## 4. Wallpaper quality

OSTENCIO should preserve the original wallpaper file. Any thumbnail or optimized cache must be stored separately.

| Quality area | Implementation |
|---|---|
| Resolution | Read media dimensions and monitor resolution |
| Aspect ratio | Offer Fit, Fill, Stretch and Center |
| Video FPS | Respect source FPS; allow configurable playback targets |
| Hardware acceleration | Use Chromium/GPU acceleration where supported |
| Media compatibility | Inspect codec and container with FFprobe |
| Audio | Provide mute and volume controls |
| Caching | Store thumbnails separately from originals |
| Performance | Pause or reduce activity based on user policy |

### Scaling modes
- **Fit:** show the full image; empty space may remain.
- **Fill:** fill the screen; edges may be cropped.
- **Stretch:** fill the screen; proportions may change.
- **Center:** show at original size in the center.

### Performance policies
- Pause wallpaper when a fullscreen app is active, if enabled.
- Pause or reduce activity when appropriate.
- Avoid continuous rendering for static images.
- Do not decode or process video frames in FastAPI.
- Measure CPU, memory and GPU use before setting performance targets.

---

## 5. Backend API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/wallpapers` | List wallpapers |
| POST | `/api/wallpapers/import` | Import a wallpaper |
| DELETE | `/api/wallpapers/{id}` | Remove a wallpaper |
| POST | `/api/wallpapers/{id}/apply` | Apply a wallpaper |
| POST | `/api/playback/pause` | Pause playback |
| POST | `/api/playback/resume` | Resume playback |
| POST | `/api/playback/mute` | Mute playback |
| GET | `/api/monitors` | List monitors |
| GET | `/api/system/status` | Get runtime status |
| WS | `/ws/events` | Receive live status events |

Run FastAPI locally on `127.0.0.1`. Do not expose the service publicly. Validate requests and protect local endpoints from unauthorized access.

---

## 6. Suggested repository structure

```text
ostencio/
├── apps/
│   └── desktop/
│       ├── electron/
│       │   ├── main/
│       │   └── preload/
│       └── src/
│           ├── components/
│           ├── pages/
│           └── features/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── services/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── database/
│   └── tests/
│
├── native/
│   └── Ostencio.WindowsHelper/
│
├── players/
│   ├── video/
│   ├── image/
│   └── web/
│
├── shared/
├── docs/
├── scripts/
├── PLAN.md
└── README.md
```

Create folders when their modules are needed; this is the target structure, not a requirement to build everything at once.

---

## 7. Development milestones

| Milestone | Work | Completion result |
|---|---|---|
| M0 — Foundation | Set up Electron, React, FastAPI, shared contracts and tests | App and API launch locally |
| M1 — Windows integration | Research WorkerW/Progman and build native helper proof of concept | Test surface appears behind desktop icons |
| M2 — Runtime | Build wallpaper manager, player interface and lifecycle commands | Can start, replace and stop a test wallpaper |
| M3 — Video MVP | Add video player, looping and playback controls | Local video runs as desktop wallpaper |
| M4 — Library | Add import, metadata, thumbnails and SQLite persistence | Library survives app restart |
| M5 — Controls | Add settings, tray controls and runtime status | Usable first desktop experience |
| M6 — Image/GIF | Add image formats and scaling modes | Image and GIF wallpapers work |
| M7 — Multi-monitor | Detect displays and assign wallpapers per monitor | Wallpapers display on selected monitors |
| M8 — Performance | Add pause policies, monitoring and recovery | Stable long-running playback |
| M9 — Web wallpapers | Add secure HTML wallpaper support and extension contract | Local web wallpaper runs safely |
| M10 — Release | Package, install, uninstall and test | Windows release build |

**Priority:** M1 is the main technical risk. Prove Windows desktop placement before building the full rendering system.

---

## 8. Testing plan

| Test type | What to test |
|---|---|
| Unit | Validation, settings, library and playback policies |
| Integration | UI/API, API/runtime, database and native helper |
| Manual Windows | Explorer restart, lock/unlock, sleep/resume and display changes |
| Playback | Apply, replace, pause, resume, mute and stop |
| Performance | CPU, memory and GPU for image, video and web wallpapers |
| Security | Invalid files, unsafe paths and untrusted web content |

---

## 9. Main risks

| Risk | Plan |
|---|---|
| Windows desktop integration changes | Isolate it in the native helper and test recovery |
| Explorer restart | Detect and reattach wallpaper surfaces |
| High resource use | Measure and add configurable playback policies |
| Unsupported video codecs | Inspect files and show clear errors |
| Unsafe web wallpapers | Use sandboxing and a restricted API bridge |
| Monitor changes | Re-detect displays and reposition surfaces |

---

## 10. MVP completion checklist

- [ ] Install and launch OSTENCIO on Windows.
- [ ] Import a supported local video.
- [ ] See it in the wallpaper library.
- [ ] Apply it behind desktop icons.
- [ ] Pause, resume, mute and stop playback.
- [ ] Restart OSTENCIO without losing the library.
- [ ] Recover from basic player or desktop-host failures.

**First implementation steps:** complete M0, then prove Windows desktop integration in M1. Add video playback only after desktop integration works.
