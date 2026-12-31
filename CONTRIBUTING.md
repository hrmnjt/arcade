# Working on arcade

A few rules for changing this site. They apply to people and to coding agents
alike.

## How a change ships

1. Branch from `main`. Nobody pushes to `main` directly; it only moves through
   pull requests.
2. Open a pull request. GitHub Actions runs the unit tests and a dry-run of the
   deploy. That is the `Test` check.
3. Merge once `Test` is green.
4. Cloudflare Workers Builds picks up the new `main`, runs the tests again and
   deploys to arcade.hrmnjt.dev.

Production is always exactly what is on `main`, so don't run `wrangler deploy`
by hand.

If a bad change gets out, revert its pull request; the revert deploys like any
other merge. If it can't wait for that, roll back to the previous version in
the Cloudflare dashboard (Workers & Pages → `arcade` → Deployments), then
revert, so that `main` and production agree again.

## Before opening a pull request

- `node --test` passes.
- You have played the change in a browser (`npx wrangler dev`, or
  `python3 -m http.server --directory public`).
- New logic that doesn't need a browser has a test in `tests/`.

## House rules

- **No build step, no dependencies.** Plain HTML, CSS and JavaScript modules
  that run as written.
- **Nothing from third parties.** No CDNs, analytics, trackers, ads or embeds.
  Fonts and other assets live in the repo. The players are small children.
- **Nothing leaves the browser.** No accounts, no forms, no data collection.
  `localStorage` for a preference such as mute is fine.
- **Gentle on the senses.** No flashing or strobing, sound is soft and can be
  muted, and `prefers-reduced-motion` is respected.
- **One folder per game** under `public/`, with its own HTML, CSS and JS. The
  font, palette and light/dark colours come from `/shared/base.css`.
- **Every input does something.** A game should work with a keyboard, a mouse
  and a touch screen wherever that makes sense.

## Repository settings

`main` is protected by the ruleset in `.github/rulesets/protect-main.json`:
changes need an up-to-date pull request with a green `Test` check, and force
pushes and deletion are blocked. Nobody is exempt, the owner included.

Under Settings → General → Pull Requests, rebase merging is used, with
**Always suggest updating pull request branches**, **Allow auto-merge**, and
**Automatically delete head branches** turned on.

GitHub does not read `.github/rulesets/protect-main.json` by itself. It is a
copy to import (Settings → Rules → Rulesets → New ruleset → Import a ruleset),
so change the file and the setting together. The check is matched by name: if
the `Test` job in `.github/workflows/ci.yml` is renamed, rename it in the
ruleset too.
