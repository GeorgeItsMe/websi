<p align="center">
  <img src="docs/mascot.png" width="88" alt="">
</p>

<h1 align="center">websi</h1>

<p align="center">
  <b>Find local businesses that have no website, build each one a site, and offer it to the owner.</b><br>
  Open source. Runs on your computer. Your own keys, your own data.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5b54e0" alt="MIT license"></a>
  <a href="#run"><img src="https://img.shields.io/badge/node-22.2%2B-5b54e0" alt="Node.js 22.2 or newer"></a>
  <a href="https://github.com/GeorgeItsMe/websi/actions/workflows/test.yml"><img src="https://github.com/GeorgeItsMe/websi/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="#languages"><img src="https://img.shields.io/badge/interface-9%20languages-5b54e0" alt="Interface in 9 languages"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-5b54e0" alt="Pull requests welcome"></a>
</p>

<p align="center">
  <a href="#prompt">Install with one prompt</a> ·
  <a href="#run">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#keys">Keys</a> ·
  <a href="#command-line">Command line</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<a id="prompt"></a>

## Install with one prompt

Copy this into Claude Code, Cursor, Codex or any other coding agent that can run commands on your computer. It installs websi, runs the tests and opens the app in your browser.

```text
Install and start websi on this computer. It is an open-source app that runs locally:
it finds businesses that have no website and builds each one a site.
Source: https://github.com/GeorgeItsMe/websi

1. Check that Node.js 22.2 or newer and Google Chrome are installed. If one is missing,
   tell me how to install it on my system and wait.
2. Clone the repository into a folder named "websi". If the folder already exists,
   run "git pull" in it instead.
3. In that folder run "npm install", then "npm test". The tests need no keys and no
   network. If a test fails, show me the output and stop.
4. Start the app in the background with "npm start -- --open", so it keeps running
   after you reply. It opens http://localhost:4400 in my browser. If the port is
   taken, add "--port" with a free one.
5. Tell me the address of the app, how to run my first search (a type of business
   and a city), and how to stop the app.

API keys are optional, and I add them myself in the app under "Settings and keys".
Do not ask me for keys, do not change the project's code, and do not install anything
globally without asking me first.
```

