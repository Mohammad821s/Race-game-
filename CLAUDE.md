# CLAUDE.md

Read `AGENTS.md` in this folder first and follow it completely, including Rule 0: update `AGENTS.md`
after every step. `AGENTS.md` is the full handoff; if this file disagrees with it, `AGENTS.md` wins.
When a release or a working rule changes, update this file too.

## Current state (2026-12-16)

- Live: v16.18 · weather 2 - https://mohammad821s.github.io/Race-game-/
- Split screen is desktop only (hidden on phones). Not yet tried with physical controllers, a real GPU
  or audio.
- Known: `verify.mjs` fails on the Ferrari SF90 XX geometry.

## Claude's role

- Publisher only. Take Codex's finished work and publish it directly, with no second review: merge, bump the
  version label, `npm run build`, commit, push, deploy, check the live label.
- Then update `AGENTS.md` and this file, and send Mohammad the link https://mohammad821s.github.io/Race-game-/
- Stop and report only if the merge, build or push fails. Publishing is approved by default.
- Only one agent edits files at a time. Keep reports short, in Arabic.

## Publishing from the Windows PC

- Git has no author identity set there: pass `-c user.name="Claude" -c user.email="noreply@anthropic.com"`
  on commit.
- A push can stop at the "Connect to GitHub" sign-in window. Commit first, check that the commit exists,
  then push.
- Publish `gh-pages` as a new commit on top of `origin/gh-pages` (see `AGENTS.md`), never subtree split or force:
  a diverged history re-uploads the whole game (420 MB).
- Fetch before pushing: Codex may already have published through the GitHub connector.
