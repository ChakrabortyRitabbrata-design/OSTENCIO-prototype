# OSTENCIO — UI/UX Brief

## 1. Direction
A quiet gallery: the wallpapers supply the colour, the interface stays neutral. Principles: one-click apply; state always visible; errors say what happened and what to do.

## 2. Design tokens (proposed)
| Token | Dark | Light |
|---|---|---|
| Background | `#111214` | `#F6F6F4` |
| Surface | `#1A1C20` | `#FFFFFF` |
| Border | `#2C2F36` | `#DEDEDA` |
| Text | `#F1F1EF` | `#18191B` |
| Muted text | `#A3A6AD` | `#5C5F66` |
| Accent | `#8B9CFF` | `#3D4FCF` |
| Text on accent | `#111214` | `#FFFFFF` |
| Danger | `#FF7B72` | `#B42318` |

Follow the Windows theme by default. Font: Segoe UI Variable, fallback Segoe UI. Sizes 12, 14, 16, 20, 28. Spacing on a 4 px grid. Radius 8 px. Motion 150 ms, off under reduced motion.

## 3. Layout
Window 1100×720, minimum 800×560.
```
┌────────┬─────────────────────────────────────┐
│ Library│ Search      Filter      [+ Import]  │
│ Settings│ ┌──────┐ ┌──────┐ ┌──────┐          │
│        │ │ 16:9 │ │ 16:9 │ │ 16:9 │          │
│        │ └──────┘ └──────┘ └──────┘          │
├────────┴─────────────────────────────────────┤
│ Now playing: name   ⏯  🔇 ▁▃▅   Fit▾   Stop │
└──────────────────────────────────────────────┘
```

## 4. Screens and components
- **Library:** responsive grid; card has thumbnail, name, type badge, resolution. Hover or focus shows Apply; menu has Preview, Rename, Remove. Active card has an accent border and an "Active" label.
- **Preview drawer:** larger preview, metadata, scaling selector, Apply.
- **Now Playing bar:** play/pause, mute, volume, scaling, stop, status text.
- **Settings:** General (start with Windows, close to tray, restore last, theme); Playback (default volume, default scaling, fullscreen pause from M8); Storage (library size, open folder); About (version, logs, licences).

## 5. States
| State | Copy |
|---|---|
| Empty library | "No wallpapers yet. Drop a video here or choose Import." |
| Importing | Per-file progress |
| Unsupported | "Can't import this file: the HEVC codec isn't supported. Try an H.264 MP4." |
| Missing file | "File not found" badge with Remove |
| Player failed | "The wallpaper stopped unexpectedly." Retry / Open logs |
| Desktop unsupported | "OSTENCIO can't place wallpapers on this version of Windows." |

Offer only supported formats in the file picker. Autoplay previews only on hover or in the drawer, and pause them when the window is hidden.

## 6. Accessibility
Every action works by keyboard; grid uses arrow keys, Enter applies. Icons have accessible names. Never signal state by colour alone. Contrast meets WCAG 2.1 AA (verify tokens in M5).
