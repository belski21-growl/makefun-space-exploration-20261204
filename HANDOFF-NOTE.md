# HANDOFF NOTE - ECHOES OF NYX: MARS FRONTIER

Last updated: 2026-12-05 (M1 MUSE CHUNK 2, SYSTEMS 7-8)
Repo: ~/workspace/makefun/entries/best-space-exploration-game-20261204-1200/repo-vm/
Branch: master
Build owner: Muse (subagent, VM). Coordinator: Muse.

## 1. CURRENT STATE

- M1 MUSE CHUNK 2 is the live session. Checkpoint 3850fa5 verified at start:
  working tree clean, 17 commits, ANCHOR.txt matches, three.js 691648 bytes.
- HERMES IS STOPPED on 3 lanes (A milionseek, B gemini, C packet), all the
  same long-turn stall pattern, 0 clean exits. Do not resume any Hermes lane.
  Builder is now subagent Muse, build runs on the VM. The VM repo is
  authoritative. Do not touch the box again.
- Systems 1 to 6 are complete and committed: bootstrap/render loop, terrain,
  astronaut, hybrid isometric camera, movement plus collision, Ares habitat.
- System 7 complete and committed (165f0b0): NYX-01 six-wheel rover on the
  parking pad, enter/exit with R, W/S/A/D plus Space brake, max 12.0 m/s,
  slope limit, shared colliders, rover camera mode 1.45x. Tested headless:
  accel to 12.0 m/s, steer +1.44 / -1.12 rad at speed, rock stop exactly at
  the 3.22 m boundary, steep face at (165-170, -30) not climbed, exit puts
  the astronaut 2.4 m beside the rover.
- System 8 complete (this session, commit follows): generic interaction
  framework with range, pulsing cyan marker, prompt, system log and brief
  panel. Wired to the rover (R, range 4.0 m) and the mission terminal (E,
  range 3.5 m, M01 briefing on screen). Refill station deliberately NOT
  wired: survival (system 12) does not exist yet. Tested headless: prompts
  appear in range and vanish out of range, terminal shows its result on
  screen, hints update on entering the rover.
- Screenshots: all 4 dossier files are now real shots of this game.
  1-habitat.png (cover), 2-play.jpg (rover driving), 3-end.jpg (rover
  prompt), 5-verify.png (mission terminal). No Block Dodger starter shots
  remain. shots.json lists all 4, cover first.
- Source sizes verified this session, wc -l: main.js 316, astronaut.js 319,
  camera.js 213, palette.js 43, style.css 299, terrain.js 274, movement.js
  213, rocks.js 70, habitat.js 366, rover.js 386, interaction.js 201.
  Total 2700 lines.
- Three.js is vendored: game/vendor/three.module.min.js, 691648 bytes, r170, original MIT header.
- Kit files untouched: main.ts, serve.ts, vendor/makefun-game.ts, LICENSE, .makefun/freshness.json, ANCHOR.txt.
- Hand-in check passed this session: MAKEFUN_OUTPUT_DIR=out node main.ts
  exit 0, out/ held game/ + screenshots/ (4 files) + dossier.json
  (511227 bytes, schema makefun/dossier/v1, cover 0). out/ removed after
  verification, not committed.

## 2. ANCHOR (DO NOT TOUCH)

makefun anchor 071afc4babf98a5834c0ba84b43f913e957c235c round 34532982

- ANCHOR.txt matches.
- .makefun/freshness.json is committed. Do not modify it. Do not re-init the repo. Do not rewrite history.

## 3. WHAT IS DONE

- System 1: Three.js bootstrap. Renderer with ACES tone mapping, vertex-coloured sky dome, sun with shadow map, hemisphere and fill lights, resize handling, WebGL2 gate with fallback panel. Commit 92130b3.
- System 2: Mars terrain. One connected 560x560 m map, 224 segments, deterministic height grid, four region weights (Ares flat, Canyon ridges, Frost bowl, Crater rim and floor), bilinear sampleHeight, regionAt, vertex colours from the section 9 palette. Commit 7aaab92.
- System 3: Astronaut. Original 1.86 m suit from primitives, procedural gait driven by distance travelled (no foot slide), knee bend only positive, boot sole at y=0, full-body bob on the rig, idle life, arm raise hook, public getters phase/gait/lift. Commits 00fbdb8, 79b4f94.
- System 4: Hybrid isometric camera. Pitch clamped 40 to 55 deg down, smooth exponential follow, mouse-drag yaw with subtle pitch nudge, wheel zoom 12 to 42 m, rover mode 1.45x distance, terrain clearance 2.4 m, clean dispose. Commits 1390632, bdc3708.
- bdc3708 also added screenshots/4-chunk4.png, the first real normalised gameplay capture. It is a valid PNG but shows the flat Ares plain with the astronaut small at frame centre, so it will be replaced by better captures as the base and terrain detail land.
- System 5: movement plus collision. WASD camera-relative movement, Shift sprint, terrain follow, slope limit, rock and building collision. Commit 50b26b2.
- System 6: ARES LANDING SITE habitat as the visual anchor. 106 meshes, 36 colliders, all structures grounded at sampleHeight minus 0.12. Commit 3850fa5.
- System 7: rover NYX-01, six wheels, enter/exit, driving, stable simple physics. Max 12.0 m/s, steer, brake, reverse, slope limit, shared colliders, rover camera mode. Commit 165f0b0.
- System 8: generic interaction framework (range, marker, prompt, log, brief panel) wired to the rover and the mission terminal. Refill station NOT wired yet (waits for survival, system 12). Commit follows in this chunk.

