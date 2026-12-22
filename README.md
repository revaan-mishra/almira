# Almira

A private closet that picks an outfit. Tops sit on one wheel and bottoms on the other. Spin, wear, log it.

Plain HTML, CSS and JavaScript. No build step, account or packages.

## Run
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

## Before publishing
The original app and its 18 sample photos were made by someone else, and no licence was found. Do not publish until that is settled.
