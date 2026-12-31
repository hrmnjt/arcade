# arcade

Small browser games for a young child, served as a static site from `public/`
on Cloudflare Workers.

Read these before making changes:

- [README.md](README.md) — project layout, games, and how to run and test
  locally.
- [CONTRIBUTING.md](CONTRIBUTING.md) — how changes ship and the house rules
  (apply to people and coding agents alike).

## Quick reference

- **Branch from `main`.** Ship changes through pull requests; never push
  directly to `main` or run `wrangler deploy` by hand.
- **No build step, no dependencies, no third parties.** Plain HTML, CSS and ES
  modules under `public/`, with all assets in the repo and nothing leaving the
  browser.
- **Verify changes.** Run `node --test`, add unit tests in `tests/` for new
  DOM-free logic, and try UI changes in a browser (`npx wrangler dev` or
  `python3 -m http.server --directory public`).