## 4. WHAT IS NEXT (M1 scope, in order)

1. System 5: movement plus collision. DONE (50b26b2).
2. System 6: ARES LANDING SITE habitat as the visual anchor. DONE (3850fa5).
3. System 7: rover, enter/exit, driving, stable simple physics. DONE (165f0b0).
4. System 8: interaction (E), contextual prompts with real results. DONE this chunk.
5. System 9: scanner (F), cyan pulse, signals, feedback and log. NEXT CHUNK.
6. System 10: resources, inventory and HUD counters.
7. System 11: HUD (section 11 layout) plus typography (section 10 scale).
8. System 12: light survival, oxygen, warnings, refill, suit energy and integrity.
9. System 13: missions 01-02 plus a working Discovery Log.
10. System 14: main menu, pause, restart, all buttons functional.
11. System 15: procedural WebAudio feedback.

Not in M1: cameos (Alien Pepe, Alien Doge, UFO), dust storm, upgrades, missions 03-04.

## 5. KEY PATHS

- Game entry: game/index.html
- Game source: game/src/ (main.js, terrain.js, astronaut.js, camera.js, palette.js, style.css)
- Vendored Three.js: game/vendor/three.module.min.js
- Kit runner: main.ts (copies game/ and screenshots/, writes dossier.json)
- Static server: serve.ts. On this VM use `node serve.ts --port 8099` and http://127.0.0.1:8099/.
- Headless test: chrome-headless-shell in ~/.cache/ms-playwright/ plus CDP driver /tmp/nyx-cdp.mjs (load + console + screenshot) and /tmp/nyx-camtest.mjs (input events). Chunk 2 scripts: /tmp/nyx-sys78.mjs (systems 7-8), /tmp/nyx-sys7b.mjs and /tmp/nyx-sys7c.mjs (rover physics retests at 640x360), /tmp/nyx-shots78.mjs and /tmp/nyx-shot-drive.mjs (dossier screenshots).
- Screenshots: screenshots/ plus shots.json
- Master prompt: ~/workspace/makefun/entries/best-space-exploration-game-20261204-1200/USER-PROMPT.md
- Rules: ~/workspace/makefun/kits/best-space-exploration-game-20261204-1200/RULES.txt
- Top 10 analysis: ~/workspace/makefun/entries/best-space-exploration-game-20261204-1200/top10-analysis.md
- Director brief for this session: ~/workspace/makefun/entries/best-space-exploration-game-20261204-1200/DIRECTOR-BRIEF-M1-MUSE.md

## 6. BLOCKERS

- Hermes STOPPED on 3 lanes (A milionseek, B gemini, C packet) by the coordinator after 0 clean exits. Do not resume any Hermes lane. Builder is subagent Muse on the VM.
- Rajdhani and Inter are not installed on the VM and no local font files exist. CSS names them first with an Arial fallback. This is a documented limitation, not a blocker. Do not download fonts.
- Playwright node module is not installed on the VM; only the browser binaries are cached (~/.cache/ms-playwright/). Headless testing uses chrome-headless-shell directly over CDP with a small Node script. Do not npm install at runtime.
- SwiftShader at 1280x720 runs very slowly (about 0.14 game seconds per real second, roughly 2-3 fps). Physics tests were run at 640x360 with long holds instead. Screenshots are still taken at 1280x720.
- Box can enter Instabox free-plan cooldown. Commit often. Do not hammer retries.

## 7. HARD RULES REMINDER

- No network at runtime. No Google Fonts. No external assets.
- No eval, no Function(), no dynamic import from environment.
- No em dash, no en dash in any file written. Use comma, period or a plain hyphen.
- Every test claim in build-log.md needs evidence. Unrun tests are NOT TESTED.
- Commit after each finished step. Keep this note current.
