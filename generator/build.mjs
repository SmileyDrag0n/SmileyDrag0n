// Draws every image in readme.md. No dependencies, Node 20+.
//
//   GITHUB_TOKEN=... node generator/build.mjs              live stats, writes img/
//   node generator/build.mjs --data stats.json --out dir   offline, for previews
//
// To change the text, edit PROJECTS, TOOLBOX and NOW below.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const LOGIN = 'SmileyDrag0n';
const NAME = 'SmileyDragon';
const TAGLINE = 'Code, coffee and all things in between';

const PROJECTS = [
  { id: 'rssddit', title: 'RSSddit', icon: 'reddit', tint: 'amber',
    lines: ['Rainmeter skin with a Reddit feed, karma', 'meter and Twitch live panel.'],
    meta: (s) => [plural(s.rssdditStars, 'star'), `${num(s.rssdditDownloads)} downloads`] },
  { id: 'kept', title: 'Kept', icon: 'box', tint: 'green',
    lines: ['Translating an open-source, self-hosted', 'home inventory.'],
    meta: () => ['Translation', 'In progress'] },
  { id: 'homelab', title: 'Homelab', icon: 'server', tint: 'blue',
    lines: ['Three-node Proxmox cluster with Docker,', 'Caddy and nightly backups.'],
    meta: () => ['Proxmox', 'Docker'] },
  { id: 'pbx', title: 'LAN PBX', icon: 'phone', tint: 'purple',
    lines: ['A private phone system that lives on', 'the local network.'],
    meta: () => ['FreePBX', 'Planned'] },
];

