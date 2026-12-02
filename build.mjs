// Builds the site: wraps every page in src/pages with the shared layout
// (head, nav, mobile menu, footer, scripts) and writes it to dist/.
//
//   node build.mjs           build once
//   node build.mjs --watch   rebuild when src/ changes
//   node build.mjs --serve   build, watch, and serve dist/ on http://localhost:8080
//
// Each page starts with a front-matter block:
//
//   ---
//   title: Knitting - Alena Delena
//   description: Published knitting patterns and design work.
//   image: images/knitting.jpg      (social preview image, relative to the site root)
//   nav: crafts                     (highlighted top-level nav item)
//   craft: knitting                 (highlighted item in the crafts sub-nav, shown on crafts pages)
//   theme: dark                     (optional; default light)
//   wide: true                      (optional; 1920px nav for full-width case studies)
//   footer: dark                    (optional; default follows theme)
//   footerText: ...                 (optional; default "Alena Delena")
//   bodyClass: ...                  (optional; overrides the theme's body classes)
//   preload: images/a.webp, ...     (optional; images to preload)
//   gumroad: true                   (optional; loads Gumroad's overlay script)
//   fade: false                     (optional; turns off the fade-in on scroll)
//   ---
//   <main>…page content…</main>

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const SITE_URL = 'https://www.alenadelena.com';
const SITE_NAME = 'Alena Delena';
const GA_ID = 'G-734WVH5V06';
const SRC = 'src';
const PAGES = path.join(SRC, 'pages');
const OUT = 'dist';

const NAV = [
  ['home', 'Home', 'index.html'],
  ['design', 'Design', 'design/index.html'],
  ['artwork', 'Artwork', 'artwork.html'],
  ['crafts', 'Crafts', 'crafts/index.html'],
  ['archery', 'Archery', 'archery.html'],
  ['about', 'About', 'about.html'],
];

const CRAFTS = [
  ['silversmithing', 'Silversmithing'],
  ['sewing', 'Sewing'],
  ['kumihimo', 'Kumihimo'],
  ['blacksmithing', 'Blacksmithing'],
  ['gardening', 'Gardening'],
  ['knitting', 'Knitting'],
  ['weaving', 'Weaving'],
];

const THEMES = {
  light: {
    body: 'bg-star text-space flex flex-col min-h-screen w-full px-4',
    nav: '',
    bar: 'border-gray-400',
    brand: 'text-lg sm:mb-4',
    burger: 'bg-space',
    links: 'text-md flex flex-wrap md:block',
    menu: 'bg-star',
  },
  dark: {
    body: 'bg-space text-star flex flex-col min-h-screen w-full',
    nav: 'px-4',
    bar: 'border-star',
    brand: 'text-xl pr-4 sm:mb-4',
    burger: 'bg-star',
    links: 'text-md sm:flex',
    menu: 'bg-space text-star',
  },
};

const FOOTERS = {
  light: 'bg-star text-space',
  dark: 'bg-space text-star',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const cls = (...parts) => parts.filter(Boolean).join(' ');

function parsePage(file) {
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const i = line.indexOf(':');
    if (i < 0) throw new Error(`${file}: bad front-matter line "${line}"`);
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value === 'true') value = true;
    else if (value === 'false') value = false;
    meta[key] = value;
  }
  return { meta, body: text.slice(match[0].length).trim() };
}

