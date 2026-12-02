# eniki-studio-1.2

Source for [alenadelena.com](https://www.alenadelena.com): a static site built with Tailwind CSS and a small zero-dependency build script.

## Working on the site

```bash
npm install
npm run dev     # rebuilds on save and serves the site at http://localhost:8080
npm run build   # one-off production build (minified CSS)
```

Upload the contents of `dist/` to deploy.

## Where things live

| Path | What it is |
| --- | --- |
| `src/pages/` | One file per page: front matter plus the page's own content. **Edit pages here.** |
| `build.mjs` | Wraps each page in the shared layout (head, analytics, nav, mobile menu, footer) and writes it to `dist/`. Nav items and the crafts sub-nav are listed at the top. |
| `src/js/site.js` | Shared script for every page: mobile menu and fade-in on scroll. |
| `src/input.css` | Tailwind entry point and theme colors. Compiled to `dist/output.css`. |
| `dist/` | The built site. Images, videos, icons and `.htaccess` live here directly. The `.html` files and `output.css` are generated, so don't edit them by hand. |

## Adding a page

Create `src/pages/<name>.html`:

```html
---
title: Pottery - Alena Delena
description: Wheel-thrown stoneware.
image: images/pottery.jpg
nav: crafts
craft: pottery
---
<main class="mx-auto w-full max-w-480">
  <section class="py-16 fade-in-up-initial">…</section>
</main>
```

`build.mjs` documents every front-matter option (`theme`, `wide`, `footer`, `preload`, `gumroad`, `fade`, …). To add a craft to the sub-nav, add it to `CRAFTS` in `build.mjs`.
