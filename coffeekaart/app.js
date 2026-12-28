'use strict';
(function start(ahead, tab = 'today') {
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, p = {}, ...kids) => { const { data, aria, ...rest } = p, n = Object.assign(document.createElement(tag), rest); for (const k in data) n.dataset[k] = data[k]; for (const k in aria) n.setAttribute(k === 'role' ? 'role' : 'aria-' + k, aria[k]); n.append(...kids.flat(9).filter((k) => k !== null && k !== undefined && k !== false)); return n; };
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
const btn = (label, onclick, className = 'btn') => el('button', { type: 'button', textContent: label, onclick, className });
const cap = (s) => s[0].toUpperCase() + s.slice(1), low = (s) => /^(Maggi|Oreo|Nutella|Biscoff)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/* ---------- What is saved on this device ---------- */
const KEY = 'coffeekaart-demo-1', fresh = () => ({ orders: [], stock: {}, price: {}, cost: {}, done: {} });
let saved = fresh(); try { saved = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };

/* ---------- Season ---------- */
// `ahead` is a month to look ahead to, or null for today
const NOW = new Date(); if (ahead !== null) { if (ahead <= NOW.getMonth()) NOW.setFullYear(NOW.getFullYear() + 1, ahead, 15); else NOW.setMonth(ahead, 15); }
const DAY = 864e5, MONTHS = 'January February March April May June July August September October November December'.split(' ');
const yearAt = (season, t) => { const d = new Date(t), m = d.getMonth(), p = (d.getDate() - 15) / 30, o = (m + (p < 0 ? 11 : 1)) % 12, w = Math.abs(p); return YEAR[season][m] * (1 - w) + YEAR[season][o] * w; };
const nowOf = (season) => yearAt(season, +NOW);
const cool = nowOf('hot') >= nowOf('cold'), offSeason = cool ? 'cold' : 'hot', season = [11, 0, 1].includes(NOW.getMonth()) ? 'Winter' : cool ? 'Cooler months' : [2, 3, 4, 5].includes(NOW.getMonth()) ? 'Summer' : 'Monsoon';
// The month the slow side of the menu picks up again
const back = (() => { for (let i = 1; i < 12; i++) { const m = (NOW.getMonth() + i) % 12; if (YEAR[offSeason][m] >= 1) return MONTHS[m]; } return 'the next season'; })();

/* ---------- Dishes ---------- */
const DISHES = GROUPS.flatMap((g) => g.dishes.map(([name, price, base, uses, special]) => {
  const weeks = [...Array(12)].map((_, i) => { const t = +NOW - (11 - i) * 7 * DAY - 3 * DAY; return Math.max(0, Math.round(base * yearAt(g.season, t) * (DRIFT[name] || 1) ** (i - 8) * (.9 + .2 * hash(name + i)))); });
  return { name, group: g.name, season: g.season, peak: g.peak, pair: g.pair, menuPrice: price, uses, special: !!special, weeks, regular: Math.round(28 + 44 * hash(name + 'r')) };
}));
const dish = new Map(DISHES.map((d) => [d.name, d]));
const sum = (a) => a.reduce((s, x) => s + x, 0), mid = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const mine = (d) => sum(saved.orders.map((o) => o.items[d.name] || 0));
const priceOf = (d) => saved.price[d.name] ?? d.menuPrice;
const costOf = (d) => saved.cost[d.name] ?? Math.round(8 + sum(Object.entries(d.uses).map(([k, q]) => q * STOCK[k][2])));
const gainOf = (d) => priceOf(d) - costOf(d);
const soldOf = (d) => sum(d.weeks.slice(-4)) + mine(d), beforeOf = (d) => sum(d.weeks.slice(-8, -4));
const trendOf = (d) => { const b = beforeOf(d); return b < 12 ? 0 : Math.round((soldOf(d) / b - 1) * 100); };

/* ---------- Hours ---------- */
const hourName = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`;
const between = (a, b) => (a % 24 < 12) === (b % 24 < 12) ? `${a % 12 || 12} to ${hourName(b)}` : `${hourName(a)} to ${hourName(b)}`;
// How many of a dish sell in each hour of a normal day, 8 am to 11 pm
const inPeak = (d, h) => { const [, a, b, half] = d.peak.match(/(\d+) to (\d+) (am|pm)/), up = half === 'pm' ? 12 : 0; return h >= +a + up && h < +b + up; };
const byHour = (d) => { const w = HOURS.map((x, i) => x * (inPeak(d, i + 8) ? 3 : 1)), all = sum(w), day = sum(d.weeks.slice(-4)) / 28; return w.map((x) => x / all * day); };
const pairAt = (H, from, to, sign) => { let at = from; for (let h = from; h <= to; h++) if ((H[h - 8] + H[h - 7] - H[at - 8] - H[at - 7]) * sign > 0) at = h; return at; };

/* ---------- Stock ---------- */
const daily = Object.fromEntries(Object.keys(STOCK).map((k) => [k, sum(DISHES.map((d) => (d.uses[k] || 0) * sum(d.weeks.slice(-4)))) / 28]));
const whole = (k) => /pcs|slices|packs|bunch/.test(STOCK[k][1]);
const tidy = (k, q) => whole(k) ? Math.round(q) : Math.round(q * 100) / 100;
const look = (month, to = 'today') => { start(month, to); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); };
const START = Object.fromEntries(Object.keys(STOCK).map((k) => [k, whole(k) ? Math.max(1, Math.round(daily[k] * STOCK[k][4])) : Math.max(.1, Math.round(daily[k] * STOCK[k][4] * 10) / 10)]));
const used = (k) => sum(saved.orders.map((o) => o.uses?.[k] || 0));
// A count typed in by hand replaces everything before it
const leftOf = (k) => { const s = saved.stock[k]; return Math.max(0, tidy(k, (s ? s.count + s.used : START[k]) - used(k))); };
const setLeft = (k, count) => { saved.stock[k] = { count: tidy(k, count), used: used(k) }; };
const daysOf = (k) => leftOf(k) / daily[k];
const unit = (k, q) => { const u = STOCK[k][1]; if (whole(k)) { const n = Math.ceil(q); return `${n.toLocaleString('en-IN')} ${n === 1 ? { pcs: 'piece', slices: 'slice', packs: 'pack', bunch: 'bunch' }[u] : { pcs: 'pieces', slices: 'slices', packs: 'packs', bunch: 'bunches' }[u]}`; } if (q > 0 && q < .995) return `${Math.max(10, Math.round(q * 100) * 10)} ${u === 'L' ? 'ml' : 'g'}`; return `${(Math.round(q * 10) / 10).toLocaleString('en-IN')} ${u}`; };
const lasts = (k) => { const d = daysOf(k); return leftOf(k) <= 0 ? 'Finished' : d < 1 ? 'Runs out today' : d < 2 ? 'Lasts 1 day' : `Lasts ${Math.floor(d)} days`; };
const FRESH = ['milk', 'mint', 'lemon', 'bread', 'bun', 'paneer', 'veg', 'mush', 'idli', 'hummus', 'cake'];
// Enough for a week, or 4 days for anything fresh, in the pack size you buy
const orderQty = (k) => { const p = STOCK[k][3], need = daily[k] * (FRESH.includes(k) ? 4 : 7) - leftOf(k); return Math.max(1, Math.ceil(need / p - .02)) * p; };
const zone = (k) => { const d = daysOf(k); return d < 3 ? 'order' : d < 6 ? 'soon' : d > 35 ? 'much' : 'ok'; };
const inZone = (z) => Object.keys(STOCK).filter((k) => zone(k) === z).sort((a, b) => daysOf(a) - daysOf(b));
const dishesWith = (k) => DISHES.filter((d) => d.uses[k]).sort((a, b) => soldOf(b) - soldOf(a));

/* ---------- What to do with each dish ---------- */
const DO = { promote: 'Promote', keep: 'Keep', price: 'Raise price', rest: `Rest till ${back}`, fix: 'Change or remove' };
let bar = {};
const measure = () => { const live = DISHES.filter((d) => d.season !== offSeason); bar = { sold: mid(live.map(soldOf)), gain: mid(live.map(gainOf)) }; };
const marginOf = (d) => gainOf(d) / priceOf(d);
const bump = (d) => { const p = priceOf(d), want = Math.min(p * .12, Math.max(10, costOf(d) / .34 - p)); return want >= 15 && p >= 150 ? 20 : 10; };
function verdict(d) {
  const popular = soldOf(d) >= bar.sold;
  if (d.season === offSeason) return soldOf(d) >= bar.sold * .2 ? 'keep' : 'rest';
  if (popular) return marginOf(d) < .665 ? 'price' : 'keep';
  if (d.special) return 'promote';
  if (soldOf(d) < bar.sold * .35) return 'fix';
  return gainOf(d) >= bar.gain * .85 ? 'promote' : trendOf(d) >= 6 ? 'keep' : 'fix';
}
const popularNow = (d) => soldOf(d) >= bar.sold;
const soonest = (d) => Object.keys(d.uses).sort((a, b) => daysOf(a) - daysOf(b))[0];
// Ingredients no dish still on the board needs
const onlyHere = (d) => Object.keys(d.uses).filter((k) => dishesWith(k).every((x) => x === d || (verdict(d) === 'rest' && verdict(x) === 'rest')));
function advice(d) {
  const v = verdict(d), sold = soldOf(d), gain = gainOf(d), t = trendOf(d), k = soonest(d), why = [];
  const moved = Math.abs(t) < 6 ? 'about the same as the 4 weeks before' : `${t > 0 ? 'up' : 'down'} ${Math.abs(t)}% on the 4 weeks before`;
  why.push(`Sold ${sold.toLocaleString('en-IN')} in 4 weeks, ${moved}.`);
  const cost = Math.round(costOf(d) / priceOf(d) * 100), what = v === 'fix' || v === 'promote' ? ` ${gain >= bar.gain ? 'That is more than most dishes.' : 'Most dishes leave more.'}` : '';
  why.push(`Leaves ${rs(gain)} each after ingredients.${v === 'price' ? ` Ingredients take ${cost}% of the price.` : what}`);
  let todo;
  if (v === 'keep') {
    const thin = zone(k) === 'order';
    todo = d.season === offSeason ? `${popularNow(d) ? `Still sells well for ${season === 'Cooler months' ? 'this time of year' : season.toLowerCase()}` : `Slow in ${season.toLowerCase()}, but people still ask for it`}. Keep it, and buy less for it until ${back}.` : thin ? `Leave the dish as it is. Just don't run out of ${low(STOCK[k][0])}: ${lasts(k).toLowerCase()}.` : popularNow(d) ? `It works. Keep the recipe and price, and suggest ${d.pair} with it.` : 'More people are ordering it. Leave it as it is and look again in 4 weeks.';
  } else if (v === 'price') { const b = bump(d); todo = `Try ${rs(priceOf(d) + b)} instead of ${rs(priceOf(d))}. If you sell the same number, that is ${rs(b * sold)} more every 4 weeks.`; why.push('People already like it, so a small rise is low risk. Watch it for 2 weeks.'); }
  else if (v === 'promote') {
    const extra = Math.max(10, Math.round((bar.sold - sold) / 5) * 5); todo = `${d.special ? 'It is your chef special, so say so. ' : ''}When someone orders ${d.pair === d.name ? 'a coffee' : d.pair}, suggest ${d.name} with it. ${extra} more in 4 weeks is ${rs(extra * gain)} extra.`;
  } else if (v === 'rest') { const only = onlyHere(d); todo = `Take it off the board until ${back}. Few people want it in ${season.toLowerCase()}.${only.length ? ` Don't buy more ${list(only.map((x) => low(STOCK[x][0])))}.` : ''}`; }
  else { const only = onlyHere(d); todo = only.length ? `Try a new version for 2 weeks. If it still doesn't sell, remove it and stop buying ${list(only.map((x) => low(STOCK[x][0])))}.` : 'Try a new version or a new name for 2 weeks. If it still doesn\'t sell, take it off the menu.'; }
  if (d.season === (cool ? 'hot' : 'cold')) why.push(`This is its best season. Sales usually slow down from ${MONTHS[[...Array(12)].map((_, i) => (NOW.getMonth() + i) % 12).find((m) => YEAR[d.season][m] < 1)]}.`);
  else if (d.season === offSeason) why.push(`It usually picks up again in ${back}.`);
  else if (v !== 'price') why.push('It sells about the same all year.');
  return { v, todo, why };
}

