import { MENU, CUSTOMERS, GROUPS, BILLS, PAIR, OFF, OFFER_COST } from './data.js?v=3';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const people = (n) => (n === 1 ? '1 person' : `${n} people`);

const cafe = (new URLSearchParams(location.search).get('name') || '').trim().slice(0, 40) || 'Your Cafe';
document.querySelectorAll('[data-cafe]').forEach((n) => { n.textContent = cafe; });
$('#card').href = 'card.html' + (cafe === 'Your Cafe' ? '' : '?name=' + encodeURIComponent(cafe));

let you = null;          // the person trying the demo, once they fill in the form
let offered = false;     // they were sent an offer and haven't been back yet
let asks = [{ from: 'Meera Iyer', text: '25 people, this Saturday evening', kind: 'party' }, { from: 'Rohan Das', text: 'I think I left my charger near the window yesterday. Did anyone find it?', kind: 'message' }];
let tab = 'week', group = 'all', sent = null, draft = null, raise = { item: 'Masala chai', by: 10 };
const list = () => (you ? [you, ...CUSTOMERS] : CUSTOMERS);
const inGroup = (g) => list().filter(GROUPS[g].test);

/* ---------- Customer's phone ---------- */
const main = $('#main'), msgs = $('#msgs'), need = $('#need');
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const first = () => you.name.split(/\s+/)[0];
const alertOwner = () => { if (document.body.dataset.view === 'customer') $('#badge').hidden = false; };
const button = (label, fn, cls = 'btn') => el('button', { type: 'button', className: cls, textContent: label, onclick: fn });
const field = (label, input) => el('label', { className: 'field' }, el('span', { textContent: label }), input);
const options = (list, blank) => [...(blank ? [el('option', { value: '', textContent: blank })] : []), ...list.map((o) => el('option', { textContent: o }))];
const lower = (t) => t[0].toLowerCase() + t.slice(1);
const show = (n) => { if ($('#phone').scrollHeight > 0) n.scrollIntoView({ block: 'nearest' }); };