function head(meta, root, url) {
  const image = meta.image ? `${SITE_URL}/${meta.image}` : '';
  const preloads = (meta.preload || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((src) => `\n\t<link rel="preload" as="image" href="${root}${src}">`)
    .join('');
  return `<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${esc(meta.title)}</title>
	<meta name="description" content="${esc(meta.description)}">
	<meta name="author" content="${SITE_NAME}">

	<!-- Open Graph / social previews -->
	<meta property="og:type" content="website">
	<meta property="og:url" content="${url}">
	<meta property="og:title" content="${esc(meta.title)}">
	<meta property="og:description" content="${esc(meta.description)}">${image ? `\n\t<meta property="og:image" content="${image}">` : ''}
	<meta name="twitter:card" content="summary_large_image">

	<link rel="icon" type="image/png" href="${root}favicon.png">
	<link rel="apple-touch-icon" href="${root}logo-192.png">
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
	<link rel="stylesheet" href="${root}output.css">${preloads}

	<!-- Google Analytics -->
	<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
	<script>
		window.dataLayer = window.dataLayer || [];
		function gtag(){dataLayer.push(arguments);}
		gtag('js', new Date());
		gtag('config', '${GA_ID}');
	</script>${meta.gumroad ? '\n\t<script src="https://gumroad.com/js/gumroad.js"></script>' : ''}
	<script src="${root}js/site.js" defer></script>
</head>`;
}

function nav(meta, root, t) {
  const link = (href, label, active) =>
    `<a href="${href}" class="${cls('nav-link', active && 'opacity-50')}">${label}</a>`;
  const main = NAV.map(([key, label, href]) => link(root + href, label, meta.nav === key)).join('\n\t\t\t\t');
  const sub = meta.nav === 'crafts'
    ? `\n\t\t\t<div class="text-md flex flex-wrap md:block">\n\t\t\t\t${CRAFTS.map(([key, label]) =>
        link(`${root}crafts/${key}.html`, label, meta.craft === key),
      ).join('\n\t\t\t\t')}\n\t\t\t</div>`
    : '';
  const menuLinks = NAV.map(([, label, href]) => `<a href="${root + href}">${label}</a>`).join('\n\t\t');
  return `<nav${t.nav ? ` class="${t.nav}"` : ''}>
		<input type="checkbox" id="hamburger" class="hidden">
		<div class="${cls('w-full mx-auto py-6 border-b border-solid', meta.wide ? 'max-w-1920' : 'max-w-480', t.bar)}">
			<div class="relative flex sm:mb-3">
				<a href="${root}index.html">
					<h1 class="${t.brand}">${SITE_NAME}</h1>
				</a>
				<label for="hamburger" class="sm:hidden ml-auto cursor-pointer" aria-label="Menu">
					<div class="w-6 h-6 flex flex-col justify-center">
						<span class="block w-full h-0.5 ${t.burger} mb-1"></span>
						<span class="block w-full h-0.5 ${t.burger} mb-1"></span>
						<span class="block w-full h-0.5 ${t.burger}"></span>
					</div>
				</label>
			</div>
			<div class="${cls(t.links, sub && 'mb-4')}">
				${main}
			</div>${sub}
		</div>
	</nav>
	<div class="menu ${t.menu} fixed inset-0 flex-col items-left justify-center text-2xl font-light space-y-8 z-50 px-4" style="display: none;">
		${menuLinks}
		<span class="close text-4xl cursor-pointer">&times;</span>
	</div>`;
}

function footer(meta, theme) {
  const year = new Date().getFullYear();
  return `<footer class="${FOOTERS[meta.footer || theme]}">
		<div class="w-full px-4 py-6 mx-auto">
			<div class="relative flex items-center justify-center">
				<p>${meta.footerText || SITE_NAME} © ${year}</p>
			</div>
		</div>
	</footer>`;
}

function render(rel, { meta, body }) {
  const depth = rel.split('/').length - 1;
  const root = '../'.repeat(depth);
  const slug = rel.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  const url = slug ? `${SITE_URL}/${slug}` : SITE_URL;
  const theme = meta.theme || 'light';
  const t = THEMES[theme];
  if (!t) throw new Error(`${rel}: unknown theme "${theme}"`);
  const bodyAttrs = `class="${meta.bodyClass || t.body}"${meta.fade === false ? ' data-no-fade' : ''}`;
  return `<!doctype html>
<html lang="en">
${head(meta, root, url)}
<body ${bodyAttrs}>
	${nav(meta, root, t)}
${body}
	${footer(meta, theme)}
</body>
</html>
`;
}

function listPages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return listPages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

function build() {
  const pages = listPages(PAGES);
  for (const file of pages) {
    const rel = path.relative(PAGES, file).split(path.sep).join('/');
    const out = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, render(rel, parsePage(file)));
  }
  fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });
  fs.copyFileSync(path.join(SRC, 'js', 'site.js'), path.join(OUT, 'js', 'site.js'));
  console.log(`Built ${pages.length} pages into ${OUT}/`);
}

function safeBuild() {
  try {
    build();
  } catch (err) {
    console.error(err.message);
  }
}

function watch() {
  let timer;
  fs.watch(SRC, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(safeBuild, 50);
  });
  console.log(`Watching ${SRC}/ for changes`);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function serve(port = 8080) {
  const root = path.resolve(OUT);
  http
    .createServer((req, res) => {
      let p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(root)) return res.writeHead(403).end();
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      else if (!fs.existsSync(p) && fs.existsSync(`${p}.html`)) p = `${p}.html`; // mirrors .htaccess
      if (!fs.existsSync(p)) return res.writeHead(404).end('Not found');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    })
    .listen(port, () => console.log(`Serving ${OUT}/ at http://localhost:${port}`));
}

const args = process.argv.slice(2);
build();
if (args.includes('--watch') || args.includes('--serve')) watch();
if (args.includes('--serve')) serve(Number(process.env.PORT) || 8080);
