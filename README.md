# arcade

Little games for little hands, at [arcade.hrmnjt.dev](https://arcade.hrmnjt.dev).

A plain static site: no build step, no dependencies and nothing from third
parties. Everything that gets served is in `public/`, one folder per game.

## Keysmash

Smash the keyboard and every key prints something big and colourful, with a
note to go with it. Letters print as capitals, keys without a character print
an emoji, and so does a click or a tap. Each glyph fades after about six
seconds.

For the grown-up:

- Start goes full screen. To leave, hold Esc in Chrome and Edge, or press it
  once in other browsers.
- Once started, every key belongs to the game, browser shortcuts such as
  reload and find included. No page can block OS-level ones like Cmd+W or
  Cmd+Tab.
- The controls in the top right corner (all games, clear, sound, full screen)
  work by mouse or touch only, and the time left shows beside them. They hide
  while the keyboard is busy; move the mouse to bring them back.

## Pairs

Sixteen cards lie face down: eight pictures, two cards of each. Turn a card
over to see its picture. Only one card shows at a time, so turning over another
hides the first, unless the two match: then both stay face up and are put
away. The round is over when every pair has been found.

A small stopwatch above the cards starts with the first card and stops with
the last pair, so it shows how long the round took. Play again deals a new
round, as many as fit in the session.

A card turns with a click, a tap, or the arrow keys and Enter or Space. Each
picture plays its own note.

For the grown-up:

- Start goes full screen. Press Esc to leave.
- The controls in the top right corner (all games, sound, full screen) work by
  mouse or touch only, and the time left shows beside them.

## ABC

One big letter at a time with a picture and a word to match, and a couple of
pictures for each letter. Tap the card or press any non-letter key to move on;
press A–Z to jump straight to that letter and see another picture for it.

For the grown-up:

- Start goes full screen. Press Esc to leave.
- The controls in the top right corner (order, all games, sound, full screen)
  work by mouse or touch only, and the time left shows beside them. Use the
  order button (`A–Z` / `Random`) to switch between sequential and random order
  at any time during play.

## Time limit

Every session lasts 1 minute. When the time is up the game says "All done!"
and stops answering keys and taps. Hold the button on that screen for two
seconds to get back to Start.

The Settings page, linked from the front page, can change the limit to 2 or 5
minutes. A change lasts until the tab is closed; after that it is 1 minute
again.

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
   `--hue-1` to `--hue-8`) and light/dark support, and `/shared/game.css` for
   the Start screen, "All done!" screen and corner controls.
3. Add a card for it to the list in `public/index.html`.
4. Call `setupShell` from `/shared/shell.js` to wire up Start, full screen,
   the session timer, sound mute and hold-to-play-again; Keysmash and Pairs
   show how to use it.
5. For sound, `/shared/sound.js` is a small synth that plays soft notes.

## Credits

The typeface is [Fredoka](https://fonts.google.com/specimen/Fredoka), under the
SIL Open Font License (`public/shared/fonts/OFL.txt`).
