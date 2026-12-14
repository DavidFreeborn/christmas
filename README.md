# Christmas Arcade

A static showcase for the Computational Philosophy Lab’s Christmas Hackathon 2026. The landing page is `index.html`, with its presentation in `style.css` and images in `assets/`. The marquee contains only the title “Christmas Arcade” and the subtitle “From the CPL Christmas Hackathon 2026”.

- Published page: <https://davidfreeborn.github.io/christmas/>
- CPL: <https://cpl.sites.northeastern.edu/>
- CPL blog: <https://computationalphilosopher.substack.com/>

## Creator credits and game links

| Game | Verified creator credit | Public profile | Play |
| --- | --- | --- | --- |
| Snow Globe | James (Jay) Robbins | [Jay’s original project](https://github.com/AspectHeat/snow-globe) | [Hosted game](https://cpl-arcade.github.io/arcade/games/snow-globe/) |
| Tree Game | George Little | No verified public profile supplied | [Original Claude artifact](https://claude.ai/artifact/XikvcMJMKitPgrUhEfAN3d) |
| Gravitational Harp | David Freeborn | [Personal website](https://www.davidpeterwallisfreeborn.com/) | [Gravitational Harp](https://cpl-arcade.github.io/arcade/games/gravitational-harp/) |
| Christmas Wars | David Freeborn | [Personal website](https://www.davidpeterwallisfreeborn.com/) | [Christmas Wars](https://cpl-arcade.github.io/arcade/games/christmas-wars/) |
| Forthcoming Christmas tree game | Alice C Helliwell | [Personal website](https://www.alicehelliwell.com/) | Awaiting a playable link |

David’s full name is David Peter Wallis Freeborn; the page uses his public byline, David Freeborn. George’s credit is George Little. Add a profile link for him only after verifying that it belongs to this contributor.

## Snow Globe hosting and phone access

Snow Globe is hosted at `games/snow-globe/`, based on [AspectHeat/snow-globe v1.0.0](https://github.com/AspectHeat/snow-globe/releases/tag/v1.0.0). The landing page links directly to the CPL organisation's hosted copy. Hosting changes are documented in [Snow Globe hosting details](https://github.com/cpl-arcade/cpl-arcade.github.io/blob/main/arcade/games/snow-globe/ARCADE-HOSTING.md).

Both `assets/snow-globe-qr.svg` and `assets/snow-globe-qr.png` encode this exact URL:

```text
https://cpl-arcade.github.io/arcade/games/snow-globe/
```

On a desktop, the Phone QR button opens a modal with the QR code, a copy-link button and a direct Play link. On a touch device, Tilt play opens Snow Globe directly without showing a QR code. The creator credit points to Jay’s own source repository. Snow Globe is served under the CPL Arcade organisation’s HTTPS domain. George’s game remains linked to the original Claude Artifact until an export of the original files is available; no reconstructed version is substituted. The two games by David are also hosted on the CPL Arcade organisation's domain. If the hosted path changes, regenerate both QR files and update the page links together.

## Alice’s reserved place

Alice C Helliwell has a full matching fifth cabinet, with her profile link, an explicitly decorative pixel-tree preview, and a noninteractive Coming soon control. The provisional label Christmas Tree is not a confirmed game title. When her playable URL and real screenshot are supplied, update the title, preview, description and Play links, retaining her credit. Her game is separate from George’s Tree Game.

## Asset provenance

| Asset | Source |
| --- | --- |
| `assets/cpl-pixel.png` | Existing CPL pixel logo from [Conversations on AI](https://davidfreeborn.github.io/conversations-on-ai/), reused from its [original image](https://davidfreeborn.github.io/conversations-on-ai/cpl-pixel.png). The logo links to the official CPL site. |
| `assets/snow-globe.webp` | Actual screenshot of the hosted Snow Globe game. |
| `assets/tree-game.webp`, `assets/tree-game-spring.webp` | Actual screenshots of George’s Tree Game, showing a winter tree and a spring tree. |
| `assets/gravitational-harp.webp` | Actual screenshot of David’s Gravitational Harp. |
| `assets/christmas-wars.webp` | Actual screenshot of David’s Christmas Wars. |
| `assets/arcade-hero.webp` | Generated pixel-art hero created for this showcase, depicting a snowy red arcade cabinet and decorated tree, with a transparent background. |
| `assets/arcade-garland.webp` | Generated transparent pixel-art evergreen garland, created for the Christmas Arcade marquee with crimson bows, gold ornaments and fairy lights. |
| `assets/fonts/PressStart2P-Regular.woff2` | Press Start 2P, self-hosted from the [official Google Fonts source](https://github.com/google/fonts/tree/main/ofl/pressstart2p), used for the ARCADE title. Licence in `assets/fonts/PressStart2P-OFL.txt`. |
| `assets/christmas-arcade.webp` | The original cream-background version of the hero, used for social sharing previews. |
| `assets/snow-globe-qr.svg`, `assets/snow-globe-qr.png` | Static QR codes generated for the hosted Snow Globe URL above. |

Game screenshots were cropped and resized for the gallery.

## Pixel arcade room and soundtrack

The room is full width. Machines use five columns from 1680px, a centred three-plus-two arrangement from 1051px, two columns with the fifth cabinet centred on smaller desktops/tablets and one column on phones. Matching marquee, screen, control deck and base dimensions keep the cabinets aligned; the description area shares the remaining height. The outside checkerboard was replaced by deep navy. The header bulbs occupy their own strip; the side garlands are confined to the cabinet bank and the canopy occupies its own band below the hero artwork, preventing overlapping decorations. A final full-width garland with animated bulbs closes the page below the footer. Individual Christmas bulbs, moving marquee lights and three depths of snow provide motion, all controlled by the persistent Motion switch. Navigation links share an explicit line height; the external-link arrow is an SVG to avoid changing the text baseline.

The December 2026 maximalist redesign uses `arcade-world.webp` (1672 × 941) and its separately composed `arcade-world-mobile.webp` (1086 × 1448). Both were created for this site with the built-in image generator. The responsive room artwork preserves the cabinets and decorations on phones. Game screenshots remain authentic captures inside HTML/CSS cabinet frames.

The body font is Pixelify Sans, self-hosted from the official Google Fonts repository: https://github.com/google/fonts/tree/main/ofl/pixelifysans. Its OFL licence is in `assets/fonts/PixelifySans-OFL.txt`. Press Start 2P is used for title lettering and cabinet marquees.

`arcade.js` controls one looping HTML audio element. Music is enabled by default, attempts playback on arrival, and starts on the first eligible user interaction if autoplay is blocked. Enter Arcade and the persistent Music switch also control playback. The v2 music preference resets the previous version's ambiguous switch state once, then respects deliberate mute choices. The switch displays PLAY when playback is blocked or waiting, ON only when playing, and OFF when muted. Clicking PLAY starts or retries sound directly, including when an automatic attempt is pending; clicking ON mutes it. Music pauses for background tabs and game navigation. The Motion switch pauses snow and decorative lighting; system reduced-motion settings provide its default.

The soundtrack is Tim Beek’s “8Bit Jingle Bells”, using the composer’s original loop under CC BY 4.0. The footer credits the track and composer, links the licence, and provides processing details. Details, original source and processing are in `assets/audio/CREDITS.md` and `assets/audio/provenance.json`. The soundtrack is a composed, released recording; it is not a procedural note generator.
