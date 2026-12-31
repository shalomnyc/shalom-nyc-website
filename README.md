# Shalom New York website

The code for [shalomccnyc.com](https://shalomccnyc.com). It is one web page, `index.html`, with its photos in `img/`. There is nothing to install or build.

## Change something

- **Weekly times** (Mass, prayer group, sports): in `index.html`, find `const A={`.
- **Dated events**: find `const E={` for the detailed ones and the `ev(...)` lines below it for the rest of the year. Dates are written `2027-01-31` and times in 24-hour form, `19:30`.
- **Not confirmed yet**: an event with `tbc:1` shows a "To be confirmed" label. Remove it once the date is certain.
- **Photos**: replace a file in `img/` and keep the same file name.

To look at a change before publishing, open `index.html` in a browser.

## Publish

This repository is connected to the `shalomnewyork` project on Vercel.

- A change on the `main` branch goes live on shalomccnyc.com by itself.
- A change on any other branch gets its own preview link and leaves the live site alone.

For anything bigger than a typo, use a branch and open a pull request, so someone can check the preview before it goes to `main`.

If something breaks, use **Instant Rollback** on the project's page in Vercel.
