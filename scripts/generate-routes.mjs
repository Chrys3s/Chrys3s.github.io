// GitHub Pages has no server-side rewrites, so a request for /about would normally
// fall through to the 404 page. Copying the built index.html into a directory per
// route means those deep links are served with a real 200 response instead.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE_NAME = 'Asmit Sharma — SOC Analyst';

const routes = {
  home: 'Home',
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  contact: 'Contact',
};

const template = await readFile(join(dist, 'index.html'), 'utf8');

for (const [route, title] of Object.entries(routes)) {
  const html = template.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${title} | ${SITE_NAME}</title>`
  );

  await mkdir(join(dist, route), { recursive: true });
  await writeFile(join(dist, route, 'index.html'), html);
  console.log(`generated dist/${route}/index.html`);
}
