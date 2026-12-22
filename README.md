# Almira

A private closet that picks an outfit. Tops sit on one wheel and bottoms on the other. Spin, wear, log it.

Plain HTML, CSS and JavaScript. No build step, account or packages.

## Use it online
https://revaan-mishra.github.io/almira/

Your clothes and log stay in the browser you add them in. Nothing is uploaded, and nothing carries over between devices or between the online and local versions.

## Run it on your Mac
Double-click `start.command`, or run:

    python3 -m http.server 8123 --bind 127.0.0.1

Then open http://127.0.0.1:8123. Always use this address: the browser keeps your clothes and log under it.

## Files
- `index.html`: layout and styles
- `app.js`: wheels, spin, closet, log and saving
- `pick.js`: which outfit a spin lands on
- `cut.js`: background removal
- `fit.js`: 3D view

## Tests
With Node installed, run this in the repo folder. Nothing needs installing.

    node --test

## Credits
Almira grew out of an earlier closet app called Hunting Tooth. Some of the code and the 18 sample photos come from it. No licence for reuse has been set.

The typeface is Mona Sans, under the SIL Open Font License in `fonts/`.