const TOOLBOX = [
  ['Languages', [['python', 'Python'], ['cplusplus', 'C++'], ['gnubash', 'Bash'], ['powershell', 'PowerShell'], ['lua', 'Lua'], ['sql', 'SQL'], ['yaml', 'YAML'], ['html5', 'HTML'], ['css', 'CSS']]],
  ['Infrastructure', [['proxmox', 'Proxmox'], ['docker', 'Docker'], ['portainer', 'Portainer'], ['linux', 'Linux'], ['debian', 'Debian'], ['git', 'Git'], ['gitea', 'Gitea'], ['grafana', 'Grafana'], ['uptimekuma', 'Uptime Kuma'], ['homeassistant', 'Home Assistant']]],
  ['Network', [['caddy', 'Caddy'], ['nginx', 'Nginx'], ['tailscale', 'Tailscale'], ['ubiquiti', 'UniFi'], ['mikrotik', 'MikroTik']]],
  ['Data', [['openzfs', 'ZFS'], ['truenas', 'TrueNAS'], ['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['mariadb', 'MariaDB'], ['mongodb', 'MongoDB']]],
  ['Making', [['espressif', 'ESP32'], ['arduino', 'Arduino'], ['blender', 'Blender'], ['flask', 'Flask']]],
];

const NOW = [
  { label: 'Working on', title: 'Kept', note: 'Translating the app', tint: 'green' },
  { label: 'Learning', title: 'Blender and Flask', note: '3D and web backends', tint: 'blue' },
  { label: 'Fun fact', title: 'This fact is fun', note: 'It really is', tint: 'purple' },
];

const THEMES = {
  dark: {
    card: '#151b23', border: '#2a313c', text: '#f0f6fc', muted: '#9198a1', chip: '#212830',
    cells: ['#212830', '#006d32', '#26a641', '#39d353'],
    green: ['#12281c', '#4ed968'], blue: ['#13233a', '#79b8ff'], amber: ['#2e2413', '#e3b341'], purple: ['#251d3a', '#bc9dff'],
    dragon: { H: '#e3b341', G: '#26a641', F: '#006d32', L: '#7ee787', W: '#ffffff', E: '#0d1117', K: '#0b3d1e', N: '#26a641' },
  },
  light: {
    card: '#f6f8fa', border: '#d8dee4', text: '#1f2328', muted: '#59636e', chip: '#e9edf1',
    cells: ['#e1e6eb', '#40c463', '#30a14e', '#216e39'],
    green: ['#e0f5e5', '#1a7f37'], blue: ['#e0effe', '#0969da'], amber: ['#fdf1d0', '#8a5a00'], purple: ['#efe6fd', '#7a45d1'],
    dragon: { H: '#d4a72c', G: '#30a14e', F: '#216e39', L: '#9be9a8', W: '#0d1117', E: '#0d1117', K: '#0b3d1e', N: '#30a14e' },
  },
};

// A theme whose colors are CSS variables, and the values to fill them with.
const asVariables = (theme, path = '-') => Object.fromEntries(Object.entries(theme).map(([key, value]) =>
  [key, typeof value === 'string' ? `var(-${path}${key})` : asVariables(value, `${path}${key}-`)]));
const variables = (theme, path = '-') => Object.entries(theme).map(([key, value]) =>
  (typeof value === 'string' ? `-${path}${key}:${value}` : variables(value, `${path}${key}-`))).join(';');

// Left half of the dragon; the right half is mirrored.
// H horns, G skin, F fins, L snout, N nostrils, K mouth, W and E eyes.
const DRAGON = [
  'H........',
  'HH......H',
  '.HH....HH',
  '..HHGGGGG',
  'F..GGGGGG',
  'FF.GGGGGG',
  'FFGGWWGGG',
  '.FGGWEGGG',
  '..GGGGGGG',
  '...GLLLLL',
  '...LLNLLL',
  '...LKLLLL',
  '...LLKKKK',
  '....LLLLL',
];

const data = (name) => JSON.parse(readFileSync(new URL(`./data/${name}.json`, import.meta.url), 'utf8'));
const FONT = data('glyphs');
const ICONS = data('icons');

const num = (n) => n.toLocaleString('en-US');
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`;
const r = (n) => +n.toFixed(2);

// ---------- drawing ----------

// Text is drawn as outlines, so it looks the same on every device.
function layout(str, size, weight, spacing = 0) {
  const { glyphs, kern } = FONT[weight];
  const k = size / 1000;
  let x = 0;
  const placed = [...str].map((ch, i, all) => {
    if (!glyphs[ch]) throw new Error(`No outline for "${ch}" in "${str}"`);
    if (i) x += (kern[all[i - 1] + ch] ?? 0) * k + spacing;
    const at = x;
    x += glyphs[ch][0] * k;
    return [ch, at];
  });
  return { placed, width: x };
}

const textWidth = (str, size, weight, spacing) => layout(str, size, weight, spacing).width;

class Svg {
  constructor(width, height, title) {
    Object.assign(this, { width, height, title, body: [], defs: new Map(), css: '' });
  }

  add(markup) { this.body.push(markup); return this; }

  text(str, x, y, { size, weight = 450, fill, anchor = 'start', spacing = 0 }) {
    const { placed, width } = layout(str, size, weight, spacing);
    const x0 = x - (anchor === 'middle' ? width / 2 : 0);
    const k = size / 1000;
    const uses = placed.filter(([ch]) => FONT[weight].glyphs[ch][1]).map(([ch, at]) => {
      const id = `g${weight}-${ch.codePointAt(0)}`;
      this.defs.set(id, `<path id="${id}" d="${FONT[weight].glyphs[ch][1]}"/>`);
      return `<use href="#${id}" x="${r(at / k)}"/>`;
    });
    return this.add(`<g transform="translate(${r(x0)} ${r(y)}) scale(${r(k * 1000) / 1000})" fill="${fill}">${uses.join('')}</g>`);
  }

  box(x, y, w, h, radius, fill, stroke) {
    const i = stroke ? 0.5 : 0;
    return this.add(`<rect x="${r(x + i)}" y="${r(y + i)}" width="${r(w - 2 * i)}" height="${r(h - 2 * i)}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}/>`);
  }

  icon(name, x, y, size, fill) {
    return this.add(`<path transform="translate(${r(x)} ${r(y)}) scale(${r(size / 24 * 1000) / 1000})" fill="${fill}" fill-rule="evenodd" d="${ICONS[name]}"/>`);
  }

  toString() {
    const esc = this.title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" role="img"><title>${esc}</title>`
      + (this.css ? `<style>${this.css}</style>` : '')
      + `<defs>${[...this.defs.values()].join('')}</defs>${this.body.join('')}</svg>\n`;
  }
}

function drawDragon(svg, t, x, y, step) {
  const size = r(step * 0.8);
  const cell = (i, j, fill) => `<rect x="${r(x + i * step)}" y="${r(y + j * step)}" width="${size}" height="${size}" rx="${r(step * 0.22)}" fill="${fill}"/>`;
  const lids = [];
  DRAGON.forEach((half, j) => [...half, ...[...half].reverse()].forEach((ch, i) => {
    if (ch === '.') return;
    svg.add(cell(i, j, t.dragon[ch]));
    if ('WE'.includes(ch)) lids.push(cell(i, j, t.dragon.G));
  }));
  // It blinks now and then, unless the visitor prefers reduced motion.
  svg.css += '.lid{opacity:0}@media (prefers-reduced-motion:no-preference){.lid{animation:b 7s infinite}}@keyframes b{0%,95.9%,98.1%,to{opacity:0}96%,98%{opacity:1}}';
  svg.add(`<g class="lid">${lids.join('')}</g>`);
}

// Squares stand for a fixed number of contributions, so quiet periods stay low.
function drawSkyline(svg, t, counts, x, bottom, width, maxHeight) {
  const step = Math.min(15, width / (counts.length - 0.2));
  const size = step * 0.8;
  const rows = Math.floor(maxHeight / step);
  const perSquare = Math.max(1, Math.ceil(Math.max(...counts) / rows));
  counts.forEach((count, i) => {
    const height = Math.ceil(count / perSquare);
    for (let k = 0; k < Math.max(1, height); k++) {
      const level = height ? Math.min(3, 1 + Math.floor((height - k) / 2.5)) : 0;
      svg.add(`<rect x="${r(x + i * step)}" y="${r(bottom - size - k * step)}" width="${r(size)}" height="${r(size)}" rx="${r(step * 0.18)}" fill="${t.cells[level]}"/>`);
    }
  });
}

// ---------- images ----------

const caption = (s) => `Contributions per quarter since ${s.since.slice(0, 4)}. Busiest quarter: ${num(Math.max(...quarters(s)))}`;

function quarters(s) {
  const offset = (Number(s.since.slice(5, 7)) - 1) % 3;
  const sums = [];
  s.months.forEach((count, i) => { const q = Math.floor((i + offset) / 3); sums[q] = (sums[q] ?? 0) + count; });
  return sums;
}

function hero(t, s) {
  const svg = new Svg(820, 300, `${NAME}. ${TAGLINE}`);
  svg.box(0, 0, 820, 300, 18, t.card, t.border);
  svg.text(NAME, 36, 78, { size: 44, weight: 700, fill: t.text, spacing: -1 });
  svg.text(TAGLINE, 36, 110, { size: 19, fill: t.muted });
  drawDragon(svg, t, 549, 58, 13.2);
  drawSkyline(svg, t, quarters(s), 36, 250, 470, 92);
  svg.text(caption(s), 36, 280, { size: 13.5, fill: t.muted });
  return svg;
}

function heroMobile(t, s) {
  const svg = new Svg(400, 372, `${NAME}. ${TAGLINE}`);
  svg.box(0, 0, 400, 372, 18, t.card, t.border);
  drawDragon(svg, t, 24, 26, 7.4);
  svg.text(NAME, 24, 176, { size: 36, weight: 700, fill: t.text, spacing: -0.8 });
  svg.text(TAGLINE, 24, 204, { size: 16.5, fill: t.muted });
  drawSkyline(svg, t, quarters(s), 24, 322, 352, 82);
  svg.text(caption(s), 24, 350, { size: 12.5, fill: t.muted });
  return svg;
}

const statItems = (s) => [
  [num(s.contributions), 'All-time contributions'],
  [plural(s.years, 'year'), 'On GitHub'],
  [num(s.stars), 'Stars earned'],
  [num(s.rssdditDownloads), 'RSSddit downloads'],
];

function stats(t, s, mobile) {
  const [w, h, cols] = mobile ? [400, 196, 2] : [820, 108, 4];
  const svg = new Svg(w, h, statItems(s).map(([v, l]) => `${l}: ${v}`).join(', '));
  svg.box(0, 0, w, h, 18, t.card, t.border);
  statItems(s).forEach(([value, label], i) => {
    const col = i % cols;
    const y = Math.floor(i / cols) * 88;
    const x = (w / cols) * (col + 0.5);
    svg.text(value, x, y + 54, { size: 30, weight: 700, fill: t.text, anchor: 'middle', spacing: -0.5 });
    svg.text(label, x, y + 80, { size: 14, weight: 550, fill: t.muted, anchor: 'middle' });
    if (col) svg.box((w / cols) * col, y + 26, 1, 58, 0, t.border);
  });
  return svg;
}

// On desktop two cards share a row, so each image carries half of the gap.
function project(t, s, p, index, mobile) {
  const w = mobile ? 400 : 403;
  const x = !mobile && index % 2 ? 7 : 0;
  const svg = new Svg(mobile ? 400 : 410, 156, `${p.title}. ${p.lines.join(' ')} ${p.meta(s).join(', ')}`);
  svg.box(x, 0, w, 146, 18, t.card, t.border);
  svg.box(x + 20, 20, 48, 48, 14, t[p.tint][0]);
  svg.icon(p.icon, x + 32, 32, 24, t[p.tint][1]);
  svg.text(p.title, x + 84, 38, { size: 19, weight: 650, fill: t.text });
  p.lines.forEach((line, i) => svg.text(line, x + 84, 64 + i * 21, { size: 15, fill: t.muted }));
  let at = x + 84;
  p.meta(s).forEach((item, i) => {
    if (i) { svg.add(`<circle cx="${r(at + 11)}" cy="115" r="2" fill="${t.muted}"/>`); at += 22; }
    svg.text(item, at, 120, { size: 14, weight: 650, fill: t.text });
    at += textWidth(item, 14, 650);
  });
  return svg;
}

function toolbox(t, s, mobile) {
  const w = mobile ? 400 : 820;
  const left = mobile ? 20 : 156;
  const chips = [];
  let y = 0;
  const rows = TOOLBOX.map(([label, tools], i) => {
    const top = y;
    let x = left;
    let cy = top + (mobile ? 44 : 14);
    for (const [icon, name] of tools) {
      const cw = 37 + textWidth(name, 14.5, 550) + 12;
      if (x + cw > w - 20) { x = left; cy += 44; }
      chips.push([x, cy, cw, icon, name]);
      x += cw + 8;
    }
    y = cy + 36 + 14;
    return [label, top, i];
  });
  const svg = new Svg(w, y + 12, TOOLBOX.map(([l, tools]) => `${l}: ${tools.map((x) => x[1]).join(', ')}`).join('. '));
  svg.box(0, 0, w, y + 12, 18, t.card, t.border);
  for (const [label, top, i] of rows) {
    if (i) svg.box(20, top + 6, w - 40, 1, 0, t.border);
    svg.text(label, 20, top + (mobile ? 35 : 43), { size: 15, weight: 550, fill: t.muted });
  }
  for (const [x, cy, cw, icon, name] of chips) {
    svg.box(x, cy + 6, cw, 36, 10, t.chip);
    svg.icon(icon, x + 12, cy + 15.5, 17, t.text);
    svg.text(name, x + 37, cy + 29.2, { size: 14.5, weight: 550, fill: t.text });
  }
  return svg;
}

function now(t, s, mobile) {
  const [w, h] = mobile ? [400, 112] : [264, 124];
  const svg = new Svg(mobile ? 400 : 820, mobile ? 3 * h + 24 : h, NOW.map((n) => `${n.label}: ${n.title}`).join('. '));
  NOW.forEach((n, i) => {
    const [x, y] = mobile ? [0, i * (h + 12)] : [i * (w + 14), 0];
    svg.box(x, y, w, h, 18, t[n.tint][0]);
    svg.text(n.label, x + 20, y + 33, { size: 14, weight: 650, fill: t[n.tint][1] });
    svg.text(n.title, x + 20, y + h - 47, { size: 19, weight: 650, fill: t.text });
    svg.text(n.note, x + 20, y + h - 22, { size: 14.5, fill: t.muted });
  });
  return svg;
}

// ---------- stats ----------

async function github(path, body) {
  const res = await fetch(`https://api.github.com/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'readme-generator' },
    body: body && JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`${path}: ${res.status} ${JSON.stringify(json.errors ?? json.message)}`);
  return json;
}

async function fetchStats() {
  if (!process.env.GITHUB_TOKEN) throw new Error('Set GITHUB_TOKEN, or pass --data stats.json');
  const variables = { login: LOGIN };
  const { data: { user } } = await github('graphql', { variables, query: `query($login: String!) { user(login: $login) {
    createdAt
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) { nodes { name stargazerCount } }
  } }` });

  // GitHub returns at most one year of contributions at a time.
  const today = new Date();
  const firstYear = Number(user.createdAt.slice(0, 4));
  const years = Array.from({ length: today.getUTCFullYear() - firstYear + 1 }, (_, i) => firstYear + i);
  const parts = years.map((y) => `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") {
    contributionCalendar { weeks { contributionDays { date contributionCount } } } }`);
  const history = await github('graphql', { variables, query: `query($login: String!) { user(login: $login) { ${parts.join(' ')} } }` });
  const perDay = new Map(years.flatMap((y) => history.data.user[`y${y}`].contributionCalendar.weeks)
    .flatMap((w) => w.contributionDays).map((d) => [d.date, d.contributionCount]));

  const releases = await github(`repos/${LOGIN}/RSSddit/releases?per_page=100`);
  const repos = user.repositories.nodes;
  const since = user.createdAt.slice(0, 7);
  const months = perMonth(perDay, since, today.toISOString().slice(0, 7));
  return {
    since,
    years: fullYears(new Date(user.createdAt), today),
    months,
    contributions: months.reduce((sum, count) => sum + count, 0),
    stars: repos.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    rssdditStars: repos.find((repo) => repo.name === 'RSSddit')?.stargazerCount ?? 0,
    rssdditDownloads: releases.flatMap((rel) => rel.assets).reduce((sum, a) => sum + a.download_count, 0),
  };
}

function perMonth(perDay, first, last) {
  const index = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  const months = Array(index(last) - index(first) + 1).fill(0);
  for (const [date, count] of perDay) {
    const i = index(date) - index(first);
    if (i >= 0 && i < months.length) months[i] += count;
  }
  return months;
}

function fullYears(from, to) {
  const beforeAnniversary = to.toISOString().slice(5, 10) < from.toISOString().slice(5, 10);
  return to.getUTCFullYear() - from.getUTCFullYear() - (beforeAnniversary ? 1 : 0);
}

// ---------- main ----------

const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const s = arg('--data') ? JSON.parse(readFileSync(arg('--data'), 'utf8')) : await fetchStats();
const out = arg('--out') ?? new URL('../img', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const draw = (t, mobile) => ({
  hero: mobile ? heroMobile(t, s) : hero(t, s),
  stats: stats(t, s, mobile),
  toolbox: toolbox(t, s, mobile),
  now: now(t, s, mobile),
  ...Object.fromEntries(PROJECTS.map((p, i) => [p.id, project(t, s, p, i, mobile)])),
});
const save = (images, suffix) => {
  for (const [name, svg] of Object.entries(images)) writeFileSync(`${out}/${name}-${suffix}.svg`, String(svg));
};

for (const [theme, t] of Object.entries(THEMES)) save(draw(t, false), theme);

// Phone images carry both themes and switch by themselves. GitHub rewrites any
// <source> rule that mentions prefers-color-scheme when a visitor has picked a
// theme, so a rule in readme.md must never combine the theme with a screen width.
const phone = draw(asVariables(THEMES.light), true);
for (const svg of Object.values(phone)) {
  svg.css += `:root{${variables(THEMES.light)}}@media (prefers-color-scheme:dark){:root{${variables(THEMES.dark)}}}`;
}
save(phone, 'phone');
console.log('Drawn with', JSON.stringify(s));