/* ---------- Small pieces ---------- */
const main = $('#main'), sheet = $('#sheet');
let dishView = { show: 'all', q: '', sort: 'sold' }, orderView = 'list', building = null, toastT;
const toast = (text, undo) => { clearTimeout(toastT); $('#toast').replaceChildren(el('div', {}, el('span', { textContent: text }), undo ? btn('Undo', () => { undo(); $('#toast').replaceChildren(); draw(); }, '') : null)); toastT = setTimeout(() => $('#toast').replaceChildren(), 6000); };
const tag = (v) => el('span', { className: 'tag ' + v, textContent: DO[v] });
const head = (title, sub, ...right) => el('div', { className: 'head' }, el('div', {}, el('h1', { textContent: title }), sub ? el('p', { textContent: sub }) : null), ...right);
const chips = (label, items, now, pick) => el('div', { className: 'chips', role: 'group', aria: { label } }, items.map(([k, t, n]) => el('button', { type: 'button', aria: { pressed: k === now }, data: { chip: k }, onclick: () => { pick(k); draw(); $(`[data-chip="${k}"]`)?.focus({ preventScroll: true }); } }, t, n === undefined ? null : el('span', { textContent: n }))));
const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
const count = (items) => { const o = {}; for (const i of items) o[i] = (o[i] || 0) + 1; return o; };
const total = (items) => sum(Object.entries(items).map(([n, q]) => priceOf(dish.get(n)) * q));
const orders = () => [...saved.orders.map((o) => ({ ...o, mine: true })), ...TODAY.map(([m, who, items], i) => ({ table: ['Table 3', 'Table 6', 'Table 1', 'Table 4', 'Table 8', 'Table 2', 'Takeaway', 'Table 5', 'Table 7', 'Takeaway', 'Takeaway', 'Takeaway'][i], at: +NOW - m * 6e4, who, items: count(items), total: sum(items.map((i) => dish.get(i).menuPrice)) }))].sort((a, b) => b.at - a.at);
const words = (items) => Object.entries(items).map(([n, q]) => (q > 1 ? `${q} ` : '') + n).join(', ');

