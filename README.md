# arcade

Little games for little hands, at [games.hrmnjt.dev](https://games.hrmnjt.dev).

A plain static site: no build step, no dependencies, and no third-party
requests (the font is self-hosted). Everything that gets served is in `public/`.

## Games

### Keysmash (`/keysmash/`)

Smash the keyboard and every key prints something big and colourful, with a
note to go with it.

- Letters print as capitals, to match the keycaps.
- Space leaves a dot, Enter starts a new row, Backspace erases.
- Every other key (Shift, Tab, Esc, arrows, F-keys) prints a random emoji: an
  animal, some food, something that goes.
- A click or a tap prints an emoji too, so it also works on a tablet.
- Each glyph stays for about six seconds and then fades where it stands. That
  is time enough to spell a short word; once the last glyph has gone, the next
  word starts from the beginning of an empty page.

For the grown-up:

- The game opens on a Start button. Pressing it starts the game and goes full
  screen, which a browser only allows from a real click, tap or key press.
  Typing a letter, a number, Space or Enter on that screen does the same.
- In Chrome and Edge the game captures Escape while it is full screen, and
  leaving takes a long press of Escape. Elsewhere one press leaves full screen
  and the game carries on in the window.
- The controls in the top right corner (all games, clear, sound, full screen)
  work by mouse or touch only, because every key belongs to the game. They hide
  while the keyboard is busy; move the mouse to bring them back.
- Once started, the page swallows every shortcut a browser lets it (reload,
  find, print, zoom, right-click), but no page can block OS-level ones such as
  Cmd+W, Cmd+Q or Cmd+Tab.
- Until Start is pressed the page behaves like any other, so that is the moment
  to reload it or open DevTools.

## Run it locally

```sh
npx wrangler dev                           # Cloudflare's local runtime
python3 -m http.server --directory public  # or any static file server
```

## Test

```sh
node --test
```

Covers what each key prints and which note it plays (`public/keysmash/keys.js`).

## Deploy

The site runs on Cloudflare Workers static assets: a Worker with no code, only
the files in `public/`, configured in `wrangler.jsonc`.

A merged pull request is the only way to deploy; [CONTRIBUTING.md](CONTRIBUTING.md)
has the workflow and the house rules. Cloudflare's Workers Builds watches this
repository and, on every push to `main`, runs the build command and then the
deploy command. The settings live in the Cloudflare dashboard, under Workers &
Pages → `arcade` → Settings → Builds:

| Setting        | Value                 |
| -------------- | --------------------- |
| Git repository | `hrmnjt/arcade`       |
| Git branch     | `main`                |
| Build command  | `node --test`         |
| Deploy command | `npx wrangler deploy` |

A failing test fails the build, so nothing is deployed. No secrets are needed
in GitHub: Cloudflare creates its own API token for builds. The Worker's name
in the dashboard has to match `name` in `wrangler.jsonc`.

Pull requests are checked by GitHub Actions (`.github/workflows/ci.yml`),
which runs the same tests and a dry-run of the deploy. `main` only accepts
pull requests with that check green; the ruleset is in
`.github/rulesets/protect-main.json`.

## Add a game

1. Create `public/<name>/index.html`, with the game's own CSS and JS beside it.
2. Link `/shared/base.css` for the font, the palette (`--paper`, `--ink`,
   `--hue-1` to `--hue-8`) and light/dark support.
3. Add a card for it to the list in `public/index.html`.

## Credits

The typeface is [Fredoka](https://fonts.google.com/specimen/Fredoka), under the
SIL Open Font License (`public/shared/fonts/OFL.txt`).
