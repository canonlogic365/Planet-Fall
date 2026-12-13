# Planetfall 35.0.0-beta.3 private playtest

Status: **not performed**. All boxes are intentionally unchecked. This is a procedure for a future authorized private session, not evidence of human feedback. Public release and independent playtesting are pending. Do not invite, publish or send reports as part of this build task.

Record build, date, browser/version, OS, viewport and safe-area/orientation, input device, graphics quality and whether saves were fresh or existing. Keep a copy of this project and an existing browser profile before destructive reset tests; do not clear the real player's site data. Use only synthetic names and game observations in the feedback template.

## Desktop keyboard/mouse

- [ ] Run `node server.cjs`, open `http://127.0.0.1:8787/`. Verify v35 / 35.0.0-beta.3 and no uncaught console errors. Wait for art loading and offline readiness. Art, original identity, sound and labels are intact.
- [ ] At 1280x720 and 1920x1080, select all 17 operations and all 13 selectable arenas. Check fixed-mode battlefield labels. Confirm locked story chapters still gate correctly on a fresh save.
- [ ] Navigate menu and loadout with Tab/Shift+Tab, arrows, Enter and Space; change each equipment field, check focus follows it and Back/Esc returns safely. Open/close map selector by keyboard.
- [ ] Deploy Core Rush: verify Prism Divide, all three lanes, shielded core, relay contest/overload, exposed core and a victory or timeout. Quit and redeploy; no leftover crystals or units.
- [ ] Play Slayer, Infection, Gun Game, Kill Confirmed and Fiesta for one full round each. Check scoring, weapon progression/pickups, deaths/respawn and end/restart/menu.
- [ ] Play Sky Drop: jump, glide, land, loot, storm, map, death/results; then switch to Frontier and verify no storm persists. Play Smashball on both sides: movement, carry/pass, slam, score and results.
- [ ] Finish all three missions and story chapters 1–5, including beacon/defense, data, hive and final boss. Check cinematics/subtitles/skipping, chapter unlocks and saved completion after reload.
- [ ] Complete a combat round with at least 60 active seconds; confirm XP/rank/paint once, no duplicate award on repeated results, no XP for Frontier, pause, quit or unfinished reload.
- [ ] Test pointer lock and denied pointer lock fallback, weapon/ADS, jump/jetpack, reload, melee, grenade, dash, dive, streak, vehicles, zipline, launch pads and pause/resume. Focus loss/background must pause solo play without stuck movement/fire.
- [ ] In Rush and Survival Frontier, hold W/Shift and fire/ADS, then focus another window while the game remains visible. Repeat with a held Xbox stick/trigger and forced-touch joystick/FIRE. Check Pause appears, movement and Frontier needs freeze for at least two seconds, and touch holds release. Return focus: it must stay paused until explicit Resume, with no latched movement/fire. Separately hide the tab; repeat at menu and loadout without accidental deployment. Record actual observations; Node coverage does not complete this box.
- [ ] During each story chapter's intro (including immediately before it ends), focus another window while the game remains visible; separately hide the tab. Wait at least 20 seconds. Check Pause appears, the camera/subtitle and mission timer stay frozen, and gameplay never starts. Return focus without pressing Resume: it must stay paused. Use Resume by mouse/touch, Esc and Xbox Start/A in separate trials; the same intro must continue from its saved moment. Verify speech pauses/resumes if supported, normal skip still works, and Quit/Restart during a paused intro cannot revive the discarded scene. Repeat with forced touch and later physical mobile/controller hardware; these checks remain unperformed.

## Frontier persistence and migration