// Bars you can tap. words(n, i) gives the label and the line shown under the chart
const bars = (values, strong, words, info) => { const max = Math.max(...values) || 1; return el('div', { className: 'bars' }, values.map((n, i) => el('button', { type: 'button', className: strong(i) ? 'strong' : '', aria: { label: words(n, i)[0] }, onclick: (e) => { info.textContent = words(n, i)[1]; for (const x of e.currentTarget.parentNode.children) x.classList.toggle('on', x === e.currentTarget); } }, el('i', { style: `height:${Math.max(2, n / max * 100)}%` })))); };
const hourAxis = () => el('div', { className: 'hours', aria: { hidden: 'true' } }, HOURS.map((_, i) => el('span', { textContent: (i + 8) % 3 ? '' : hourName(i + 8) })));
function hoursChart() {
  const each = DISHES.map((d) => [d, byHour(d)]), H = HOURS.map((_, i) => sum(each.map(([, h]) => h[i]))), top = (i) => list([...each].sort((a, b) => b[1][i] - a[1][i]).slice(0, 3).map(([d]) => d.name.replace(/ \(.*/, '')));
  const busy = pairAt(H, 8, 22, 1), quiet = pairAt(H, 12, 20, -1), info = el('p', { className: 'soft', aria: { live: 'polite' }, textContent: 'Tap an hour to see what sells then.' });
  return [el('h2', { textContent: 'Your busy hours' }), el('p', { className: 'lead', textContent: `Busiest from ${between(busy, busy + 2)}. In the afternoon it is quietest from ${between(quiet, quiet + 2)}, a good time to prepare or run a small offer.` }),
    bars(H, (i) => i + 8 === busy || i + 7 === busy, (n, i) => [`${between(i + 8, i + 9)}: about ${Math.round(n)} dishes`, `${between(i + 8, i + 9)}: about ${plural(Math.round(n), 'dish', 'dishes')}. Mostly ${top(i)}.`], info), hourAxis(), info,
    el('p', { className: 'soft small', textContent: 'Dishes sold each hour on a normal day, from the last 4 weeks.' })];
}

/* ---------- Today ---------- */
function plan() {
  const out = [], buy = inZone('order'), by = (v) => DISHES.filter((d) => verdict(d) === v);
  if (buy.length && ahead === null) out.push({ id: 'buy', title: `Order ${list([...buy.slice(0, 2).map((k) => low(STOCK[k][0])), ...(buy.length > 2 ? [plural(buy.length - 2, 'other thing')] : [])])} today`, text: `${STOCK[buy[0]][0]}: ${lasts(buy[0]).toLowerCase()}. Everything on the list runs out within 3 days.`, go: ['See the order list', () => go('stock')] });
  const worth = (d) => gainOf(d) * (d.special ? 1.4 : 1) * (d.season === 'all' ? 1 : 1.3) * (1 + Math.max(0, trendOf(d)) / 50), star = by('promote').sort((a, b) => worth(b) - worth(a))[0];
  if (star) out.push({ id: 'push' + star.name, title: `Promote ${star.name}`, text: advice(star).todo, go: ['See why', () => open(star)] });
  const up = by('price').sort((a, b) => bump(b) * soldOf(b) - bump(a) * soldOf(a))[0];
  if (up) out.push({ id: 'price' + up.name, title: `Raise ${up.name} by ${rs(bump(up))}`, text: advice(up).todo, go: ['See why', () => open(up)] });
  const rest = by('rest');
  if (rest.length > 2) out.push({ id: 'rest', title: `Rest ${plural(rest.length, 'dish', 'dishes')} till ${back}`, text: `They hardly sell in ${season.toLowerCase()}. A shorter board is easier to read and wastes less.`, go: ['See them', () => { dishView = { show: 'rest', q: '', sort: 'sold' }; go('dishes'); }] });
  return ahead === null ? out : out.map((p) => ({ ...p, id: ahead + p.id }));
}
function drawToday() {
  const O = orders(), all = {}; for (const o of O) for (const [n, q] of Object.entries(o.items)) all[n] = (all[n] || 0) + q;
  const top = Object.entries(all).sort((a, b) => b[1] - a[1])[0], P = plan(), open_ = P.filter((p) => !saved.done[p.id]);
  const change = (s) => { const L = DISHES.filter((d) => d.season === s && (s === 'cold' || ['Hot coffee', 'Teas'].includes(d.group))); return Math.round((sum(L.map(soldOf)) / sum(L.map(beforeOf)) - 1) * 100); };
  const row = (name, c) => el('li', {}, el('span', { textContent: name }), el('b', { textContent: Math.abs(c) < 2 ? 'No change' : `${c > 0 ? 'Up' : 'Down'} ${Math.abs(c)}%` }));
  const others = [[4, 'Summer'], [7, 'Monsoon'], [11, 'Winter']].filter(([, n]) => n !== season);
  return [ahead === null ? head(NOW.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }), '', btn('New order', startOrder)) : head(`${MONTHS[ahead]} ${NOW.getFullYear()}`, 'What the advice would be then, if you sell like last year.', btn('Back to today', () => look(null))),
    ahead !== null ? null : el('dl', { className: 'nums' }, el('div', {}, el('dt', { textContent: 'Sales so far' }), el('dd', { textContent: rs(sum(O.map((o) => o.total))) })), el('div', {}, el('dt', { textContent: 'Orders' }), el('dd', { textContent: O.length })), el('div', { className: 'wide' }, el('dt', { textContent: 'Most ordered' }), el('dd', { className: 'txt', textContent: top[0].replace(/ \(.*/, '') }))),
    ahead === null ? hoursChart() : null,
    el('h2', { textContent: `${season} at your cafe` }), el('ul', { className: 'pairs' }, row('Hot coffee and tea', change('hot')), row('Cold coffee, shakes and mocktails', change('cold'))),
    el('p', { className: 'soft', textContent: `Last 4 weeks against the 4 weeks before. Get ready to switch the board in ${back}.` }),
    el('h2', { textContent: 'Look ahead' }), el('div', { className: 'acts' }, others.map(([m, n]) => btn(`See ${n.toLowerCase()}`, () => look(m), 'btn alt'))),
    el('h2', { textContent: ahead !== null ? 'What to do then' : open_.length ? 'What to do today' : 'All done for today' }),
    el('ul', { className: 'todo' }, P.map((p) => { const on = !!saved.done[p.id]; return el('li', { className: on ? 'done' : '' }, el('button', { type: 'button', className: 'tick', aria: { pressed: on, label: `Done: ${p.title}` }, data: { tick: p.id }, onclick: () => { saved.done[p.id] = !on; save(); draw(); $(`[data-tick="${CSS.escape(p.id)}"]`)?.focus({ preventScroll: true }); } }, on ? '✓' : ''), el('div', {}, el('h3', { textContent: p.title }), on ? null : [el('p', { textContent: p.text }), btn(p.go[0], p.go[1], 'link')])); }))];
}