function phone(text) { // a 10-digit Indian mobile number, with or without +91 or 0 in front
  const d = text.replace(/\D/g, '').replace(/^(0|91)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? `${d.slice(0, 5)} ${d.slice(5)}` : '';
}

function drawForm() {
  const name = el('input', { name: 'name', autocomplete: 'name', maxLength: 40, required: true });
  const tel = el('input', { name: 'tel', type: 'tel', inputMode: 'tel', autocomplete: 'tel', maxLength: 16, required: true, placeholder: '10-digit mobile number' });
  const d = el('select', { ariaLabel: 'Birthday, day', required: true }, ...options(Array.from({ length: 31 }, (_, i) => i + 1), 'Day'));
  const m = el('select', { ariaLabel: 'Birthday, month', required: true }, ...options(MONTHS, 'Month'));
  const ok = el('input', { type: 'checkbox' });
  const error = el('p', { className: 'error', role: 'alert' });
  const wrong = (input, text) => { error.textContent = text; input.setAttribute('aria-invalid', 'true'); input.focus(); };
  main.replaceChildren(el('h3', { textContent: `Get ${OFF}% off your next visit` }), el('form', { noValidate: true, oninput: (e) => { e.target.removeAttribute('aria-invalid'); error.textContent = ''; }, onsubmit: (e) => {
    e.preventDefault();
    if (!name.value.trim()) return wrong(name, 'Please enter your name.');
    const number = phone(tel.value); if (!number) return wrong(tel, 'Please enter a 10-digit mobile number.');
    if (!d.value || !m.value) return wrong(d.value ? m : d, 'Please choose the day and month of your birthday.');
    if (+d.value > new Date(2024, MONTHS.indexOf(m.value) + 1, 0).getDate()) return wrong(d, `${m.value} doesn't have ${d.value} days.`);
    you = { you: true, name: name.value.trim().replace(/\s+/g, ' '), tel: number, bday: `${d.value} ${m.value}`, ok: ok.checked, joined: 0, last: 0, visits: 1, spend: 0, fav: '', off: 'Ready to use' };
    drawCoupon(); drawNeed(); skipAhead(); alertOwner(); draw(); $('#phone').focus({ preventScroll: true }); if (innerWidth <= 900) scrollTo(0, 0);
    toast(`${you.name} is now on your customer list`);
  } }, field('Name', name), field('Phone number', tel), el('fieldset', {}, el('legend', { textContent: 'Birthday' }), d, m),
  el('label', { className: 'tick' }, ok, el('span', { textContent: `Send me offers on WhatsApp, 3 a month at most. I can stop any time.` })), error,
  el('button', { className: 'btn', textContent: `Get my ${OFF}% off` }), el('p', { className: 'small', textContent: 'Demo: your details stay on this device.' })));
}

function drawCoupon() {
  const used = you.off === 'Used';
  main.replaceChildren(el('div', { className: 'coupon' + (used ? ' used' : '') }, el('p', { textContent: used ? `Thanks for coming back, ${first()}` : `This is yours, ${first()}` }), el('b', { textContent: `${OFF}% off` }), el('p', { textContent: used ? 'Used on your last visit' : 'your next visit' }), el('hr'), el('p', { textContent: used ? 'Look out for our next offer.' : `Show this when you pay. It's saved to ${you.tel}.` })));
}

/* What arrives on their WhatsApp later */
function message(text, isOffer) {
  if (!msgs.children.length) msgs.append(el('h4', { textContent: 'On their WhatsApp' }));
  const b = el('div', { className: 'b' }, el('b', { textContent: cafe }), text);
  if (isOffer) { offered = true; b.append(el('small', {}, el('button', { type: 'button', className: 'stop', textContent: 'Stop offers', onclick: () => { you.ok = false; msgs.querySelectorAll('.stop').forEach((x) => { x.disabled = true; x.textContent = 'Offers stopped'; }); draw(); } }))); }
  msgs.append(b); show(b);
}
function noMessage() { const n = el('p', { className: 'small', textContent: "No message was sent, because this customer didn't agree to offers." }); msgs.append(n); show(n); }

/* Things a customer can ask for: these become leads for the owner */
function toOwner(kind, text) { asks.unshift({ from: you.name, tel: you.tel, text, kind, mine: true }); alertOwner(); draw(); }
function drawNeed(open, sent) {
  const days = ['Today', 'Tomorrow', 'This Saturday', 'This Sunday', 'Next week'], times = ['10 am', '12 pm', '1 pm', '3 pm', '5 pm', '7 pm', '8 pm', '9 pm'];
  const pick = (list, val) => { const s = el('select', {}, ...options(list)); s.value = val; return s; };
  const back = button('Cancel', () => { drawNeed(); need.querySelector('button').focus(); }, 'btn alt');
  const form = (title, fields, read, kind) => { const f = el('form', { onsubmit: (e) => { e.preventDefault(); const t = read(); if (!t) return; toOwner(kind, t); drawNeed('', true); } }, el('h4', { textContent: title }), ...fields, el('div', { className: 'row' }, el('button', { className: 'btn', textContent: 'Send to the cafe' }), back)); need.replaceChildren(f); f.querySelector('select,textarea,input').focus(); show(f); };
  if (open === 'table') { const n = pick([1, 2, 3, 4, 5, 6, 7, 8], '2'), d = pick(days, 'Today'), t = pick(times, '7 pm'); return form('Book a table', [field('People', n), field('Day', d), field('Time', t)], () => `${n.value} ${n.value === '1' ? 'person' : 'people'}, ${lower(d.value)}, ${t.value}`, 'table'); }
  if (open === 'party') { const n = el('input', { type: 'number', min: 9, max: 500, required: true, inputMode: 'numeric', value: 20 }), d = pick(days, 'This Saturday'), t = pick(times, '7 pm'); return form('Plan a party', [field('People', n), field('Day', d), field('Time', t)], () => `${n.value} people, ${lower(d.value)}, ${t.value}`, 'party'); }
  if (open === 'message') { const x = el('textarea', { maxLength: 300, required: true, rows: 3 }); return form('Message the owner', [field('Your message', x)], () => x.value.trim(), 'message'); }
  need.replaceChildren(el('h4', { textContent: sent ? "Sent. We'll reply on WhatsApp." : 'Need anything else?' }), el('div', { className: 'asksfor' }, button('Book a table', () => drawNeed('table'), 'pill'), button('Plan a party', () => drawNeed('party'), 'pill'), button('Message the owner', () => drawNeed('message'), 'pill')),
    el('details', { className: 'food' }, el('summary', { textContent: 'See the menu' }), el('dl', {}, ...MENU.flatMap((m) => [el('dt', { textContent: m.name }), el('dd', { textContent: rs(m.price) })]))));
}

/* Skip ahead: things that would take weeks in real life */
function skipAhead() {
  $('#skip').replaceChildren('Now make something happen:', el('div', {}, button('They come back', visit, ''), button('30 days later', away, ''), button('Birthday', birthday, '')));
}
function visit() {
  const deal = you.off !== 'Used';
  you.visits++; you.last = 0; you.fav = 'Cappuccino'; you.spend += MENU[0].price * (deal ? 1 - OFF / 100 : 1); you.off = 'Used'; drawCoupon();
  toast(offered ? 'Counted: they came back after your offer' : deal ? `Counted: they came back and used the ${OFF}% off` : 'Visit counted'); offered = false;
  alertOwner(); draw(); show(main);
}
function away() {
  you.last += 30; you.joined += 30;
  if (you.ok) message(GROUPS.away.offer.replace('{name}', first()), true); else noMessage();
  alertOwner(); draw();
}
function birthday() { if (you.ok) message(`Happy birthday, ${first()}! Your dessert is on us this week.`, true); else noMessage(); }

/* ---------- Owner's screen ---------- */
const panel = $('#panel');
const day = (n) => (n === 0 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`);
const quiet = BILLS.slice(1, -1).map((b, i) => [i + 1, b[1] + BILLS[i + 2][1]]).filter(([i]) => i < BILLS.length - 2).sort((a, b) => a[1] - b[1])[0][0];
const hour = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
const quietText = `${(BILLS[quiet][0] % 12) || 12} to ${hour(BILLS[quiet + 1][0] + 1)}`;

function drawWeek() {
  const fresh = inGroup('new').length, back = list().filter((p) => p.last <= 7 && p.visits > 1).length, gone = inGroup('away'), can = gone.filter((p) => p.ok).length;
  const fact = (n, t) => el('li', {}, el('b', { textContent: n }), el('span', { textContent: t }));
  const KIND = { party: 'Party', table: 'Table', message: 'Message' }, order = [...asks].sort((a, b) => (b.kind === 'party') - (a.kind === 'party'));
  const inbox = asks.length ? el('ul', { className: 'asks' }, ...order.map((a) => {
    const li = el('li', {}, el('p', {}, el('span', { className: 'kind ' + a.kind, textContent: KIND[a.kind] }), el('b', { textContent: a.from }), a.tel ? el('span', { className: 'soft', textContent: ' ' + a.tel }) : null), el('p', { textContent: a.text }));
    const done = (msg) => { asks = asks.filter((x) => x !== a); if (a.mine) { message(msg); toast(`Sent to ${a.from} on WhatsApp`); } else toast(`Sent to ${a.from}`); draw(); panel.focus({ preventScroll: true }); };
    if (a.kind !== 'message') li.append(el('div', { className: 'row' }, button('Confirm', () => done(`Confirmed: ${a.text}. See you then!`)), button("We're full", () => done("Sorry, we're full then. Could you try another time?"), 'btn alt')));
    else { const i = el('input', { placeholder: 'Write a reply', maxLength: 200, ariaLabel: `Reply to ${a.from}`, value: a.draft || '', oninput: () => { a.draft = i.value; } }); li.append(el('form', { onsubmit: (e) => { e.preventDefault(); if (i.value.trim()) done(i.value.trim()); else i.focus(); } }, i, el('button', { className: 'btn', textContent: 'Send' }))); }
    return li;
  })) : el('p', { className: 'soft', textContent: 'Nothing is waiting for you.' });
  const max = Math.max(...BILLS.map((b) => b[1])), read = el('p', { className: 'soft', ariaLive: 'polite', textContent: 'Tap a bar to see the number.' });
  const bars = el('div', { className: 'hours' }, ...BILLS.map(([h, n], i) => { const b = el('button', { type: 'button', className: i === quiet || i === quiet + 1 ? 'quiet' : '', ariaLabel: `${hour(h)}: ${n} bills` }, el('i', { style: `--n:${n / max}` }), el('span', { textContent: h % 12 || 12 })); const show = () => { bars.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); read.textContent = `${hour(h)} to ${hour(h + 1)}: ${n} bills on a usual weekday`; }; b.onclick = b.onmouseenter = b.onfocus = show; return b; }));
  const out = [el('h3', { textContent: asks.length ? `Leads and messages (${asks.length})` : 'Leads and messages' }), inbox, el('h3', { textContent: 'Your week' }),
    el('ul', { className: 'facts' }, fact(fresh, 'joined your list'), fact(back, 'customers came back'), fact(gone.length, "haven't been in for 30 days")),
    el('div', { className: 'do' }, el('p', {}, el('b', { textContent: 'Do one thing this week' }), `Send a "we miss you" offer to the ${people(can)} who agreed to get offers.`),
      el('button', { className: 'btn', type: 'button', textContent: 'See the offer', onclick: () => { group = 'away'; sent = draft = null; go('people'); } })),
    el('h3', { textContent: `Your quiet time is ${quietText}` }), el('p', { textContent: 'Send regulars 10% off for these two hours.' }), bars, el('div', { className: 'key soft' }, el('i'), 'Quietest two hours'), read,
    el('p', { className: 'soft', style: 'margin-top:26px', textContent: 'You would get this report on WhatsApp every Monday.' })];
  return out;
}

function drawPeople() {
  const who = inGroup(group).sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || a.last - b.last), can = who.filter((p) => p.ok), no = who.length - can.length;
  const chips = el('div', { className: 'chips', role: 'group', ariaLabel: 'Customer groups' }, ...Object.entries(GROUPS).map(([k, g]) => {
    const b = el('button', { type: 'button', textContent: `${g.label} ${inGroup(k).length}`, onclick: () => { group = k; sent = draft = null; draw(); panel.querySelector('.chips [aria-pressed=true]').focus(); } });
    b.setAttribute('aria-pressed', k === group); return b;
  }));
  const text = el('textarea', { id: 'offer', value: draft ?? GROUPS[group].offer, maxLength: 300, oninput: () => { draft = text.value; } });
  const offer = sent ? el('div', { className: 'offer' }, el('b', { textContent: `Sent to ${people(sent.n)}` }), el('p', { textContent: sent.week ? `7 days later: ${sent.back} of ${sent.n} came back. This number is made up for the demo.` : 'Everyone who comes back gets counted, so you can see if the offer was worth it.' }),
    sent.week ? el('button', { type: 'button', className: 'btn alt', textContent: 'Write another offer', onclick: () => { sent = draft = null; draw(); } }) : el('button', { type: 'button', className: 'btn', textContent: 'Skip ahead 7 days', onclick: () => { sent.week = true; draw(); } }))
    : el('div', { className: 'offer' }, el('label', { htmlFor: 'offer', textContent: 'Send this group an offer' }), text,
      el('p', { textContent: `${people(can.length)} will get it, for about ${rs(can.length * OFFER_COST)} in WhatsApp charges.` + (no ? ` ${no === 1 ? "1 person didn't agree to offers, so they won't." : `${no} people didn't agree to offers, so they won't.`}` : '') }),
      el('p', { className: 'soft', textContent: 'WhatsApp has to approve the wording before the first send.' }),
      el('button', { type: 'button', className: 'btn', disabled: !can.length, textContent: `Send to ${people(can.length)}`, onclick: () => {
        const words = text.value.trim(); if (!words) { text.focus(); return; }
        if (you && can.includes(you)) { message(words.replaceAll('{name}', first()), true); toast("It's on the customer's phone too"); }
        sent = { n: can.length, back: Math.max(1, Math.round(can.length * 0.25)) }; draw(); panel.focus({ preventScroll: true });
      } }));
  return [chips, offer, el('ul', { className: 'people' }, ...who.map((p) => el('li', { className: p.you ? 'you' : '' }, el('details', {}, el('summary', {}, el('b', { textContent: p.name }), el('span', { className: 'soft fav', textContent: p.fav || 'No order yet' }), el('span', { className: 'soft r', textContent: day(p.last) })),
    el('dl', {}, ...[['Phone', p.tel || 'Hidden in this demo'], ['Visits', p.visits], ['Spent', rs(p.spend)], ['Usual order', p.fav || 'None yet'], ['Birthday', p.bday || 'Not given'], ['Joined', day(p.joined)], [`${OFF}% off`, p.off], ['Offers', p.ok ? 'Agreed' : "Didn't agree"]].flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]))))))];
}

const mid = (a) => { const s = [...a].sort((x, y) => x - y); return (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const midSold = mid(MENU.map((m) => m.sold)), midGain = mid(MENU.map((m) => m.price - m.cost));
const advice = (m) => { const pop = m.sold >= midSold, good = m.price - m.cost >= midGain; return pop ? (good ? 'Keep as it is' : 'Raise the price a little') : good ? 'Promote it' : 'Change or remove'; };

function drawMenu() {
  const rows = MENU.map((m) => ({ ...m, gain: m.price - m.cost, total: (m.price - m.cost) * m.sold })).sort((a, b) => b.total - a.total), top = rows[0].total, all = rows.reduce((s, r) => s + r.total, 0);
  const tr = (r) => el('tr', {}, el('td', { textContent: r.name }), el('td', { className: 'opt', textContent: r.sold }), el('td', { className: 'opt', textContent: rs(r.gain) }), el('td', {}, rs(r.total), el('span', { className: 'bar', style: `width:${(r.total / top) * 100}%` })), el('td', { textContent: advice(r) }));
  const head = el('tr', {}, ...[['Item'], ['Sold', 'opt'], ['Profit each', 'opt'], ['Profit last month'], ['What to do']].map(([t, c = '']) => el('th', { scope: 'col', textContent: t, className: c })));
  const out = el('output'), work = () => { const m = MENU.find((x) => x.name === raise.item); out.textContent = `${rs(m.sold * raise.by)} more profit a month`; };
  const pick = (label, opts, val, fn) => { const s = el('select', { ariaLabel: label, onchange: () => { fn(s.value); work(); } }, ...opts.map(([v, t]) => el('option', { value: v, textContent: t, selected: String(v) === String(val) }))); return s; };
  const try_ = el('div', { className: 'tip' }, el('p', {}, 'Raise ', pick('Item', MENU.map((m) => [m.name, m.name]), raise.item, (v) => { raise.item = v; }), ' by ', pick('Amount', [5, 10, 20].map((n) => [n, rs(n)]), raise.by, (v) => { raise.by = +v; })), el('p', {}, out, ', if you sell the same number.')); work();
  return [el('h3', { textContent: `Your menu made ${rs(all)} profit last month` }), el('p', { className: 'soft', style: 'margin-bottom:18px', textContent: 'Before rent, staff and other bills. Item costs come from you.' }),
    el('div', { className: 'tablewrap' }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...rows.map(tr)))),
    el('h3', { textContent: 'Try a small price change' }), try_,
    el('h3', { textContent: 'Often bought together' }), el('p', { textContent: `${PAIR.together} of ${PAIR.of} people who bought a ${PAIR.a} also had a ${PAIR.b}. Sell them together for ${rs(PAIR.combo)} instead of ${rs(PAIR.apart)}, and offer it when someone orders just one.` })];
}

function draw() {
  document.querySelectorAll('.tabs [role=tab]').forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on) panel.setAttribute('aria-labelledby', b.id); });
  panel.replaceChildren(...{ week: drawWeek, people: drawPeople, menu: drawMenu }[tab]());
}
function go(to) { tab = to; draw(); }
document.querySelectorAll('.tabs [role=tab]').forEach((b, i, all) => {
  b.onclick = () => go(b.dataset.tab);
  b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = all[(i + d + all.length) % all.length]; go(n.dataset.tab); n.focus(); } };
});
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => {
  document.body.dataset.view = b.dataset.go; scrollTo(0, 0);
  document.querySelectorAll('[data-go]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  if (b.dataset.go === 'owner') $('#badge').hidden = true;
}; });
let gone; function toast(t) { const n = $('#toast'); n.textContent = t; n.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => n.classList.remove('on'), 2600); }

drawForm();
draw();
