# OSTENCIO — App Flow

## 1. Navigation
`Library` (home) · `Settings` · persistent bottom **Now Playing** bar · system tray. `Monitors` appears from M7.

## 2. First launch
```mermaid
flowchart TD
    A[Launch] --> B[Start backend and helper]
    B -->|failure| E[Error screen: Retry, Open logs]
    B --> C{Desktop layout supported?}
    C -->|no| F[Library usable, Apply disabled with reason]
    C -->|yes| D[Empty library: Import your first wallpaper]
```

## 3. Returning launch
Load settings → show library → if "restore last wallpaper" is on, apply the saved assignment. If the file is missing, mark it and show a notice.

## 4. Import
```mermaid
flowchart TD
    A[Drag file or click Import] --> B[Validate type and size]
    B --> C[FFprobe metadata]
    C --> D{Supported?}
    D -->|no| X[Show reason, nothing saved]
    D -->|yes| H{Duplicate hash?}
    H -->|yes| I[Highlight existing item]
    H -->|no| J[Copy to library, create thumbnail, save row]
    J --> K[Card appears]
```

## 5. Apply or replace
```mermaid
sequenceDiagram
    actor U as User
    participant UI
    participant API as Backend
    participant H as Electron host
    participant W as Windows helper
    U->>UI: Apply
    UI->>API: POST apply
    API->>H: player.load
    H-->>API: player.ready (HWND)
    API->>W: attach(HWND, monitor)
    W-->>API: ok
    API->>H: player.show, destroy previous
    API-->>UI: state.changed
```
The old wallpaper stays until the new one is attached. While applying, the card shows progress and further apply requests replace the pending one.

## 6. Playback states
```mermaid
stateDiagram-v2
    [*] --> Stopped
    Stopped --> Loading: apply
    Loading --> Playing: attached
    Loading --> Error: failed
    Playing --> Paused: pause reason added
    Paused --> Playing: all reasons cleared
    Playing --> Stopped: stop
    Paused --> Stopped: stop
    Playing --> Error: crash limit reached
    Error --> Loading: retry
```

## 7. Remove wallpaper
Remove → confirm → if active, stop first → delete managed copy, thumbnail and row. The original source file is untouched.

## 8. Window and tray
Closing the window hides it to the tray (explain once). Tray: Open, Pause/Resume, Mute/Unmute, Stop, Quit. Quit restores the normal desktop.

## 9. Recovery
Explorer restart, sleep/resume, unlock or display change → helper event → backend re-attaches → UI shows "Reconnecting" only if it takes more than 1 s.