/* ---------- Orders ---------- */
function startOrder(table) { if (ahead !== null) return look(null); building = { table: typeof table === 'string' ? table : '', items: {}, who: '', q: '', group: '' }; tab = 'orders'; draw(); scrollTo(0, 0); }
function drawOrders() {
  if (building) return drawBuilder();
  const O = orders();
  const cards = byTable(O), view = chips('Show', [['list', 'Tables', cards.length], ['together', 'Ordered together'], ['people', 'By customer', PEOPLE.length]], orderView, (k) => { orderView = k; });
  if (orderView === 'people') return [head('Orders', 'What each customer likes to order.', btn('New order', startOrder)), view, el('ul', { className: 'rows' }, PEOPLE.map(([who, n, ago, usual]) => { const own = saved.orders.filter((o) => o.who === who); return el('li', {}, el('details', {}, el('summary', {}, el('b', { textContent: who }), el('span', { className: 'soft', textContent: list(usual.map((u) => u.replace(/ \(.*/, ''))) }), el('span', { className: 'r soft', textContent: plural(n + own.length, 'order') })),
    el('div', { className: 'more' }, own.map((o) => el('p', { textContent: `Today, ${clock(o.at)}, ${o.table || 'Takeaway'}: ${words(o.items)}` })), el('p', { textContent: own.length || ago === 0 ? `Was here today.` : ago === 1 ? 'Last here yesterday.' : `Last here ${ago} days ago.` }), el('p', { textContent: `Usually has ${list(usual)}. Next time, suggest ${suggest(usual)}.` })))); }))];
  if (orderView === 'together') return [head('Orders', 'What people order together, so the waiter knows what to ask.', btn('New order', startOrder)), view, el('ul', { className: 'rows together' }, PAIRS.slice(0, 12).map((p) => el('li', {}, el('div', {}, el('b', { textContent: `${short(p.a)} and ${short(p.b)}` }), el('span', { className: 'soft', textContent: `When they order ${short(p.a)}, ask: “Would you like ${short(p.b)} with it?”` })), el('span', { className: 'r soft', textContent: `${p.n} times` })))), el('p', { className: 'soft small', textContent: 'Times ordered together in the last 4 weeks.' })];
  return [head('Orders', 'Each table, and everything it ordered. Ingredients come off your stock.', btn('New order', startOrder)), view, el('div', { className: 'tables' }, cards.map((c) => { const ask = askFor(c.items); return el('article', { className: c.mine.length ? 'mine' : '' }, el('div', { className: 'th' }, el('h2', { textContent: c.table }), el('b', { textContent: rs(c.total) })), el('p', { className: 'soft', textContent: `${clock(c.at)}${c.who ? ', ' + c.who : ''}` }), el('ul', { className: 'pairs' }, Object.entries(c.items).map(([n, q]) => el('li', {}, el('span', { textContent: n }), el('b', { textContent: q })))), ask ? el('p', { className: 'ask', textContent: `Ask if they want ${short(ask.b)}` }) : null,
    el('div', { className: 'acts' }, c.table === 'Takeaway' ? null : btn('Add to this table', () => { startOrder(c.table); }, 'link'), c.mine.length ? btn('Remove last order', () => { const last = c.mine[0].at, i = saved.orders.findIndex((x) => x.at === last), [gone] = saved.orders.splice(i, 1); save(); draw(); toast('Order removed and stock put back', () => { saved.orders.splice(i, 0, gone); save(); }); }, 'link') : null)); }))];
}
const TABLES = ['Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6', 'Table 7', 'Table 8', 'Takeaway'];
const short = (n) => n.replace(/ \(.*/, '');
// Everything a table ordered goes on one card. Each takeaway is its own card
function byTable(O) { const m = new Map(); for (const o of O) { const t = o.table || 'Takeaway', k = t === 'Takeaway' ? t + o.at : t, c = m.get(k) || { table: t, at: o.at, who: '', items: {}, total: 0, mine: [] }; for (const [n, q] of Object.entries(o.items)) c.items[n] = (c.items[n] || 0) + q; c.total += o.total; c.who = c.who || o.who; if (o.mine) c.mine.push(o); m.set(k, c); } return [...m.values()]; }
// Pairs people often order together, most often first (sample)
const PAIRS = (() => { const m = new Map(), put = (a, b, x) => { const k = [a.name, b.name].sort().join('|'); if (a !== b && !m.has(k)) m.set(k, { a: a.name, b: b.name, n: Math.round(Math.min(soldOf(a), soldOf(b)) * x) }); }; for (const p of PEOPLE) put(dish.get(p[3][0]), dish.get(p[3][1]), .3 + .12 * hash(p[0])); for (const d of DISHES) put(d, dish.get(d.pair), .2 + .18 * hash(d.name + 'p')); return [...m.values()].filter((p) => p.n > 0).sort((x, y) => y.n - x.n); })();
function askFor(items) { for (const p of PAIRS) { if (items[p.a] && !items[p.b]) return p; if (items[p.b] && !items[p.a]) return { a: p.b, b: p.a, n: p.n }; } return null; }
function suggest(usual) { const have = new Set(usual), pick = usual.map((u) => dish.get(dish.get(u).pair)).find((d) => d && !have.has(d.name) && d.season !== offSeason) || DISHES.filter((d) => verdict(d) === 'promote' && !have.has(d.name)).sort((a, b) => gainOf(b) - gainOf(a))[0]; return pick.name; }
function drawBuilder() {
  const b = building, n = sum(Object.values(b.items)), ask = n ? askFor(b.items) : null, known = PEOPLE.find((p) => p[0].toLowerCase() === b.who.trim().toLowerCase());
  const add = (name, by) => { b.items[name] = Math.max(0, (b.items[name] || 0) + by); if (!b.items[name]) delete b.items[name]; draw(); };
  const q = b.q.trim().toLowerCase(), found = DISHES.filter((d) => q ? (d.name + ' ' + d.group).toLowerCase().includes(q) : !b.group || d.group === b.group).sort((x, y) => q || b.group ? 0 : soldOf(y) - soldOf(x)).slice(0, q || b.group ? 40 : 12);
  return [el('div', { className: 'head' }, el('h1', { textContent: 'New order' }), btn('Cancel', () => { building = null; draw(); }, 'btn alt')),
    chips('Table', TABLES.map((t) => [t, t]), b.table, (k) => { b.table = k; }),
    el('label', { className: 'field' }, 'Customer, if you know them', el('input', { id: 'who', value: b.who, autocomplete: 'off', maxLength: 40, placeholder: 'For example: Aarav M.', oninput: (e) => { b.who = e.target.value; draw(); } })),
    known ? el('p', { className: 'note' }, `${known[0]} usually has ${list(known[3])}. `, btn('Add both', () => { for (const i of known[3]) b.items[i] = (b.items[i] || 0) + 1; draw(); }, 'link')) : null,
    ask ? el('p', { className: 'note' }, `People often have ${short(ask.b)} with ${short(ask.a)}. Ask them. `, btn(`Add ${short(ask.b)}`, () => add(ask.b, 1), 'link')) : null,
    el('label', { className: 'field' }, 'Find a dish', el('input', { id: 'find', type: 'search', value: b.q, autocomplete: 'off', placeholder: 'Type maggi, latte, burger…', oninput: (e) => { b.q = e.target.value; draw(); } })),
    q ? null : chips('Part of the menu', [['', 'Most ordered'], ...GROUPS.map((g) => [g.name, g.name])], b.group, (k) => { b.group = k; }),
    el('ul', { className: 'rows pick' }, found.map((d) => { const have = b.items[d.name] || 0, out = Object.keys(d.uses).filter((k) => leftOf(k) < d.uses[k]); return el('li', {}, el('div', {}, el('b', { textContent: d.name }), el('span', { className: 'soft', textContent: out.length ? `No ${low(STOCK[out[0]][0])} left` : rs(priceOf(d)) })), el('div', { className: 'step' }, have ? [el('button', { type: 'button', textContent: '−', aria: { label: `One less ${d.name}` }, data: { less: d.name }, onclick: () => add(d.name, -1) }), el('output', { textContent: have })] : null, el('button', { type: 'button', className: 'plus', textContent: '+', aria: { label: `Add ${d.name}` }, data: { add: d.name }, onclick: () => add(d.name, 1) }))); }), found.length ? null : el('li', { className: 'soft', textContent: 'No dish with that name.' })),
    el('div', { className: 'dock' }, el('div', {}, el('b', { textContent: n ? rs(total(b.items)) : 'Nothing added yet' }), n ? el('span', { textContent: words(b.items) }) : null), el('button', { type: 'button', className: 'btn', disabled: !n || !b.table, textContent: n && !b.table ? 'Choose a table' : 'Save order', id: 'saveorder', onclick: saveOrder }))];
}
function saveOrder() {
  const b = building, uses = {}; for (const [n, q] of Object.entries(b.items)) for (const [k, u] of Object.entries(dish.get(n).uses)) uses[k] = (uses[k] || 0) + u * q;
  const o = { at: Date.now(), table: b.table, who: b.who.trim(), items: b.items, uses, total: total(b.items) }; saved.orders.unshift(o); save(); building = null; orderView = 'list'; draw(); scrollTo(0, 0); main.focus({ preventScroll: true });
  const top = Object.entries(uses).sort((x, y) => daysOf(x[0]) - daysOf(y[0])).slice(0, 3).map(([k, u]) => `${unit(k, u)} ${low(STOCK[k][0])}`);
  toast(`Saved. Took ${list(top)} off your stock.`, () => { saved.orders = saved.orders.filter((x) => x.at !== o.at); save(); });
}

/* ---------- Dishes ---------- */
const SORTS = { sold: ['Most sold', (a, b) => soldOf(b) - soldOf(a)], money: ['Most money made', (a, b) => gainOf(b) * soldOf(b) - gainOf(a) * soldOf(a)], up: ['Rising fastest', (a, b) => trendOf(b) - trendOf(a)], least: ['Least sold', (a, b) => soldOf(a) - soldOf(b)] };
function drawDishes() {
  const v = dishView, q = v.q.trim().toLowerCase(), n = (k) => DISHES.filter((d) => verdict(d) === k).length;
  const L = DISHES.filter((d) => (v.show === 'all' || verdict(d) === v.show) && (d.name + ' ' + d.group).toLowerCase().includes(q)).sort(SORTS[v.sort][1]);
  return [ahead === null ? head('Dishes', 'Your whole menu, and what to do with each dish. Tap one to see why.') : head(`Dishes in ${MONTHS[ahead]}`, 'What to do with each dish then. Tap one to see why.', btn('Back to today', () => look(null, 'dishes'))),
    chips('What to do', [['all', 'All', DISHES.length], ...['promote', 'price', 'keep', 'rest', 'fix'].map((k) => [k, DO[k], n(k)])], v.show, (k) => { v.show = k; }),
    el('div', { className: 'tools' }, el('input', { id: 'dq', type: 'search', placeholder: 'Find a dish', aria: { label: 'Find a dish' }, value: v.q, oninput: (e) => { v.q = e.target.value; draw(); } }), el('select', { id: 'sort', aria: { label: 'Sort by' }, onchange: (e) => { v.sort = e.target.value; draw(); } }, Object.entries(SORTS).map(([k, [t]]) => el('option', { value: k, textContent: t, selected: k === v.sort })))),
    el('ul', { className: 'rows dishes' }, L.map((d) => el('li', {}, el('button', { type: 'button', data: { dish: d.name }, onclick: () => open(d) }, el('span', {}, el('b', { textContent: d.name }), el('span', { className: 'soft', textContent: `${soldOf(d)} sold, ${rs(gainOf(d) * soldOf(d))} made` })), tag(verdict(d))))), L.length ? null : el('li', { className: 'soft', textContent: 'No dish matches that.' })),
    el('p', { className: 'soft', textContent: 'Sold and made are for the last 4 weeks. Made is after ingredients, before rent and staff.' })];
}
function open(d) {
  const a = advice(d), week = (i) => { const t = new Date(+NOW - (11 - i) * 7 * DAY - 6 * DAY); return t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
  const ymax = Math.max(...YEAR[d.season]), info = el('p', { className: 'soft small', aria: { live: 'polite' }, textContent: `${d.weeks.at(-1)} sold in the last 7 days. Tap a bar for any week.` });
  const dayInfo = el('p', { className: 'soft small', aria: { live: 'polite' }, textContent: `Busiest from ${d.peak}. Tap a bar for any hour.` });
  const field = (label, k, val) => el('label', { className: 'field' }, label, el('input', { type: 'number', min: 1, max: 5000, inputMode: 'numeric', value: val, name: k }));
  const L = Object.keys(d.uses).sort((x, y) => daysOf(x) - daysOf(y));
  show(d.name, `${rs(priceOf(d))}, ${d.group.toLowerCase()}`,
    el('section', { className: 'advice ' + a.v }, el('h3', { textContent: DO[a.v] }), el('p', { textContent: a.todo })),
    el('h3', { textContent: 'Why' }), el('ul', { className: 'why' }, a.why.map((t) => el('li', { textContent: t }))),
    el('h3', { textContent: 'Sold each week, last 12 weeks' }), bars(d.weeks, (i) => i === 11, (n, i) => [`Week from ${week(i)}: ${n} sold`, `${n} sold in the week from ${week(i)}.`], info), info,
    el('h3', { textContent: 'When it sells in the day' }), bars(byHour(d), (i) => inPeak(d, i + 8), (n, i) => { const m = Math.round(n * 28); return [`${between(i + 8, i + 9)}: ${m} sold in 4 weeks`, `${between(i + 8, i + 9)}: ${m} sold in 4 weeks.`]; }, dayInfo), hourAxis(), dayInfo,
    el('h3', { textContent: 'When it sells in the year' }), el('div', { className: 'year', role: 'img', aria: { label: `Best months: ${list(MONTHS.filter((_, m) => YEAR[d.season][m] >= ymax * .85))}` } }, YEAR[d.season].map((f, m) => el('span', { className: m === NOW.getMonth() ? 'now' : '' }, el('i', { style: `opacity:${(.12 + .88 * ((f - .5) / (ymax - .5))).toFixed(2)}` }), MONTHS[m][0]))), el('p', { className: 'soft small', textContent: d.season === 'all' ? 'Steady all year.' : 'Darker means more sold.' }),
    el('h3', { textContent: 'Who orders it' }), el('dl', { className: 'facts' }, [['Often with', d.pair], ['By regulars', `${d.regular} of every 100`]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))),
    el('h3', { textContent: 'What it needs' }), el('ul', { className: 'pairs' }, L.map((k) => el('li', { className: zone(k) }, el('span', { textContent: `${STOCK[k][0]}, ${unit(k, d.uses[k])} each` }), el('b', { textContent: lasts(k) })))),
    el('details', { className: 'edit' }, el('summary', { textContent: 'Change price or cost' }), el('form', { onsubmit: (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), p = Math.round(+f.price), c = Math.round(+f.cost); if (!(p > 0 && c > 0 && c < p)) { toast('The price must be more than the cost'); return; } const was = [saved.price[d.name], saved.cost[d.name]]; saved.price[d.name] = p; saved.cost[d.name] = c; save(); draw(); open(d); toast(`${d.name} is now ${rs(p)}`, () => { [saved.price[d.name], saved.cost[d.name]] = was; for (const o of [saved.price, saved.cost]) if (o[d.name] === undefined) delete o[d.name]; save(); sheet.close(); }); } }, field('Price, ₹', 'price', priceOf(d)), field('Ingredients cost you, ₹', 'cost', costOf(d)), el('button', { className: 'btn', textContent: 'Save' }))));
}
let from = null;
function show(title, sub, ...kids) {
  if (!sheet.open) from = document.activeElement;
  sheet.replaceChildren(el('div', { className: 'sheethead' }, el('div', {}, el('h2', { id: 'sheet-t', textContent: title }), el('p', { className: 'soft', textContent: sub })), btn('Close', () => sheet.close(), 'btn alt')), el('div', { className: 'body' }, kids));
  if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; $('.body', sheet).scrollTop = 0; document.documentElement.classList.add('still'); }
sheet.onclose = () => { document.documentElement.classList.remove('still'); const d = from?.dataset?.dish || from?.dataset?.stock; (d ? $(`[data-dish="${CSS.escape(d)}"],[data-stock="${CSS.escape(d)}"]`) : from)?.focus?.({ preventScroll: true }); };
sheet.onclick = (e) => { if (e.target === sheet) sheet.close(); };

/* ---------- Ask ---------- */
const answer = makeAsk({ DISHES, STOCK, YEAR, PEOPLE, PAIRS, MONTHS, DO, season, back, rs, plural, list, short, low, cap, sum, soldOf, beforeOf, trendOf, priceOf, costOf, gainOf, leftOf, daysOf, lasts, unit, daily, zone, inZone, orderQty, dishesWith, advice, verdict, bump, byHour, between, pairAt, orders, byTable, askFor, nowOf, plan });
const EXAMPLES = ['What should I order today?', 'Which dish makes the most money?', 'How much milk is left?', 'What will sell in summer?', 'When are we busiest?', 'What do people order together?', 'Which dishes should I remove?', 'How is Tadka Maggi doing?'];
const asked = [];
function openAsk() {
  const log = el('div', { className: 'log', aria: { live: 'polite' } }), input = el('input', { id: 'q', type: 'text', autocomplete: 'off', maxLength: 200, enterKeyHint: 'send', placeholder: 'Type your question', aria: { label: 'Your question' } });
  const item = ({ q, a }) => el('article', {}, el('h3', { textContent: q }), el('p', { textContent: a.text }), a.rows.length ? el('ul', { className: 'pairs' }, a.rows.map(([x, y]) => el('li', {}, el('span', { textContent: x }), y === '' ? null : el('b', { textContent: y })))) : null,
    a.go ? btn(a.go.dish ? `Open ${short(a.go.dish.name)}` : a.go.stock ? `Open ${low(STOCK[a.go.stock][0])}` : `Open ${cap(a.go.tab || 'dishes')}`, () => { if (a.go.dish) return open(a.go.dish); if (a.go.stock) return openStock(a.go.stock); sheet.close(); if (a.go.show) dishView = { show: a.go.show, q: '', sort: 'sold' }; go(a.go.tab || 'dishes'); }, 'link') : null);
  const ask = (q) => { q = q.trim(); if (!q) { input.focus(); return; } measure(); asked.push({ q, a: answer(q) }); input.value = ''; log.append(item(asked.at(-1))); log.lastChild.scrollIntoView({ block: 'start' }); };
  show('Ask AI', 'Anything about your sales, dishes, stock, hours, tables or regulars.', el('div', { className: 'examples' }, EXAMPLES.map((q) => btn(q, () => ask(q), ''))), el('p', { className: 'soft small', textContent: 'Demo: answers are matched from the sample numbers on this device. Your version would use AI on your real orders.' }), log);
  for (const x of asked) log.append(item(x));
  sheet.append(el('form', { className: 'askform', onsubmit: (e) => { e.preventDefault(); ask(input.value); } }, input, el('button', { className: 'btn', textContent: 'Ask' })));
  if (asked.length) log.lastChild.scrollIntoView({ block: 'start' }); if (matchMedia('(hover:hover)').matches) input.focus(); else $('.btn', sheet).focus({ preventScroll: true });
}
$('#ask').onclick = openAsk;

/* ---------- Stock ---------- */
function copy(t) {
  const old = () => { const a = el('textarea', { value: t, className: 'off' }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'List copied' : 'Could not copy on this device'); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('List copied'), old); else old();
}
function drawStock() {
  const buy = inZone('order'), cost = sum(buy.map((k) => orderQty(k) * STOCK[k][2])), text = () => `Order for Coffeekaart\n${buy.map((k) => `${STOCK[k][0]}: ${unit(k, orderQty(k))}`).join('\n')}`;
  const line = (k) => el('li', {}, el('button', { type: 'button', data: { stock: k }, onclick: () => openStock(k) }, el('span', {}, el('b', { textContent: STOCK[k][0] }), el('span', { className: 'soft', textContent: `${leftOf(k) ? unit(k, leftOf(k)) + ' left' : 'None left'}` })), el('span', { className: 'r ' + zone(k) }, el('b', { textContent: lasts(k) }), zone(k) === 'order' ? el('span', { textContent: `Order ${unit(k, orderQty(k))}` }) : null)));
  const part = (z, title, sub) => { const L = inZone(z); return L.length ? [el('h2', { textContent: title }), sub ? el('p', { className: 'soft', textContent: sub }) : null, el('ul', { className: 'rows dishes' }, L.map(line))] : null; };
  const slow = inZone('much');
  return [head('Stock', 'Counted down from your orders. Tap anything to correct the count.'),
    buy.length ? el('section', { className: 'list' }, el('h2', { textContent: `Order ${plural(buy.length, 'thing')} today` }), el('p', { textContent: `About ${rs(cost)}. Enough for a week, and 4 days for anything fresh.` }), el('ul', {}, buy.map((k) => el('li', {}, el('span', { textContent: STOCK[k][0] }), el('b', { textContent: unit(k, orderQty(k)) })))),
      el('div', { className: 'acts' }, el('a', { className: 'btn', target: '_blank', rel: 'noopener noreferrer', href: 'https://wa.me/?text=' + encodeURIComponent(text()), textContent: 'Send on WhatsApp' }), btn('Copy', () => copy(text()), 'btn alt'), btn('It has arrived', () => { const was = structuredClone(saved.stock); for (const k of buy) setLeft(k, leftOf(k) + orderQty(k)); save(); draw(); toast('Added to your stock', () => { saved.stock = was; save(); }); }, 'btn alt'))) : el('section', { className: 'list' }, el('h2', { textContent: 'Nothing to order today' }), el('p', { textContent: 'You have at least 3 days of everything.' })),
    part('order', 'Runs out within 3 days'), part('soon', 'Order this week'),
    slow.length ? [el('h2', { textContent: 'Too much' }), el('ul', { className: 'todo' }, slow.map((k) => { const d = dishesWith(k).filter((x) => x.season !== 'all')[0] || dishesWith(k)[0]; return el('li', { className: 'plain' }, el('div', {}, el('h3', { textContent: `Don't buy more ${low(STOCK[k][0])}` }), el('p', { textContent: `You have ${unit(k, leftOf(k))}, enough for ${Math.floor(daysOf(k))} days. Use it up with a small offer on ${d.name}.` }), btn('Change the count', () => openStock(k), 'link'))); }))] : null,
    part('ok', 'Enough for now')];
}
function openStock(k) {
  const L = dishesWith(k), input = el('input', { type: 'number', min: 0, max: 99999, step: 'any', inputMode: 'decimal', value: leftOf(k), id: 'count' });
  show(STOCK[k][0], `${lasts(k)}. You use about ${unit(k, daily[k])} a day.`,
    el('form', { className: 'count', onsubmit: (e) => { e.preventDefault(); const n = +input.value; if (!(n >= 0) || input.value === '') { toast('Type how much is left'); return; } const was = saved.stock[k]; setLeft(k, n); save(); sheet.close(); draw(); $(`[data-stock="${k}"]`)?.focus({ preventScroll: true }); toast(`${STOCK[k][0]}: ${unit(k, leftOf(k))} left`, () => { if (was) saved.stock[k] = was; else delete saved.stock[k]; save(); }); } }, el('label', { className: 'field' }, `How much is left, in ${{ L: 'litres', kg: 'kilos', pcs: 'pieces', bunch: 'bunches' }[STOCK[k][1]] || STOCK[k][1]}`, input), el('button', { className: 'btn', textContent: 'Save count' })),
    el('h3', { textContent: `Used in ${plural(L.length, 'dish', 'dishes')}` }), el('ul', { className: 'pairs' }, L.slice(0, 8).map((d) => el('li', {}, el('span', { textContent: d.name }), el('b', { textContent: `${soldOf(d)} sold` })))), L.length > 8 ? el('p', { className: 'soft small', textContent: `And ${L.length - 8} more.` }) : null);
}

/* ---------- Drawing ---------- */
function draw() {
  measure(); const a = document.activeElement, id = main.contains(a) && a.id, sel = id && a.selectionStart, chipsAt = [...main.querySelectorAll('.chips')].map((c) => c.scrollLeft), act = main.contains(a) && (a.dataset.add || a.dataset.less);
  main.dataset.tab = building ? 'build' : tab; main.replaceChildren(...{ today: drawToday, orders: drawOrders, dishes: drawDishes, stock: drawStock }[tab]().flat(9).filter(Boolean));
  main.querySelectorAll('.chips').forEach((c, i) => { c.scrollLeft = chipsAt[i] || 0; });
  document.querySelectorAll('nav [data-tab]').forEach((b) => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (id) { const e = document.getElementById(id); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(sel, sel); } catch {} } } else if (act) $(`[data-add="${CSS.escape(act)}"]`)?.focus({ preventScroll: true });
}
function go(to) { if (ahead !== null && (to === 'orders' || to === 'stock')) return look(null, to); tab = to; building = null; draw(); scrollTo(0, 0); main.focus({ preventScroll: true }); }
document.querySelectorAll('nav [data-tab]').forEach((b) => { b.onclick = () => go(b.dataset.tab); });
$('#reset').onclick = () => { const was = saved; saved = fresh(); dishView = { show: 'all', q: '', sort: 'sold' }; orderView = 'list'; asked.length = 0; save(); if (ahead !== null) return look(null); go('today'); toast('Back to the start', () => { saved = was; save(); }); };
draw();
})(null);
