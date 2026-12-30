# shared

Canonical contracts shared between the Electron/React desktop app (`@ostencio/shared`), the Python FastAPI backend (`backend/app/core/contracts.py`), and (from M1) the C#/.NET Windows helper.

- `schemas/contracts.json`: Language-agnostic protocol version, paths, error codes, WS/pipe message types, and default settings.
- `src/index.ts`: Strict TypeScript types and constants matching `docs/05_BACKEND_SCHEMA.md`.

Always update `shared/` and `docs/05_BACKEND_SCHEMA.md` in the same commit as contract changes.
