let last = null;

async function getJson(url, ms = 4000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' }, signal: ctl.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fromCbu() {
  for (const u of [
    'https://cbu.uz/oz/arkhiv-kursov-valyut/json/',
    'https://cbu.uz/uz/arkhiv-kursov-valyut/json/',
    'https://cbu.uz/ru/arkhiv-kursov-valyut/json/',
  ]) {
    const j = await getJson(u);
    if (!Array.isArray(j) || !j.length) continue;
    const out = j
      .map((x) => ({
        ccy: x.Ccy,
        rate: parseFloat(String(x.Rate).replace(',', '.')),
        diff: parseFloat(String(x.Diff).replace(',', '.')) || 0,
        date: x.Date,
      }))
      .filter((x) => x.ccy && isFinite(x.rate));
    if (out.length) return out;
  }
  return null;
}

async function fromBackup() {
  const j = await getJson('https://open.er-api.com/v6/latest/USD');
  const r = j && j.rates;
  if (!r || !r.UZS) return null;
  const date = new Date().toISOString().slice(0, 10);
  const out = [];
  for (const c of ['USD', 'EUR', 'RUB', 'CNY', 'KZT', 'GBP', 'TRY']) {
    if (!r[c]) continue;
    out.push({ ccy: c, rate: Math.round((r.UZS / r[c]) * 100) / 100, diff: 0, date });
  }
  return out.length ? out : null;
}

export async function onRequestGet() {
  let rates = null;
  let src = 'cache';
  try {
    rates = await fromCbu();
    if (rates) src = 'cbu';
    if (!rates) {
      rates = await fromBackup();
      if (rates) src = 'backup';
    }
  } catch (e) {}
  if (rates) last = rates;
  else rates = last;

  return new Response(JSON.stringify({ rates: rates ?? [], src: rates ? src : 'none' }), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': rates ? 'public, max-age=600' : 'no-store',
      'access-control-allow-origin': '*',
    },
  });
}
