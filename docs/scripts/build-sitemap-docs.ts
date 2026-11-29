import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { docsSitemap } from '../.vitepress/tools/musician-pages';

// Runs after `vitepress build`, not in its buildEnd hook: VitePress 1.6.4 starts writing
// sitemap.xml through a stream and doesn't wait for it to finish, so the file may still be
// missing there. Writes the docs' own sitemap, without the musician pages, for the sitemap
// index that lists it next to the other build's once those pages move. sitemap.xml itself
// stays as it is.

const distDir = join(dirname(fileURLToPath(import.meta.url)), '../.vitepress/dist');

const sitemap = readFileSync(join(distDir, 'sitemap.xml'), 'utf8');
const docs = docsSitemap(sitemap);
writeFileSync(join(distDir, 'sitemap-docs.xml'), docs);

const count = (xml: string) => xml.match(/<url>/g)?.length ?? 0;
console.log(`Wrote sitemap-docs.xml: ${count(docs)} of sitemap.xml's ${count(sitemap)} URLs, without the musician pages`);
