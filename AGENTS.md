# AGENTS.md — OSTENCIO

Windows live-wallpaper app: Electron + React UI, Python FastAPI backend, C#/.NET helper.

## Read first
`docs/01_PRD.md` (what) · `02_TRD.md` (how) · `05_BACKEND_SCHEMA.md` (contracts) · `06_IMPLEMENTATION_PLAN.md` (order). Task playbooks are in `skills.md`.

## Layout
`apps/desktop` (electron/main, preload, src) · `backend/app` · `native/Ostencio.WindowsHelper` · `players` · `shared` · `docs`. Create folders only when needed.

## Commands
Target commands; establish them in M0 and update this section if they differ.
```
pnpm install                      uv sync --project backend
pnpm dev                          uv run --project backend pytest
pnpm lint && pnpm test            dotnet test native
pnpm e2e
```

## Rules
1. Work on the current milestone only. Do not build post-MVP features early.
2. Main logic lives in Python and TypeScript. C# is only for Windows integration.
3. Backend owns state. Electron main only executes player commands. Renderer never touches Node.
4. Never process video frames in FastAPI.
5. Never modify or delete a user's source file.
6. Bind to 127.0.0.1 only, require the token, never log it.
7. Never weaken `contextIsolation`, `sandbox` or CSP to make something work.
8. Change contracts in `shared/` and the schema doc in the same commit as the code.
9. Schema changes need an Alembic migration.
10. No new dependency without stating why and checking its licence.

## Style
TypeScript strict mode, no `any`. Python: type hints, ruff, mypy. C#: nullable enabled, dispose handles, check every Win32 return value.

## Verification
Run relevant tests before reporting done. Desktop placement cannot be proven in CI: say which Windows builds were tested manually and which were not.

## Ask before
Changing the architecture, storage layout or public contracts; adding network access; deleting data.

## Git
Small commits, `type(scope): summary`. No secrets, media files or databases in the repo.
