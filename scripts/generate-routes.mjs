// GitHub Pages has no server-side rewrites, so a request for /about would normally
// fall through to the 404 page. Copying the built index.html into a directory per
// route means those deep links are served with a real 200 response instead.
// Usage: node scripts/generate-routes.mjs [outputDir]  (defaults to dist/)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultDist = fileURLToPath(new URL('../dist/', import.meta.url));
const dist = process.argv[2] ? resolve(process.argv[2]) : defaultDist;
const SITE_NAME = 'Asmit Sharma, SOC Analyst';
const SITE_URL = 'https://chrys3s.github.io';

const routes = {
  home: 'Home',
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  contact: 'Contact',
  'lab/triage': 'Alert triage',
  'lab/parser': 'Log parser',
  'lab/m-stego': 'M-Stego',
  'lab/bluevault': 'BlueVault',
};

function replaceRequired(html, pattern, replacement, label) {
  if (!pattern.test(html)) {
    throw new Error(`generate-routes: expected pattern not found (${label}) in index.html`);
  }
  pattern.lastIndex = 0;
  return html.replace(pattern, () => replacement);
}

const template = await readFile(join(dist, 'index.html'), 'utf8');

for (const [route, title] of Object.entries(routes)) {
  const pageTitle = `${title} | ${SITE_NAME}`;
  const pageUrl = route === 'home' ? `${SITE_URL}/` : `${SITE_URL}/${route}/`;

  let html = template;
  html = replaceRequired(html, /<title>[\s\S]*?<\/title>/, `<title>${pageTitle}</title>`, 'title');
  html = replaceRequired(
    html,
    /<link rel="canonical" href="[^"]*" ?\/?>/,
    `<link rel="canonical" href="${pageUrl}" />`,
    'canonical',
  );
  html = replaceRequired(
    html,
    /<meta property="og:url" content="[^"]*" ?\/?>/,
    `<meta property="og:url" content="${pageUrl}" />`,
    'og:url',
  );
  html = replaceRequired(
    html,
    /<meta property="og:title" content="[^"]*" ?\/?>/,
    `<meta property="og:title" content="${pageTitle}" />`,
    'og:title',
  );

  await mkdir(join(dist, route), { recursive: true });
  await writeFile(join(dist, route, 'index.html'), html);
  console.log(`generated ${join(dist, route, 'index.html')}`);
}
