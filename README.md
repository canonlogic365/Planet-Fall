# Planetfall v35 private beta

**35.0.0-beta.3** is a private release candidate for a future public beta. Public release, independent playtesting and the separate private Chrome smoke test are **pending**. No player feedback has been collected or invented. Do not use this folder's historical publishing configuration for this candidate.

From this project folder, with the already installed Node:

```text
node server.cjs
```

Open `http://127.0.0.1:8787/`. Choose an operation, **Prepare**, select equipment, then **Deploy**. Start with **Core Rush** for Prism Divide or **Frontier Exploration** for Shatter Island. Press Esc / Xbox Start / touch Pause for the pause menu. Ctrl+C in the terminal stops the local server. It binds only to this computer's IPv4 loopback address. No packages, accounts, internet, firewall changes or hosting are needed. If the port is occupied, stop the previous local server first.

Keep this complete folder together. All assets are relative and original supplied art is retained. Opening `index.html` directly retains static game logic and procedural fallback art, but browser file restrictions can prevent imported models and saves; the loopback address is the reliable launch path. Use the same browser/profile and address/port for existing saves. File, localhost, 127.0.0.1 and other ports have separate storage. Do not clear site data to troubleshoot a save.

For offline play, launch from loopback once and wait for **Offline pack ready / v35 private beta** in the menu. Reload once if the page asks. The complete pack is about 22.4 MB before browser overhead. Stop the server, then reopen the same address; solo modes, story and Frontier remain available. Offline storage can be evicted by the browser; start the same local server and reload to repair missing files. Private multiplayer requires the running local server. Save before closing; Frontier also saves on actions, pause, menu and page hide. Check its save status before leaving. Needs never drain while paused or offline.

For **private local multiplayer**, keep `node server.cjs` running and open the same address in two tabs or browsers on this computer. Enter a callsign in Private Local Play; Create in one client, copy its eight-character room code into Join in the other. Ready both clients; the host starts. This is **1v1 team Slayer on Prism Divide**, five kills or three minutes, with rifle combat, respawn, results and two-vote rematch. Leave ends the connection; create/join again after a disconnect. Rooms are temporary and disappear when the server stops. There is no LAN/remote-device/public matchmaking, account or multiplayer XP. Same-profile tabs share local saves: use one Frontier expedition tab at a time.

Solo play and story intros pause when the window loses focus, even while still visible, and when the tab is hidden. Held keyboard, mouse and touch input clears; return to the game and explicitly Resume. A paused intro resumes at its saved moment before gameplay starts; its camera, subtitles and mission progression stay frozen until then. In private multiplayer, pausing stops this client's input; the server match and other player continue.

Keyboard/mouse, Xbox mappings, automatic mobile touch controls (`?touch=1` forces them), Low/Balanced/High quality, the original 16 combat/story operations and Frontier are retained. Touch play expects landscape. Frontier uses E / hold Xbox X / touch USE for survey, supplies and vehicles; M / Xbox View / ATLAS opens its journal, pack, crafting and saves. Peaceful freezes needs; optional Survival adds food, water and warmth. Reload resumes the world; reset requires separate confirmation. Menu choices do not replace a resumed Frontier equipment save.

Run local regressions with `node tests/run-v35.cjs`. Exact per-command exits and outputs are written to [tests/v35-results.json](tests/v35-results.json). Tests simulate game logic with real local Three.js geometry and mocked DOM/WebGL; they do not establish browser rendering, physical input or device frame rates. The v32 test briefly starts loopback servers and two Node clients and closes them in cleanup.

See [V35.md](V35.md) for the integration audit, changes and known defects; [PLAYTEST-V35.md](PLAYTEST-V35.md) for the unperformed human/device checklist; [FEEDBACK-V35.md](FEEDBACK-V35.md) for the blank local feedback template. Historical implementation notes remain in V29–V34.md. Original character/prop asset licensing remains as supplied; commercial/public distribution review is pending.
