# Planetfall 🪐

A browser sci-fi shooter mixing arena combat, objective modes and a 5-chapter story campaign. Runs on desktop (mouse/keyboard or controller) and installs to a phone home screen.

**Play:** https://canonlogic365.github.io/Planet-Fall/

## Modes
| Mode | What it is |
|---|---|
| Slayer / team modes | Marines vs aliens with killstreaks: UAV, Sentry Nest, Airstrike, Attack Chopper, Mech Drop (Thunderwalker), Tactical Nuke |
| Smashball | Heroes vs troopers: carry the bomb to the enemy goal; pass it, hammer slams, knockback |
| Missions | Hold the Line, Data Run, Hive Buster |
| Story: *Operation Planetfall* | 5 chapters with cutscenes, dialogue and a final boss; chapters unlock in order |

## Maps
Dusk Mesa · Fallen City (3-lane) · Frostbite Station · Temple of Vines · Atomic Acres · Shatter Island (Sky Drop) · **Bastion Gorge** (Halo-style symmetric canyon, two fortresses, center tower) · **Dockside** (CoD-style 3-lane container yard) · **Neon Heights** (night city, neon shops) · **Ironworks** (foundry, catwalk, molten pit) · **Outpost Zero** (snowy WWII trenches, comms tower) · **Relic Valley** (desert oasis, alien arches) · **Tidal Fort** (island sea fort)

Sky Drop works on every map: the storm, drop ship, loot and map screen scale to the map's size.

## Graphics (v20)
Shader sky with sun and drifting clouds · height fog with sun glow · slope-blended rock and ground detail · per-map color grading and vignette · real gun models in first person · bloom on High quality.

## Phone / tablet
Touch controls turn on automatically on touchscreens (force with `?touch=1`): floating joystick on the left (push to the edge to sprint), drag the right side to look, FIRE (tap = one shot, hold = auto; firing auto-zooms and pulls aim onto the nearest visible enemy), JUMP (hold for jetpack), SCOPE, RELOAD, MELEE, NADE, DASH, SWAP, STREAK, and a USE button that appears near pickups, vehicles and ziplines. Turn the phone sideways.

## Moves
Dash (Q / LB) · Power Slam (melee in the air) · Combat dive (Ctrl or H / L3 while sprinting) · Shoulder charge (sprint + V / B) · Ziplines (E / hold X) · Launch pads

## Dev
- Engine: Three.js r128 (`vendor/three.min.js`), glTF models in `models/`, textures in `tex/`.
- Main file: `index.html`. Test hooks are on `window.__pf`.
- Test: `python3 -m http.server 8000` then `python3 tests/test_smoke.py http://localhost:8000/index.html` (Playwright; set `CHROME=/path/to/chrome` if needed).
- Every push to `main` is copied to `gh-pages` automatically (GitHub Pages serves `gh-pages`).

## Credits
Character and prop models are from free asset packs used during development; check each pack's license before any commercial release.
