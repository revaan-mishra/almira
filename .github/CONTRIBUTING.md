<picture>
  <source media="(max-width: 600px)" srcset="https://github.com/revaan-mishra/almira/raw/main/.github/readme/contributing-phone.webp">
  <img src="https://github.com/revaan-mishra/almira/raw/main/.github/readme/contributing.webp" width="100%" alt="A shirt, then the same shirt with trousers, then with a cardigan over it, then with shoes.">
</picture>

# Add a piece

Every outfit starts with one thing. So does helping: a bug you spotted, an occasion we're missing, or a line of code.

## No code needed

- **[Something looks off](https://github.com/revaan-mishra/almira/issues/new?template=bug.yml).** A jacket that opens strangely, a cut-out with a missing sleeve, a button that does nothing.
- **[Suggest an occasion or a style](https://github.com/revaan-mishra/almira/issues/new?template=vibe.yml).** Name it and say what you'd wear.
- **[Share an idea](https://github.com/revaan-mishra/almira/issues/new?template=idea.yml).** Tell us what you were trying to do when you wished for it.

Everything posted here is public. Keep your backup file to yourself: it holds your photos and your log.

## Try it on

There is nothing to install. Fork the repo, then run this in its folder:

```bash
python3 -m http.server 8123 --bind 127.0.0.1
```

Open http://127.0.0.1:8123 and press Shuffle. The [README](https://github.com/revaan-mishra/almira/blob/main/README.md) shows which file does what, under **Find your way around the code**.

Planning something big? Open an idea first, so you don't sew a whole coat nobody ordered.

## What makes it Almira

**The clothes are the loudest thing on screen.** Everything around them is paper, wood and brass, and nothing hangs behind the outfit in front.

**One shape means one thing.** An arch is an outfit, a tile is a piece, a calendar page is a day, the burgundy thread ties together what belongs together, a shop tag is not yours yet, and a case is a trip. Sizes, corners and spaces come from one short list at the top of the styles, and a test keeps it that way.

**One strong colour, for the one thing to press and for what you chose.** In walnut it is burgundy. Close to the outfit, Wear it has it. Step back to the whole wardrobe and it slides over to Shuffle. A lock that is on has it too. Every colour a wardrobe can be painted has its own, at the top of the styles, and a test checks that words stay readable in all of them.

**Things move the way they would.** Clothes swing from their hooks, paint runs, a label is flicked away. Nothing moves for people who asked their device for less motion.

**One job per screen.** If a screen needs explaining, it's carrying too much.

**Plain words.** Sentence case, and names people would say out loud. Headings in Rozha One, the rest in Mona Sans.

**It stays in your browser.** No accounts, no uploads, no trackers, no requests to anywhere else.

**Plain HTML, CSS and JavaScript.** No packages and no build step.

A few things were left out on purpose: the weather, marking clothes for the wash, and clothes that are drawn or generated. Only photos of real clothes hang in here.

## Before you send it

1. **Run the tests.** You need Node, and nothing else.

   ```bash
   node --test
   ```

2. **Look at it.** Try a wide window and a phone-sized one.
3. **Protect what people have saved.** Clothes and logs from older versions must still open. Never rename the storage keys in `app.js`, or saved clothes will disappear.
4. **Changed an app file?** Raise the number after `?v=` in `index.html` and in every `import` line, all to the same number.
5. **Adding a photo?** Only use one whose licence allows a public app, and add its source to the credits in the README.

Then open a pull request. Keep it to one change, and add a before and after picture if it changes how something looks.

## About the licence

Almira is open source under the [MIT licence](https://github.com/revaan-mishra/almira/blob/main/LICENSE), and anything you add is shared under it too. The sample jacket, the shoes and the typeface keep their own licences, listed in the [README](https://github.com/revaan-mishra/almira/blob/main/README.md) under **Credits and licences**.

Be kind while you're here. The [code of conduct](https://github.com/revaan-mishra/almira/blob/main/.github/CODE_OF_CONDUCT.md) is short.
