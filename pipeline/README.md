# Collecting businesses and checking their websites

The first steps of websi: collecting, website checks and the priority score. They need no keys, only Node.js 22.2+ and Google Chrome. The **Search** button in the app (`npm start`) runs the same code; building sites is described in the [main README](../README.md).

```bash
node pipeline/run.mjs "hairdresser" "Leipzig" --sources google --lang de   # Google Maps; sites will be in German
node pipeline/run.mjs "стоматология" "Казань" --lang ru                    # Yandex Maps
node pipeline/run.mjs "стоматология" "Казань" --lang ru --2gis             # Yandex Maps and 2GIS
node pipeline/run.mjs "cafe" "Lisbon" --sources google --limit 50          # at most 50 businesses per map
node pipeline/check.mjs example.com vk.com/club1                           # only check websites
```

| Option | Meaning |
|---|---|
| `--sources` | Maps to collect from, comma-separated: `google`, `yandex`, `gis2`. Default: `google`, or `yandex` when the language is Russian. |
| `--2gis` | Shortcut that adds 2GIS to the sources. |
| `--lang` | Language of the future sites and of the Google Maps query (categories and opening hours come back in it). One of `en es pt de fr tr zh ja ru`. Default: the language of your system, or English. |
| `--limit` | How many businesses to take from each map. Default: 500. |
| `--no-check` | Skip the website checks. |

The result is a JSON and a CSV file in `pipeline/data/`, which git ignores. Log lines are printed in the language of your system; set `WEBSI_LANG` to choose another.

## How collecting works

The script opens an ordinary, visible Chrome window with its own profile (`pipeline/.chrome-profile/`) and reads the data the map page itself receives. Keep the window open and unminimised while a search runs. If a map service shows a captcha, the script says so and waits until you solve it in that window.

- **Google Maps** (`--sources google`). The search results already carry the phone, website, rating and opening hours. Sponsored listings come without the website field, so they are read one by one afterwards.
- **Yandex Maps** (default). The search results carry phones, website, social links, reviews and rating.
- **2GIS** (`--2gis`). The search results carry no contacts, so the listing of every business that Yandex did not return is opened separately. That takes about a second per business.

The same business found on several maps is merged by phone, name and coordinates.

## Website statuses

| Status | Meaning |
|---|---|
| `no_site` | The listing has no links. |
| `social_only` | Only social pages, messaging apps or aggregators. |
| `dead` | The domain does not resolve, the site does not answer, returns 4xx/5xx, or shows a hosting or parking placeholder. |
| `outdated` | No https or no mobile layout, or two weaker signs (an old copyright year, a legacy charset and so on); also a page on a free site-builder subdomain. |
| `ok` | A working site. Not a lead. |
| `unknown` | The site is behind bot protection even in the browser, or the listing's contacts could not be read. |

Every status comes with reasons and a confidence. Doubtful cases (a timeout, a 403, a broken certificate) are rechecked in the same Chrome window. `low` confidence means "look at it yourself".

## Priority

The priority is the order in which to contact leads, not a probability of a sale. It is a product of four factors, each between 0 and 1 and each explained in words in the app:

- **need**: how badly the business needs a site (none, dead, social only, outdated);
- **activity**: whether the business looks alive (reviews, rating, photos);
- **fit**: whether it is a small private business rather than a chain, a public utility or a shop that needs a catalogue;
- **reach**: how easy it is to contact (a messaging app, a mobile number, a landline, nothing).

Because the factors are multiplied, one failure (a public utility, a chain, no contacts) sinks the lead and cannot be outweighed by a hundred reviews.

## VPN

Collect Yandex Maps and 2GIS without a VPN. From a foreign address Yandex returns names and addresses in Latin script, which also makes merging with 2GIS worse, and some Russian websites do not answer at all and end up as `dead` with `low` confidence. Google Maps is not affected.
