# Tidelight

An offline pixel-art action RPG for desktop and touch browsers. Light three beacons on each island, recover lost keepsakes and face the guardians. The game UI is in Simplified Chinese.

## Run

From the repository root, choose a new output directory outside this checkout.

```sh
node src/build.cjs ../tidelight-v001
```

Open the HTML file in that directory. Node.js builds the game with its standard library. Gameplay needs no server, package install or network connection. The builder refuses to overwrite an existing output.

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
| Pause or return | Esc |

On a touchscreen, use the joystick and action buttons. Tap the objective to follow a route. Export your save from the pause menu before switching browsers or moving the HTML file.

## Tests

```sh
node tests/art-path.cjs
node tests/route-path.cjs
```

For the browser test, use a Python environment with Playwright and Chromium. Pass the path to the generated HTML file.

```sh
python tests/play.py "../tidelight-v001/潮灯旅人_v001_离线版.html"
```

The test opens isolated browser contexts and exercises both endings. It does not use the player's browser profile.

## License

[MIT](LICENSE)
