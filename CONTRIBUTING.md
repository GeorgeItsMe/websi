# Contributing to websi

Thanks for taking the time. Bug reports, fixes, templates, niches, map sources and translations are all welcome.

## Set up

You need Node.js 22.2 or newer and Google Chrome.

```bash
git clone https://github.com/GeorgeItsMe/websi.git
cd websi
npm install
npm test        # no keys and no network needed
npm start       # http://localhost:4400
```

Your searches, sites and settings live in `pipeline/data/` and `.env`. Git ignores both, so nothing personal ends up in a commit. To work on a throwaway copy of the data, point the app at another folder:

```bash
WEBSI_DATA=/tmp/websi-dev WEBSI_ENV_FILE=/tmp/websi-dev/.env npm start
```

## How the code is organised

There is no build step and no framework: ES modules on the server, plain scripts in the browser, and one runtime dependency (the Anthropic SDK). Please keep it that way; a new dependency needs a good reason.

| Area | Where | Notes |
|---|---|---|
| App pages | `lk/` | `index.html` + `leads.js` (leads), `site.html` + `editor.js` (site editor), `common.js` (shared) |
| Local server and API | `pipeline/server.mjs` | Listens on `127.0.0.1`; built sites are served from a second port |
| Collecting | `pipeline/run.mjs`, `pipeline/lib/sources/` | One module per map service |
| Website checks, priority | `pipeline/lib/check-site.mjs`, `pipeline/lib/score.mjs` | |
| Building sites | `pipeline/sites/` | `content.mjs` (listing → content), `templates/`, `niches/`, `build.mjs` |
| Chat edits | `pipeline/sites/agent.mjs` | A tool loop on the Claude Messages API |
| Tests | `pipeline/test/` | Claude and the image services are replaced by local stand-ins |

Two things worth knowing before you read the code:

- **Comments are mostly in Russian**, the language the project started in. New code and comments in English are welcome, and so are translations of existing comments.
- **Russian is the source language of the interface.** A Russian string in the code is also its translation key (see below). Do not replace those strings with English ones.

## Common changes

### A new website template

Add a file to `pipeline/sites/templates/` with two exports:

- `meta`: key, name, kind (`service` or `venue`), fonts and photo slots;
- `render(content, { css })`: returns the full `index.html`.

Look at `master.mjs` for the smallest example. A template must render without photos, must escape everything it prints (`h()` from `_shared.mjs`), and must take every visible string from `strings(content)` so that it works in all nine languages. The app picks the new template up by itself.

### A new niche

Add a file to `pipeline/sites/niches/` modelled on `plumbing.mjs`: copy, services, steps, photo briefs. The rule for the copy is strict: only what is true for *any* business of that niche. No prices, deadlines, guarantees, years in business or "best in town".

### A new map source

Add a module to `pipeline/lib/sources/` that exports `search({ page, niche, city, limit, lang, log })` and returns records in the same shape as the existing sources, then wire it into `pipeline/run.mjs`. Collecting must work in a visible browser at a human pace, and must stop and wait when the service shows a captcha.

### A new image service

Add one function to `PROVIDERS` in `pipeline/lib/imagegen.mjs`. It receives a prompt and an aspect ratio and returns `{ bytes, ext }`.

## Translations

The interface is translated into eight languages from Russian.

- In browser code a string goes through `t('Русский текст')`; on the server through `L('Русский текст')`. Plurals use `tn()` and `P()`.
- After adding or changing a string, run `node lk/i18n/extract.mjs`. It rewrites `lk/i18n/ru.json`, the list of all strings.
- Translate the new keys in every `lk/i18n/<lang>.json`, then run `node lk/i18n/check.mjs`. It must print `0 errors`.
- Strings of the generated sites and of the owner messages live in `pipeline/sites/locales/<lang>.json`, with symbolic keys.

`lk/i18n/BRIEF.md` is the translator's brief: vocabulary, register and the hard rules. If you speak one of the languages natively, corrections to the existing translations are very welcome.

## Pull requests

- Keep a pull request to one topic.
- Run `npm test` and, if you touched interface strings, `node lk/i18n/check.mjs`.
- For a visible change, add a screenshot.
- Never commit keys, `.env`, `pipeline/data/` or `pipeline/.chrome-profile/`. They are in `.gitignore`; please keep them there.
- Do not put real collected businesses into tests, screenshots or examples. Use invented names and `555` phone numbers.

## Reporting bugs

Open an issue with what you did, what you expected and what happened. For collecting problems, include the map service, the niche and city, and the last lines of the progress log. For a security problem, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
