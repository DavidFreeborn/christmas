# Snow Globe

Tilt a snow globe to roll a snowball, grow it, and stack three into a snowman before time runs out. Three globes: Village Green, Frozen Pond, Pine Wood.

## Run it

```sh
python3 -m http.server 8765            # in this folder
~/.local/bin/cloudflared tunnel --url http://localhost:8765   # public https link for phones
```

Phones need the https link for tilt controls. The title screen shows a QR code for whatever address you opened it on.

## Controls

- Desktop: mouse position or WASD/arrows tilt the globe, Space = blizzard, M = sound, R = restart globe
- Phone: tilt to roll, shake for a blizzard, ⌖ recentres the tilt

## Tuning

Everything is in `CFG` at the top of `src/main.js` (tilt, friction, how fast snow packs on, snowball sizes) and the `LEVELS` list in `src/world.js` (layouts, time limits, snow patterns).
