# Resume here (work in progress, 19 Dec 2026)

Owner's request: clicking a floor on the building must open that **whole floor in 3D first** (not the 2D plan), with a beautiful transition; the 3D should look more realistic. The flat plan stays one click away.

## Done (committed, NOT live; live site = commit 56d4bac)
- `assets/js/model3d.js` now supports a **whole-floor mode**: `mount(container, layout, null, opts)`.
  - Builds every apartment of the floor (walls, furniture, balconies) plus the core block and lobby floor.
  - `opts.from: 'front'` starts the camera level with the floor (a thin band, like on the building), then it swings up to a 3/4 view while walls rise and furniture pops in (`opts.duration`).
  - One HTML tag per apartment (`.u-tag`, from `opts.info[unitNo] = {id,type,area,note,status}`); hover tints that apartment's floors (raycast on invisible per-unit volumes); click or tag click calls `opts.onPick(unitNo)`; `opts.onHover(unitNo)`.
  - API: `setInfo(info)`, `setDimmed({unitNo:true})`, `setHot(no)`, `view()`, `focus(no)` (camera flies to that apartment, resolves with `{phi,theta}`), `resetView()`.
  - Apartment mode accepts `opts.startView {phi,theta}` + `opts.noGrow: true` to continue from the floor camera without the walls rising again.
  - Backup of the previous file: not in repo (old version is in git history, commit 56d4bac).

## Next steps (not started)
1. `index.html` floor view (`#xp-floor .xp-planwrap`): add a toggle "3D | Plan" (ids `xp-fv3d`, `xp-fv2d`) and a container `<div class="xp-f3d" id="xp-f3d"></div>` inside `.xp-plan`; tip text "Click an apartment to step inside".
2. `assets/js/app.js` (EXPLORER block):
   - `showFloor(f)`: build `info` as now; default view 3D → `ensureFloor3d(f)`: if a floor model exists for the same layout id, `m3f.setInfo(info)` (+ short fade); else dispose and `mod.mount(box, L, null, { floor: f, info, from: 'front', duration: first open ? 2100 : 1200, onPick: no => pickUnit(id of no), onHover: no => hotUnit(id, ...) })`. Mount ~300 ms after the explorer opens so the clip-path grow stays smooth.
   - `pickUnit(id)`: when the 3D floor is showing, `m3f.focus(no).then(v => { nextStartView = v; go('#apartment/' + id); })`.
   - `open3d()`: pass `startView: nextStartView, noGrow: !!nextStartView, duration: nextStartView ? 900 : 1900`, then clear `nextStartView`.
   - Going back to a floor: reuse `m3f` (keep it alive while in the apartment view), call `m3f.resetView()`.
   - `applyXpFilters()`: also `m3f.setDimmed(...)`; list hover → `m3f.setHot(no)`; `closeXp()` disposes `m3f`.
3. CSS: `.xp-f3d { position:absolute; inset:0 }` (canvas 100%), `.u-tag` pill styles (type bold, area, price/status in status colour, `.hot`, `.dim`), toggle styles like `.xp-views`.
4. Realism pass on the 3D (lighting/materials), then test with `tools/tests`-style Playwright scripts (swiftshader: `--use-angle=swiftshader --enable-unsafe-swiftshader`), commit, ask the owner before pushing to `main`.

Notes: GTAO stays off (black artefact). Higgsfield balance ~50 credits.
