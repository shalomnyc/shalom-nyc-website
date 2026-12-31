# Shalom New York website

The code for [shalomccnyc.com](https://shalomccnyc.com). It is one web page, `index.html`, with its photos in `img/`. There is nothing to install or build.

## Change something

- **Weekly times** (Mass, prayer group, sports): in `index.html`, find `const A={`.
- **Dated events**: find `const E={` for the detailed ones and the `ev(...)` lines below it for the rest of the year. Dates are written `2027-01-31` and times in 24-hour form, `19:30`.
- **Not confirmed yet**: an event with `tbc:1` shows a "To be confirmed" label. Remove it once the date is certain.
- **Photos**: replace a file in `img/` and keep the same file name.

To look at a change before publishing, open `index.html` in a browser.

## Publish

Once this repository is connected to the `shalomnewyork` project on Vercel, every change to the `main` branch goes live. For anything bigger than a typo, make the change on a branch and open a pull request, so someone else can look first.

If something breaks, use **Instant Rollback** on the project's page in Vercel.

## Visitor numbers

`stats.html` shows the site's visitors from Cloudflare Web Analytics, behind a passcode. It isn't linked from the site. `api/stats.js` asks Cloudflare for the numbers, so the Cloudflare token never reaches the browser.

It needs these in Vercel under Settings > Environment Variables:

- `CF_API_TOKEN`: a Cloudflare API token with only Account > Account Analytics > Read.
- `CF_ACCOUNT_ID`: the Cloudflare account ID.
- `STATS_PASSCODE`: the passcode people type on the page.
- `CF_SITE_TAG` (only if the page says it can't find the site): the site's tag from Cloudflare Web Analytics.
