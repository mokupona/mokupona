# shared-context

This branch holds information that everyone with access to the moku pona
repository should know, and that every Claude session reads at the start of
its work.

## Rules

- **Never merged into `main`** (or any other branch), and `main` is never
  merged into it. It has its own history, separate from the app, and Railway
  does not deploy it.
- **Text files only**: Markdown (`.md`) or plain text (`.txt`). No code,
  images, binaries or generated files.
- **No secrets** and no personal data of members or guests.

## What belongs here

- Decisions and agreements the team has made (and why)
- Current priorities, ongoing work and who is on it
- People, roles and contacts relevant to the club and the site
- Gotchas, credentials *locations* (never the secrets themselves) and
  operational notes that don't fit in the code or `docs/`

What doesn't belong here: anything the code or `docs/` already records.

## How to use it

- Read it: `git fetch origin shared-context && git show origin/shared-context:README.md`
  (list everything with `git ls-tree -r --name-only origin/shared-context`).
- Add to it: commit Markdown files directly to this branch, one file per
  subject (for example `decisions.md`, `people.md`, `priorities.md`), and
  link new files from the index below. Keep entries short and dated.
- Update in place rather than appending duplicates, and delete what is no
  longer true.

## Index

- `README.md`: this file
- `TODO.md`: open tasks for the team, by owner
- `catering-pre-davos.md`: pre-Davos catering event: links, prices, open questions
- `catering-pre-davos-checklist.md`: preparation check list for the 16 January dinner
