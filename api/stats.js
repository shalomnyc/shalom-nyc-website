// Reads the site's visitor numbers from Cloudflare Web Analytics for stats.html.
// The Cloudflare token stays here on the server and never reaches the browser.
//
// Environment variables (set in Vercel > Settings > Environment Variables):
//   CF_API_TOKEN    Cloudflare API token with Account > Account Analytics > Read
//   CF_ACCOUNT_ID   Cloudflare account ID
//   STATS_PASSCODE  the passcode people type on stats.html
//   CF_SITE_TAG     optional; found by itself when the token can list Web Analytics sites

const crypto = require('crypto');

const API = 'https://api.cloudflare.com/client/v4';
const SITE_TOKEN = '090f5452dd86470489345459dd2809c1'; // the public token in index.html's beacon

function sameText(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

async function cf(path, token, body) {
  const r = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return r.json();
}

async function findSiteTag(account, token) {
  const j = await cf(`/accounts/${account}/rum/site_info/list?per_page=50`, token);
  const site = (j.result || []).find(s => s.site_token === SITE_TOKEN || /shalomccnyc\.com/.test(s.host || ''));
  return site && site.site_tag;
}

function query(withVisits, bySite) {
  const v = withVisits ? ' sum { visits }' : '';
  const f = bySite
    ? 'filter: { siteTag: $site, datetime_geq: $since, datetime_lt: $until }'
    : 'filter: { requestHost: $site, datetime_geq: $since, datetime_lt: $until }';
  const top = (name, dim, n) =>
    `${name}: rumPageloadEventsAdaptiveGroups(limit: ${n}, ${f}, orderBy: [count_DESC]) { count dimensions { ${dim} } }`;
  return `query ($account: String!, $site: String!, $since: Time!, $until: Time!) {
  viewer { accounts(filter: { accountTag: $account }) {
    total: rumPageloadEventsAdaptiveGroups(limit: 1, ${f}) { count${v} }
    days: rumPageloadEventsAdaptiveGroups(limit: 40, ${f}, orderBy: [date_ASC]) { count${v} dimensions { date } }
    ${top('countries', 'countryName', 8)}
    ${top('referrers', 'refererHost', 8)}
    ${top('devices', 'deviceType', 5)}
    ${top('browsers', 'userAgentBrowser', 6)}
  } }
}`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { CF_API_TOKEN: token, CF_ACCOUNT_ID: account, STATS_PASSCODE: passcode } = process.env;
  if (!token || !account || !passcode) {
    const missing = ['CF_API_TOKEN', 'CF_ACCOUNT_ID', 'STATS_PASSCODE'].filter(k => !process.env[k]);
    const where = process.env.VERCEL_ENV ? ` in the ${process.env.VERCEL_ENV} environment` : '';
    return res.status(503).json({
      error: 'setup',
      message: `The analytics page is not set up yet. Vercel has no ${missing.join(', ')}${where}.`,
    });
  }
  if (!sameText(req.headers['x-passcode'] || '', passcode)) {
    return res.status(401).json({ error: 'passcode', message: 'That passcode is not right.' });
  }

  const days = Number(req.query.days) === 30 ? 30 : 7;
  const until = new Date();
  const since = new Date(until.getTime() - days * 86400000);

  try {
    const tag = process.env.CF_SITE_TAG || (await findSiteTag(account, token));
    // Without a site tag, ask for the site's own hostname instead.
    const bySite = Boolean(tag);
    const site = tag || 'shalomccnyc.com';
    const variables = { account, site, since: since.toISOString(), until: until.toISOString() };
    let j = await cf('/graphql', token, { query: query(true, bySite), variables });
    if (j.errors && JSON.stringify(j.errors).includes('visits')) {
      j = await cf('/graphql', token, { query: query(false, bySite), variables });
    }
    if (j.errors || !j.data) {
      console.error(JSON.stringify(j.errors));
      const first = (j.errors && j.errors[0] && j.errors[0].message) || 'no data';
      const message = bySite
        ? 'Cloudflare did not send the numbers. Check the token in Vercel.'
        : 'Cloudflare did not return the site. Add CF_SITE_TAG in Vercel.';
      return res.status(502).json({ error: 'cloudflare', message: `${message} (Cloudflare said: ${first.slice(0, 160)})` });
    }
    const a = j.data.viewer.accounts[0] || {};
    const list = (rows, key) => (rows || []).map(r => ({ name: r.dimensions[key] || 'Unknown', views: r.count }));
    const t = (a.total || [])[0] || {};
    return res.status(200).json({
      days,
      since: variables.since,
      until: variables.until,
      views: t.count || 0,
      visits: t.sum ? t.sum.visits : null,
      perDay: (a.days || []).map(r => ({ date: r.dimensions.date, views: r.count, visits: r.sum ? r.sum.visits : null })),
      countries: list(a.countries, 'countryName'),
      referrers: list(a.referrers, 'refererHost'),
      devices: list(a.devices, 'deviceType'),
      browsers: list(a.browsers, 'userAgentBrowser'),
    });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'cloudflare', message: 'Could not reach Cloudflare just now.' });
  }
};
