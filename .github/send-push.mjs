import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = 'src/content/articles/uz';
const APP = process.env.ONESIGNAL_APP_ID;
const KEY = process.env.ONESIGNAL_API_KEY;
const site = 'https://updaily.uz';

const val = (fm, k) => {
  const m = fm.match(new RegExp('^' + k + ':\\s*(.*)$', 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
};

let sent = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
  const p = `${dir}/${f}`;
  const raw = readFileSync(p, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) continue;
  const fm = m[1];
  if (val(fm, 'push') !== 'true' || val(fm, 'pushed') === 'true' || val(fm, 'published') === 'false') continue;

  const title = val(fm, 'title');
  const s = val(fm, 'summary');
  const body = s && !/^[|>]/.test(s) ? s : 'Updaily';
  const cover = val(fm, 'cover');

  const res = await fetch('https://api.onesignal.com/notifications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Key ${KEY}` },
    body: JSON.stringify({
      app_id: APP,
      target_channel: 'push',
      included_segments: ['Subscribed Users'],
      headings: { en: title },
      contents: { en: body },
      url: `${site}/a/${f.replace(/\.md$/, '')}`,
      ...(cover ? { big_picture: site + cover } : {}),
    }),
  });
  console.log(f, res.status, await res.text());

  if (res.ok) {
    const next = /^pushed:/m.test(raw)
      ? raw.replace(/^pushed:.*$/m, 'pushed: true')
      : raw.replace(/^push:.*$/m, 'push: true\npushed: true');
    writeFileSync(p, next);
    sent++;
  }
}
console.log('Yuborildi:', sent);
