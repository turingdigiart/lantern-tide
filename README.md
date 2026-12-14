# Tidelight

An offline pixel-art action RPG for desktop and touch browsers. Light three beacons on each island, recover lost keepsakes and face the guardians. The game UI is in Simplified Chinese.

## Run

From the repository root, choose a new output directory outside this checkout.

```sh
node src/build.cjs ../tidelight-v003
```

Open the HTML file in that directory. Node.js builds the game with its standard library. Gameplay needs no server, package install or network connection. The builder refuses to overwrite an existing output.

Take a skiff to any island from the chart. The lighthouse route begins in 青螺湾. Only crossing a guardian's gate opens the next main chapter. A-Cheng can follow island requests in either order, call a spirit, and send a message to his grandmother. The journal replays unlocked scenes without changing choices. After either ending, return to the cat door behind the lighthouse to deliver the first letter.

## Controls

| Action | Key |
| --- | --- |
| Move | WASD or arrow keys |
| Attack | Hold J |
| Lantern | K |
| Dodge | Space |
| Interact | E |
| Heal | Q |
| Bag, journal, chart | B, N, M |
| Spirits and cottage | P |
| Advance subtitles | Enter or tap |
| Pause or return | Esc |

Approach a spirit and interact. Tap K three times, then hold K until the bar turns green. Wait for the answering light. Bring one companion along and visit the cottage on 青螺湾 to feed or train another. Training progresses during active play. On touchscreens use the flash button for the same pattern.

On a touchscreen, use the joystick and action buttons. Tap the objective to follow a route. Export your save from the pause menu before switching browsers or moving the HTML file.

The v003 build uses the v002 save format and slot. In the bag, select gear or scarves and use the pose buttons to preview them. Confirm a change to owned equipment or buy a scarf to change your loadout. With no new save present, the game can read the old slot when the browser exposes it. Otherwise export JSON in the old HTML and import it from the new pause menu. You will be asked to make the lantern choice if a prior save already has a lit beacon.

## Tests

```sh
node tests/art-path.cjs
node tests/route-path.cjs
node tests/voyage.cjs
node tests/companions.cjs
```

For the browser test, use a Python environment with Playwright and Chromium. Pass the path to the generated HTML file.

```sh
python -X utf8 tests/play.py "../tidelight-v003/潮灯旅人_v003_离线版.html"
python -X utf8 tests/fitting.py "../tidelight-v003/潮灯旅人_v003_离线版.html"
python -X utf8 tests/explore.py "../tidelight-v003/潮灯旅人_v003_离线版.html"
```

The fitting test accepts an optional --kit JSON export from v002. For this fixture, finish the full ending with every item, buy the compass and 晴汐, equip both with 月鳞甲 and return to 青螺湾 at full HP. Leave 麦浪 unpurchased. Do not commit player saves.

For the optional legacy import test, append --legacy and a path to the v001 HTML to the explore command. The browser suite opens isolated browser contexts and exercises both endings. It does not use the player's browser profile.

## License

[MIT](LICENSE)
