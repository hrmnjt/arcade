# arcade

Little games for little hands, at [games.hrmnjt.dev](https://games.hrmnjt.dev).

A plain static site: no build step, no dependencies and nothing from third
parties. Everything that gets served is in `public/`, one folder per game.

## Keysmash

Smash the keyboard and every key prints something big and colourful, with a
note to go with it. Letters print as capitals, keys without a character print
an emoji, and so does a click or a tap. Each glyph fades after about six
seconds.

For the grown-up:

- Every session has a time limit. Pick 5, 10, 15 or 20 minutes on the start
  screen; the pick is remembered, and the time left shows beside the corner
  controls.
- When the time is up the game says "All done!" and stops answering keys and
  taps. Hold the button on that screen for two seconds to get back to Start.
- Start goes full screen. To leave, hold Esc in Chrome and Edge, or press it
  once in other browsers.
- Once started, every key belongs to the game, browser shortcuts such as
  reload and find included. No page can block OS-level ones like Cmd+W or
  Cmd+Tab.
- The controls in the top right corner (all games, clear, sound, full screen)
  work by mouse or touch only. They hide while the keyboard is busy; move the
  mouse to bring them back.

## Run and test

```sh
npx wrangler dev                           # Cloudflare's local runtime
python3 -m http.server --directory public  # or any static file server
node --test                                # the unit tests in tests/
```

## Deploy

Merging a pull request into `main` deploys it. [CONTRIBUTING.md](CONTRIBUTING.md)
has the workflow and the house rules.

The site is a Cloudflare Worker with no code, only the files in `public/`
(see `wrangler.jsonc`). Workers Builds watches `main`, runs `node --test` as
the build command and then `npx wrangler deploy`, so a failing test stops the
deploy. Those settings are in the Cloudflare dashboard under Workers & Pages →
`arcade` → Settings → Builds, and the Worker's name there has to match `name`
in `wrangler.jsonc`.

## Add a game

1. Create `public/<name>/index.html`, with the game's own CSS and JS beside it.
2. Link `/shared/base.css` for the font, the palette (`--paper`, `--ink`,
   `--hue-1` to `--hue-8`) and light/dark support.
3. Add a card for it to the list in `public/index.html`.

## Credits

The typeface is [Fredoka](https://fonts.google.com/specimen/Fredoka), under the
SIL Open Font License (`public/shared/fonts/OFL.txt`).