Rather type the commands yourself? There are three of them in [Quick start](#run).

## See it in 47 seconds

<p align="center">
  <a href="https://websi-mu.vercel.app/video/websi-announce-en.mp4">
    <img src="docs/demo.webp" width="860" alt="A 47-second film about websi: a search for Georgian restaurants in Brooklyn, the list of businesses that need a website, a site built for one of them, an edit made by chat, and the message to the owner">
  </a>
  <br>
  <sub>The preview is silent. <a href="https://websi-mu.vercel.app/video/websi-announce-en.mp4"><b>▶ Watch the film with sound</b></a></sub>
</p>

## What it is

websi is a tool for freelancers and one-person web studios. A lot of local businesses, such as a barber, a plumber or a family restaurant, still have no website, a dead one, or only a social media page. websi finds them on maps, builds each one a real site from its own listing, and drafts the first message to the owner. You send the message yourself; if the owner likes the site, you have a client.

Everything happens on your machine. There is no account, no subscription and no server of ours. Collecting businesses and building sites need no keys at all. The optional extras (AI copy and chat edits, generated photos, one-click publishing) use services you connect with your own keys.

<p align="center">
  <img src="docs/hero.jpg" alt="The websi app with a list of leads, and a website it built for one of them, on desktop and on a phone">
</p>

## What you can do with it

| | |
|---|---|
| **Collect** | Type a niche and a city. websi opens a Chrome window and collects businesses from Google Maps, or from Yandex Maps and 2GIS in Russia. |
| **Pick** | Every business gets a website status (none, down, social pages only, outdated) and a priority that says who to contact first, with the reasons spelled out. |
| **Build** | One click turns a listing into a one-page site: name, phone, address, map, opening hours and rating, in the language of the business. |
| **Edit** | Tell the chat "make the accent green and add a service", and Claude changes the site. Every edit can be undone. |
| **Deliver** | Publish to your own storage or download a ZIP, then send the owner the link with a message websi drafts for you. |

<a id="run"></a>

## Quick start

You need:

- [Node.js](https://nodejs.org) 22.2 or newer
- [Google Chrome](https://www.google.com/chrome/)

```bash
git clone https://github.com/GeorgeItsMe/websi.git
cd websi
npm install
npm start
```

Open http://localhost:4400. Type a niche and a city, press **Search**, and leave the Chrome window that opens alone until the list fills in. That's it: no keys, no sign-up.

To stop the app, press `Ctrl+C` in the terminal. Your searches and sites stay in `pipeline/data/`.

<details>
<summary>Chrome is not found, or the port is busy</summary>

- **Chrome in an unusual place.** Point websi at it: `CHROME_PATH="/path/to/chrome" npm start`.
- **Port 4400 is taken.** Pick another: `node app.mjs --port 4410`. Built sites are served from the next port (4411).
- **A captcha appears in the Chrome window.** Solve it there. Collecting continues on its own.
- **Windows and Linux.** websi is developed on macOS. The automated tests also run on Linux; collecting on Linux and Windows is expected to work but is less tested. If something breaks, please [open an issue](https://github.com/GeorgeItsMe/websi/issues).

</details>

## A tour

### 1. Find businesses and see who needs a site

websi checks every website it finds: does the domain exist, does the page open, is it a parked placeholder, does it work on a phone. The lead card explains the verdict and the priority in plain words.

<img src="docs/leads.png" alt="The list of leads with one lead card open: website status, priority and the reasons for it">

### 2. Build a site in one click

The site is assembled from the listing and a template. Nothing about the business is invented: no prices, no guarantees, no fake reviews. A rating is shown only when it is good.

<img src="docs/site.jpg" alt="A website built for a Georgian restaurant: name, opening hours, rating from Google Maps and a booking button">

### 3. Edit by chatting

Connect Claude and describe the change. The agent edits the content, the styles or the page itself, and you can undo each step.

<img src="docs/editor.jpg" alt="The site editor: a preview on the left and a chat with Claude on the right">

### 4. Send it to the owner

websi drafts the first message in the owner's language and opens WhatsApp, Telegram, SMS or email with the text filled in. It never sends anything on its own.

<img src="docs/message.jpg" alt="The message to the owner, with buttons that open WhatsApp, SMS or a call">

## How it works

```mermaid
flowchart LR
    A([Niche and city]) --> B["Collect<br>Google Maps, Yandex Maps, 2GIS"]
    B --> C["Check websites<br>none, down, social only, outdated"]
    C --> D["Rank leads<br>need, activity, fit, reach"]
    D --> E["Build a site<br>template + listing + niche copy"]
    E --> F["Edit<br>chat with Claude, undo"]
    F --> G["Deliver<br>your storage or a ZIP"]
    G --> H([Message the owner<br>you press send])
```

- **Collecting drives an ordinary Chrome window**, not a maps API, so it needs no key. It reads the data the map page itself receives. If a captcha appears, you solve it in that window.
- **A site is a template plus content.** The content (`content.json`) is assembled from the listing and the copy for its niche. The template turns it into a single `index.html` with no dependencies except the embedded map.
- **The content rule.** A site says about a business only what its listing says. Prices, deadlines, guarantees and reviews are never invented, neither in the prepared copy nor in the prompts for Claude.
- **Sites are written in the language of the business.** The app can be in English while the site for a hairdresser in Leipzig is in German.

<a id="keys"></a>

## Keys (all optional)

Connect services in the app under **Settings and keys**. Values are saved to a `.env` file in the project folder, which git ignores. See [`.env.example`](.env.example) for every setting.

| Service | What it adds | Without it |
|---|---|---|
| **Claude** | Copy for new niches and languages, copy tailored to one business, chat edits, message variants | Sites use prepared niches or a generic layout built from the listing's categories; you edit with buttons |
| **Image service** | Generated photos for the sites | Stock photos of the niche, your own uploads, or a clean site without photos |
| **S3 storage** | A public link to the site in one click | You download the site as a ZIP and host it anywhere |

**Claude.** The easiest way is `ant auth login` in a terminal; then no key is needed. Or create a key at [console.anthropic.com](https://console.anthropic.com) and paste it into the settings. The default model is `claude-opus-5-5`. If you go through a gateway that speaks the Anthropic API, enter its address.

**Images.** The OpenAI Images API (or any service compatible with it), or YandexART. Generated photos are remembered per niche, so the next sites of that niche reuse them at no cost.

**Publishing.** Any S3-compatible storage with public read access: Cloudflare R2, AWS S3, Yandex Object Storage, Selectel. The **Check** button uploads a test file and opens it at the public address.

Calls to these services are billed to your key. One new niche is one request to Claude; a chat edit is one to several.

<a id="languages"></a>

## Languages, maps and templates

- **Interface:** English, Spanish, Portuguese, German, French, Turkish, Chinese, Japanese, Russian. Switch in the top right corner.
- **Maps:** Google Maps for most of the world; Yandex Maps and 2GIS for Russia. Businesses found on several maps are merged by phone, name and location.
- **Templates:** *Tradesman* for services and trades, *Feast* and *Arch* for restaurants, cafes, salons and other venues. Switch at any time; the content stays.
- **Niches:** prepared copy ships for two niches, in Russian. For every other niche and language, Claude writes the copy when the first site is built and websi caches it. Without Claude you get a generic layout.

## Command line

Everything the buttons do is also a command:

```bash
node pipeline/run.mjs "hairdresser" "Leipzig" --sources google --lang de   # collect and check websites
node pipeline/site.mjs "Side Cut" --template arch --ai                     # build a site for a collected business
node pipeline/photos.mjs "Side Cut" --dry                                  # print the photo briefs
node pipeline/check.mjs example.com                                        # check a single website
npm test                                                                   # run the tests
```

Collecting, website statuses and the priority score are described in [pipeline/README.md](pipeline/README.md).

## Project layout

```
app.mjs                  starts the app
lk/                      the app: pages, styles and scripts, no build step
lk/i18n/                 interface translations and their tools
pipeline/
  run.mjs                collecting, website checks, priority
  server.mjs             local server and API
  lib/                   settings, Claude, images, S3, ZIP, map sources
  sites/
    templates/           website templates
    niches/              prepared niches: copy, services, photo briefs
    stock/               stock photos that may be redistributed
    locales/             strings of built sites and owner messages, nine languages
    build.mjs            build, photos, edit history, archive, publishing
    agent.mjs            chat edits
  test/                  tests; no keys or network needed
  data/                  your searches and sites (ignored by git)
```

The app has one runtime dependency, the official Anthropic SDK. There is no bundler and no framework: plain ES modules on the server and plain scripts in the browser.

## Privacy and security

- The server listens on `127.0.0.1` only and rejects requests that come from other web pages.
- Keys never reach the browser: the app sees only "set" and the last four characters.
- Built sites are served from a separate port, which the browser treats as a different origin, so a site's scripts cannot call the app's API.
- The edit agent can change only the folder of its own site.
- Collected data stays in `pipeline/data/` on your disk. Nothing is uploaded unless you publish a site or call a service you connected.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## FAQ

**Is it really free?**
Yes. The code is MIT-licensed and there is no paid tier. You pay only the services you choose to connect, at their prices.

**Do I need an API key to try it?**
No. Collecting, website checks, ranking, building sites from templates, editing with buttons and ZIP export all work without keys.

**Why does a Chrome window open?**
Map services block headless scrapers quickly. websi drives a normal, visible Chrome with its own profile and reads what the page itself loads. Keep the window open while a search runs.

**Is collecting from maps allowed?**
The terms of use of map services may restrict automated collection. websi works at a human pace in a real browser, but how you use it is your responsibility. Check the rules that apply to you.

**Will it message businesses for me?**
No, on purpose. websi drafts the text and opens the messaging app; you press send, one message at a time.

**Can I host the app online?**
The app is a program for your computer, not a web service: collecting needs a Chrome window and the data needs a disk. What goes online is the sites you build.

**Collecting from Yandex returns names in Latin letters.**
That happens through a VPN. Collect Yandex Maps and 2GIS without one. Google Maps is not affected.

## Status

websi is at version 0.1. Collecting, website checks, ranking, building, editing and export work end to end. The integrations with Claude, image services and S3 storage are covered by tests against local stand-ins; if a real service behaves differently for you, please [open an issue](https://github.com/GeorgeItsMe/websi/issues).

## Contributing

Bug reports, templates, niches, translations and fixes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, how to run the tests and how translations work.

## Licence

[MIT](LICENSE).

The fonts Onest, Literata, Montserrat, Manrope and Geist are distributed under the SIL Open Font License. The stock photos of the Georgian cuisine niche are credited in [`pipeline/sites/stock/georgian/credits.json`](pipeline/sites/stock/georgian/credits.json).
