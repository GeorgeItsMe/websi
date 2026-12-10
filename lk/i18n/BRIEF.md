# Translation brief: the websi app

You are translating the **websi app** from Russian into one target language. The landing page of the same product is already localized; its brief is `i18n/BRIEF.md` in the repository root. **Read the "Market sheets" entry for your language there first** and follow its register, quote marks, number formats and vocabulary, so the app and the landing read as one product.

## What the product is

websi is an open-source tool that runs on the user's own computer. The user is a freelancer or a one-person web studio. The app:

1. collects local businesses from maps (Google Maps; in Russia also Yandex Maps and 2GIS) for a niche and a city,
2. checks each business's website and marks the ones with no site, a dead site, only social pages or an outdated site,
3. builds a one-page website for such a business from its map listing,
4. lets the user edit the site by chatting with Claude, generate photos, publish it,
5. drafts a first message to the business owner. The user sends it by hand.

## Two files, two audiences

You translate two JSON files. Write the result next to each source file as `<lang>.json`.

| Source | Output | Who reads the text |
|---|---|---|
| `lk/i18n/ru.json` | `lk/i18n/<lang>.json` | The websi user, inside the app |
| `pipeline/sites/locales/ru.json` | `pipeline/sites/locales/<lang>.json` | Customers of a local business (the generated website) and the business owner (the outreach message) |

### `lk/i18n/ru.json`: the app interface

The **key is the Russian text itself**; the value in the source repeats it. In your file keep every key exactly as it is, character for character, and replace only the value:

```json
{ "Найти": "Search", "Выбрано {n}": "{n} selected" }
```

Register: Russian uses informal «ты». Use the register your market sheet gives for product UI. Buttons, tabs, table headers and menu items sit in fixed-width UI, so keep them as short as the Russian or shorter. Error messages and hints can be full sentences; say what happened and what to do, plainly.

Fixed vocabulary, used the same way everywhere:

| Russian | Meaning | English |
|---|---|---|
| лид | a business worth contacting | lead |
| ниша | business category typed into the search | niche |
| сбор, поиск | one collection run for a niche and city | search |
| кабинет | this app | app (or "websi") |
| карточка | a business's listing on a map service | listing |
| шаблон | website template | template |
| место (под фото) | a photo position on the page | photo slot |
| плашка «предварительная версия» | banner at the top of a draft site | preview banner |
| ручной режим | the page markup was edited directly | manual mode |
| хранилище, бакет | S3-compatible storage, bucket | storage, bucket |
| публикация | uploading the site to the user's storage | publishing |
| приоритет | order in which to contact leads | priority |
| владелец | owner of the local business | owner |
| «Мастер», «Застолье» | names of two website templates: one for tradespeople and services, one for restaurants and other venues ("a feast at the table") | pick short, natural names, for example "Tradesman" and "Table" |

### `pipeline/sites/locales/ru.json`: generated websites and outreach

Keys are symbolic (`call`, `formName`…); translate the values. These strings appear on a small local business's own website, and in a message a web freelancer sends to its owner. Use the **polite register** for your language (German Sie, French vous, Turkish siz, Japanese です・ます…), warm and plain, the way a real local business writes. This is not a translation exercise: the result must read as if written by a native speaker in that market.

How some keys are used:

- `inCity` is the phrase "in {city}". The code puts it in three places: as the second line of the main headline ("Shoe repair" / "in Leipzig"), after the business name in the About heading ("Side Cut in Leipzig"), and inside `aboutFirst` and `seoTitle`, where it arrives with a leading space. The city name is inserted exactly as typed and **cannot be inflected**. If your language would need to inflect it, choose a construction that works with the bare name; a bare `{city}` is acceptable.
- `aboutFirst` is the first sentence of the About block. `{descriptor}` is either empty or already starts with " — "; `{inCity}` is either empty or already starts with a space. Use your language's quote marks around `{brand}`, or none if business names normally go without them.
- `reviews_yandex`, `reviews_gis2`, `reviews_google`: a review count with its source, with the number ("31 reviews on Google Maps"). `reviewsLabel_*`: the same without the number, shown under a large figure. `ratingLabel_*`: caption under the rating figure ("rating on Google Maps").
- `formHello`, `formMyName`: the start of the WhatsApp message the site visitor sends to the business.
- `out_*`: the outreach message, paragraph by paragraph. `out_found_*` contains `{why}`, which is one of the `out_why_*` fragments in lower case; make sure every combination reads as one natural sentence. `out_noLink` is a placeholder shown to the websi user before the site is published.
- `ribbon` is the preview banner and contains `<b>…</b>`.
- `generic*` strings are the fallback texts of a site for a niche that has no prepared copy. They must be true for any business at all.

Never add facts: no prices, guarantees, years in business, "best", "No. 1".

## Hard rules

`node lk/i18n/check.mjs <lang>` enforces these. Run it and fix everything until it prints `0 errors`.

1. **Every key is present**, no extra keys, valid UTF-8 JSON.
2. **Placeholders** such as `{n}`, `{name}`, `{city}`, `{url}` stay exactly as written and appear the same number of times. You may move them within the sentence.
3. **Tags** `<b>`, `</b>`, `<code>`, `</code>` stay. Translate only the text around and inside `<b>`; never translate what is inside `<code>` (commands, file names).
4. **Plural strings** contain `|`. The Russian has three forms (1 / 2–4 / 5+). Write the forms your language needs, in this order:
   - English, German, Spanish, Portuguese, French, Turkish: **two forms, `singular|plural`** (for example `{n} review|{n} reviews`). In Turkish the noun stays singular after a number, so both forms may be identical.
   - Chinese, Japanese: **one form**, no `|`.
   Every form carries the same placeholders as the Russian forms.
5. **No Cyrillic** anywhere in your output.
6. **Leading and trailing spaces** are part of the string: `", рейтинг {rating}"` is a fragment appended to another phrase, so keep a matching fragment.
7. **Do not translate** commands, file names, option names and URLs: `npm start`, `ant auth login`, `.env`, `node pipeline/run.mjs`, `--limit`, `index.html`, `https://…`. In the usage line of `run.mjs` translate only the words in angle brackets.

## Names

- `вебси` → **`websi`**, lowercase Latin, in every language.
- Product names stay: Google Maps, WhatsApp, Telegram, Claude, Chrome, Cloudflare R2, AWS S3, Selectel, OpenAI Images, YandexART, Yandex Object Storage, MAX, SMS.
- `Яндекс Карты` → `Yandex Maps`, `2ГИС` → `2GIS`, `ВКонтакте` → `VK`, `Одноклассники` → `OK.ru`, `Дзен` → `Dzen`. Use the local spelling only where your market sheet says the service has one.
- Example values in input placeholders are illustrations: `стоматология` (a niche) → a typical local niche such as "dentist"; `Казань` (a city) → a well-known city of your market.

## Scope

Create only the two output files. Do not edit the source files, the code, or other languages' files. If a source string is ambiguous, look up how it is used: the app's pages are `lk/index.html`, `lk/site.html`, `lk/leads.js`, `lk/editor.js`, `lk/common.js`; server messages come from `pipeline/`.

When done, report: the two files written, the final output of the check, and any strings where you had to make a judgement call (which term you chose and why), in a few lines.