- [ ] With pre-v35 preferences, equipment, profile, mission and story saves at the same origin, launch v35 and verify values retain their meanings. On a v33 atlas-only save, check discovered places, records and travel migrate. On a v34 world save, check location, selected gear/ammo, vehicle condition/seat, pack, needs, shelters and restored beacons resume.
- [ ] Roam Peaceful for 10 minutes with no forced combat, countdown or needs drain. Recover seven records; drive Ranger, fly Skyray, use a zipline/pad and return to camp. Finish atlas and keep roaming.
- [ ] Switch Survival on; gather timber/salvage/forage/water, test cooldown and full pack, craft food/patch/shelter, restore a beacon, refill and warm up. Verify construction collision, cold ridge, low-needs speed/condition and emergency camp recovery. Ordinary camp return must not refill all needs.
- [ ] Save from atlas, pause, resume, Save + Reload, return to menu, close/reopen tab and browser. Check exact world/vehicle/equipment restoration. Wait offline/backgrounded, then confirm needs did not advance.
- [ ] With disposable test saves only, test corrupt primary/valid backup recovery and unavailable/full storage. Verify visible failure and retained live expedition; retry saving before leaving. Preserve newer-format saves in session-only play; Cancel retains the expedition and explicit discard leaves both slots untouched.
- [ ] In two same-profile tabs, resume the same disposable Frontier world; save in the first, then attempt saving in the second. The second must report a newer generation, write neither slot, retain play and require explicit discard to exit. Re-enter to resume the newer save. Never rely on automatic merging.
- [ ] Open Reset and use Tab/arrows, M, Esc, Xbox Start/B and touch Cancel. Confirmation blocks background actions. Cancel keeps the world. On a disposable save, Confirm replaces Frontier and its backup only; unrelated progress/settings persist.

## Mobile touch and responsive UI

- [ ] Physical phone/tablet testing remains pending. Offline standalone testing can use a previously installed copy from the same complete folder; this loopback server does not expose a phone/LAN address. Do not change its bind or firewall for this checklist.
- [ ] First use desktop `?touch=1` at 568x320, 640x360, 800x450 and 1024x576, then actual authorized mobile hardware separately when available. Check 0/8px simulated insets and real notches; rotate portrait/landscape; portrait guidance must release correctly.
- [ ] Menu, settings, map selector, all 14 equipment arrows, Deploy/Back, long labels, pause, results, journal, recipes and reset confirmation scroll fully into reach. At 568x320 there is one full-width loadout column. Check 320/360px-wide menu layouts too.
- [ ] Test floating joystick/sprint, right-side aim, FIRE hold, JUMP/jetpack, SCOPE, RELOAD, MELEE, NADE, DASH, SWAP, STREAK, USE and ATLAS. Use two fingers simultaneously; lift/cancel touches and resume after app switching without latched actions.
- [ ] In live story and Sky Drop descent, instructions/subtitles remain readable above aim and clear every touch target. In Frontier, navigation/needs warnings and atlas remain reachable. No touch action disappears outside its intended mode.

## Xbox controller

- [ ] Test a real Xbox controller connection/disconnection, stick deadzones and reconnect; record wired/Bluetooth and browser. No fabricated controller result.
- [ ] D-pad/stick and A navigate and activate, B backs out, Start prepares/resumes, X selects Rush, Y opens eligible maps. Loadout traverses and scrolls all seven rows without changing another field.
- [ ] In play verify left move/sprint/L3 dive, right look, RT fire, LT aim, A jump/jetpack, B melee, tap X reload/hold X USE, Y swap, LB dash, RB ability, R3 grenade, D-pad streak/build, View scoreboard/Frontier atlas and Start pause.
- [ ] Hold X near resources, beacons and vehicles; enter/exit must take priority when nearby. Reset Cancel/B and focus containment must work without leaving or erasing the world.

## Offline, private match and performance

- [ ] After readiness, stop the server with Ctrl+C, close the tab and reopen the exact address. Play Core Rush, story, Sky Drop and Frontier with original imported art, not just fallback meshes. Reload with `?touch=1` too. Check console for missing assets.
- [ ] With a disposable browser profile, interrupt initial pack installation; no partial pack should claim ready. Restart the server and reload; wait for readiness. If cached entries are evicted, reload with server running and confirm repair. Do not delete real saves.
- [ ] Restart local server; use two local clients with synthetic callsigns. Create/join code, ready/unready, host start, rifle hit/occlusion, movement, respawn, five-kill result and separate timer result. Compare scores/results, two-vote rematch and Leave/disconnect behavior. Server stop must end connectivity without affecting offline solo saves. No remote participants needed or authorized here.
- [ ] On Low/Balanced/High, record first-load and warm-load seconds, average/worst frame time and memory trend for 10 minutes. Include a busy 8v8 Rush, Sky Drop and Frontier flight with shelters. Record actual numbers and hardware; none have been measured for this build.
- [ ] Switch modes/maps and open/close loadout/atlas 20 times; look for progressively worse stalls or memory growth. Narrow-phone loadout must not render the hidden 3D preview. Review any GPU/context loss using a disposable session; record whether manual reload is required.
- [ ] Stop every local test server. Record observed defects and untested cases in FEEDBACK-V35.md. Separate private Chrome smoke, physical devices, independent playtesting and public release remain pending until real evidence exists.
