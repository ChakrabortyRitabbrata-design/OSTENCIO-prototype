# OSTENCIO — Backend Schema

## 1. Storage layout
```
%LOCALAPPDATA%\OSTENCIO\
  ostencio.db
  library\{wallpaper_id}\original.ext
  thumbnails\{wallpaper_id}.jpg
  logs\
```
Import copies the file into the library **(decision)**, so moving the source does not break playback.

## 2. Database
Enable `PRAGMA foreign_keys=ON` and WAL. Manage changes with Alembic. IDs are UUID text; times are UTC ISO 8601.

```sql
CREATE TABLE wallpapers (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
  type           TEXT NOT NULL CHECK (type IN ('video','image','gif','web')),
  relative_path  TEXT NOT NULL UNIQUE,
  thumbnail_path TEXT,
  sha256         TEXT NOT NULL UNIQUE,
  size_bytes     INTEGER NOT NULL CHECK (size_bytes >= 0),
  width          INTEGER,
  height         INTEGER,
  duration_ms    INTEGER,
  fps            REAL,
  codec          TEXT,
  container      TEXT,
  has_audio      INTEGER NOT NULL DEFAULT 0 CHECK (has_audio IN (0,1)),
  status         TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('ready','missing','error')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE TABLE monitors (
  id           TEXT PRIMARY KEY,
  device_key   TEXT NOT NULL UNIQUE,   -- stable device path, not display index
  name         TEXT,
  x INTEGER, y INTEGER, width INTEGER, height INTEGER,
  scale        REAL,
  refresh_hz   REAL,
  is_primary   INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT NOT NULL
);

CREATE TABLE assignments (
  monitor_id   TEXT PRIMARY KEY REFERENCES monitors(id) ON DELETE CASCADE,
  wallpaper_id TEXT NOT NULL REFERENCES wallpapers(id) ON DELETE CASCADE,
  scaling      TEXT NOT NULL DEFAULT 'fill' CHECK (scaling IN ('fit','fill','stretch','center')),
  updated_at   TEXT NOT NULL
);
CREATE INDEX idx_assignments_wallpaper ON assignments(wallpaper_id);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```
Before M7 only the primary monitor has an assignment. Playlist tables are added when that feature is designed.

**Settings keys and defaults:** `theme="system"`, `start_with_windows=false`, `close_to_tray=true`, `restore_last=true`, `volume=50`, `muted=true`, `default_scaling="fill"`, `pause_on_fullscreen=false`.

Runtime state (playing, pause reasons, errors) is held in memory, not in the database.

## 3. HTTP API
All require `Authorization: Bearer <token>`.

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/api/health` | | 200 health status |
| GET | `/api/wallpapers` | `?type=&q=` | 200 list |
| POST | `/api/wallpapers/import` | `{path, name?}` | 201 wallpaper |
| PATCH | `/api/wallpapers/{id}` | `{name}` | 200 |
| DELETE | `/api/wallpapers/{id}` | | 204 |
| GET | `/api/wallpapers/{id}/thumbnail` | | 200 JPEG |
| POST | `/api/wallpapers/{id}/apply` | `{monitor_id?, scaling?}` | 200 status |
| POST | `/api/playback/pause`, `/resume`, `/stop` | | 200 status |
| POST | `/api/playback/mute` | `{muted}` | 200 status |
| PUT | `/api/playback/volume` | `{volume: 0..100}` | 200 status |
| GET / PATCH | `/api/settings` | partial object | 200 |
| GET | `/api/monitors` | | 200 list |
| GET | `/api/system/status` | | 200 status |

Added beyond the plan: rename, thumbnail, stop, volume, settings.

```json
// Wallpaper
{"id":"uuid","name":"Rain","type":"video","width":3840,"height":2160,
 "fps":30,"codec":"h264","duration_ms":15000,"has_audio":true,"status":"ready"}
// Status
{"state":"playing","pause_reasons":[],"muted":true,"volume":50,
 "active":[{"monitor_id":"uuid","wallpaper_id":"uuid","scaling":"fill"}],"error":null}
// Error
{"error":{"code":"UNSUPPORTED_CODEC","message":"The HEVC codec isn't supported.","details":{}}}
```

| Code | HTTP |
|---|---|
| `UNAUTHORIZED` | 401 |
| `NOT_FOUND` | 404 |
| `DUPLICATE_WALLPAPER`, `FILE_MISSING` | 409 |
| `FILE_TOO_LARGE` | 413 |
| `UNSUPPORTED_TYPE`, `UNSUPPORTED_CODEC`, `VALIDATION_ERROR` | 422 |
| `DESKTOP_UNAVAILABLE`, `PLAYER_UNAVAILABLE` | 503 |

## 4. WebSockets
Envelope: `{"v":1,"type":"...","id":"uuid","data":{}}`. First message: `{"type":"auth","data":{"token":"..."}}`.

| Socket | Direction | Types |
|---|---|---|
| `/ws/events` | server → UI | `state.changed`, `library.changed`, `import.progress`, `monitors.changed`, `error` |
| `/ws/host` | server → Electron | `player.load`, `player.show`, `player.pause`, `player.resume`, `player.audio`, `player.scaling`, `player.destroy` |
| `/ws/host` | Electron → server | `player.ready`, `player.ack`, `player.failed`, `player.crashed` |

## 5. Named pipe (backend ↔ helper)
UTF-8 JSON, one message per line, maximum 64 KB, protocol version checked at `hello`.
- **Requests:** `hello`, `get_layout`, `list_monitors`, `attach {hwnd, monitor}`, `reposition`, `detach {hwnd}`, `restore_desktop`
- **Events:** `explorer_restarted`, `display_changed`, `fullscreen_changed`, `session_locked`, `session_unlocked`, `resumed`

The helper must verify that an HWND belongs to the OSTENCIO process tree before changing it.
