import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const dir = 'src/content/articles/uz';
const mapFile = 'src/data/short.json';
const START = 1001;

const map = existsSync(mapFile) ? JSON.parse(readFileSync(mapFile, 'utf8')) : {};
let max = Math.max(START - 1, ...Object.values(map));

const files = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
const dateOf = (n) => {
  const m = readFileSync(`${dir}/${n}.md`, 'utf8').match(/^date:\s*["']?([^"'\r\n]+)/m);
  return m ? Date.parse(m[1]) || 0 : 0;
};

const fresh = files.filter((n) => !(n in map)).sort((a, b) => dateOf(a) - dateOf(b));
for (const n of fresh) map[n] = ++max;

if (fresh.length) writeFileSync(mapFile, JSON.stringify(map, null, 2) + '\n');
console.log('Yangi raqamlar:', fresh.length);
