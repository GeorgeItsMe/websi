# Stock photos of niches

A site takes its photos in this order:

1. photos generated earlier for the same niche (`pipeline/data/photos/`, only on your computer);
2. `stock/<niche>/<template>/<slot>.jpg`: a photo for one template;
3. `stock/<niche>/<slot>.jpg`: a photo for any template;
4. if there is nothing, the template is built without the picture.

`<niche>` is the key of a niche from `niches/` (`plumbing`, `georgian`). `<slot>` is a place on the page:
`hero`, `heroMobile`, `about`, `about2`, `band`, and for service cards `svc-<service id>`.
Formats: JPG, PNG, WebP.

To see which photos a niche needs and the briefs to generate them from:

```bash
node pipeline/photos.mjs --stock plumbing --template master --dry
```

Without `--dry` the same command generates them through the connected image service and puts them here.

Only photos that may be redistributed belong in this folder: your own, generated, or under a free licence.
If the licence requires attribution, add a `credits.json` next to the photos and a `credits` line to the niche.
