# Almira

A private closet that puts outfits together from your own clothes: a top, a bottom, a layer worn open or closed, and shoes. Pick a vibe and spin, or build it by hand. Log what you wore.

Plain HTML, CSS and JavaScript. No build step, account or packages.

## Use it online
https://revaan-mishra.github.io/almira/

Your clothes and log stay in the browser you add them in. Nothing is uploaded, and nothing carries over between devices or between the online and local versions.

## Run it on your Mac
Double-click `start.command`, or run:

    python3 -m http.server 8123 --bind 127.0.0.1

Then open http://127.0.0.1:8123. Always use this address: the browser keeps your clothes and log under it.

## Back up
In Closet, **Save a backup** downloads one file with your clothes, photos, vibes and log. **Restore a backup** adds what is missing and keeps what is already there, so it also works for copying a closet to another browser or device. The file is not locked: anyone who has it can see your photos and log.

## Files
- `index.html`: layout and styles
- `app.js`: the screens, closet and log
- `stage.js`: what is on now, and how it moves
- `figure.js`: drawing one outfit
- `layer.js`: how a layer opens and closes over a top, worked out from one photo
- `style.js`: kinds of clothes, and the vibes
- `pick.js`: which outfit a spin lands on
- `data.js`: checking and saving data, and backups
- `cut.js`: background removal
- `fit.js`: 3D view
- `samples.js`: the sample clothes

When a change goes online, raise the number after `?v=` in `index.html` and in every `import` line, all to the same number. Browsers then never mix old and new files; a test checks it.

## Tests
With Node installed, run this in the repo folder. Nothing needs installing.

    node --test

## Credits
Almira grew out of an earlier closet app called Hunting Tooth. Some of the code and 18 sample photos of tops and bottoms come from it. No licence for reuse has been set. Hangers and background were cleaned out of those photos.

The sample jacket was cut out from a free photo:
- Zip jacket: [Bulbul Ahmed](https://unsplash.com/photos/blue-zip-up-hoodie-jacket-TcRaVI3LXds), Unsplash License

The sample shoes are pictures made from 3D scans of real shoes: [Scanned Objects](https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/) by Google Research, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: each scan is one shoe, mirrored into a pair, lit and pictured from the side and from the front.
- White canvas trainers: `Mens_Striper_Sneaker_in_White_rnp8HUli59Y`
- Black lace-up boots: `MARTIN_WEDGE_LACE_BOOT`
- Black penny loafers: `Mens_Gold_Cup_ASV_Capetown_Penny_Loafer_in_Black_GkQBKqABeQN`
- Tan derby shoes: `Timberland_Mens_Earthkeepers_Stormbuck_Lite_Plain_Toe_Oxford`
- Red slip-ons: `Timberland_Mens_Earthkeepers_Casco_Bay_Canvas_SlipOn`

The typeface is Mona Sans, under the SIL Open Font License in `fonts/`.
