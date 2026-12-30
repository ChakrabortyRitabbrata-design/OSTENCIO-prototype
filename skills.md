# OSTENCIO — Skills

Repeatable playbooks for people and coding agents. Rules in `AGENTS.md` always apply.

## Add an API endpoint
**Use when:** the UI needs new backend behaviour.
1. Define it in `docs/05_BACKEND_SCHEMA.md` and `shared/`.
2. Add Pydantic schemas, then service logic, then a thin route with auth.
3. Map failures to documented error codes.
4. Test success, invalid input and missing token; update the typed client.

## Change the database
**Use when:** tables or columns change.
1. Edit models and write an Alembic migration.
2. Test upgrade on an empty and a populated database.
3. Update the schema doc.

## Desktop integration change
**Use when:** touching window attachment, monitors or Explorer handling.
1. Keep changes in the helper behind its pipe commands.
2. Check classic and raised layouts; never assume window order.
3. Test icons clickable, Explorer restart, sleep/resume, mixed DPI, stop restores desktop.
4. Record build numbers tested.

## Add a player type
**Use when:** supporting a new media kind.
1. Implement load, ready, pause, resume, audio, scaling, destroy.
2. Serve media only through `ostencio-media://`.
3. Add import validation and failure tests.
4. Confirm resources are released on destroy.

## Add a UI screen or control
**Use when:** changing the React UI.
1. Follow tokens and states in `docs/04_UI_UX_BRIEF.md`.
2. Cover loading, empty and error states.
3. Check keyboard use and both themes; add a Vitest test.

## Debug "wallpaper not showing"
1. Check status and logs for the failing step: load, ready, attach, show.
2. Record Windows build and detected layout.
3. Check codec support and file presence.
4. Reproduce with the test surface to separate player from placement.

## Release check
1. All tests pass; version bumped.
2. Install, run and uninstall on a clean machine.
3. Confirm no orphan processes, desktop restored, licences included.
