'use strict';
/* Nexus Console demo. Everything here is simulated in the browser: no real systems, no network calls. */

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Number(n).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = (n) => '$' + Math.round(n).toLocaleString('en-CA');
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const pad = (n) => String(n).padStart(2, '0');
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const clock = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24);
const initials = (s) => s.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const ICONS = {
  team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
  screens: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  queue: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  rules: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5-2.8L3 15a1.6 1.6 0 0 1 2.6-1.8L8 15"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  skip: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
function paintIcons(root = document) { $$('[data-icon]', root).forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); }); }

// ---------- sample data (all fictional) ----------
const PRODUCTS = [
  ['PAP-1020', 'Paper towel, 12-pack', 18.40], ['CUP-0450', 'Coffee cups 12 oz, case 500', 42.75],
  ['GLV-3300', 'Nitrile gloves L, box 100', 9.90], ['BAG-7710', 'Kraft bags #8, bundle 500', 31.20],
  ['CLN-2205', 'Floor cleaner 4 L', 14.60], ['LID-0451', 'Cup lids 12 oz, case 1000', 27.30],
  ['NAP-1180', 'Dinner napkins, case 3000', 36.80], ['FOIL-900', 'Foil roll 18 in x 500 ft', 48.10],
];
const CUSTOMERS = [
  ['North Bay Grocers', 15000, 'Dana'], ['Lakeview Foods', 12000, 'Marc'], ['Huron Hardware Supply', 8000, 'Priya'],
  ['Kawartha Cafés', 5000, 'Leah'], ['Georgian Bay Deli', 6000, 'Tom'],
];
const SUPPLIERS = ['Great Lakes Packaging', 'Algonquin Paper Co.', 'Trent Valley Janitorial', 'Simcoe Foodservice Supply'];
const STOCK = Object.fromEntries(PRODUCTS.map((p) => [p[0], rnd(10, 160)]));
const seq = { so: 10480, po: 7310, adj: 330 };
const COLORS = ['#0f766e', '#7c3aed', '#db2777', '#ea580c', '#2563eb', '#0891b2', '#65a30d', '#c026d3'];
const NAMES = ['Nina', 'Theo', 'Maya', 'Owen', 'Priya', 'Leo', 'Sofia', 'Ethan', 'Zara', 'Kai'];

// ---------- work item generators ----------
function makeOrder() {
  const [cust, credit, first] = pick(CUSTOMERS);
  const big = Math.random() < 0.3;
  const lines = shuffle(PRODUCTS).slice(0, rnd(2, 3)).map(([sku, d, price]) => {
    const q = big ? rnd(60, 140) : rnd(4, 36);
    return { sku, d, price, q };
  });
  const sub = lines.reduce((s, l) => s + l.q * l.price, 0);
  const total = sub * 1.13;
  const po = String(rnd(55000, 59999));
  const ship = isoDate(addDays(rnd(2, 6)));
  const so = 'SO-' + seq.so++;
  const back = lines.filter((l) => l.q > STOCK[l.sku]);
  return {
    title: `PO ${po} from ${cust}`, short: `Order PO ${po} · ${cust}`,
    app: 'ERP · New sales order', formTitle: 'New sales order',
    left: {
      label: 'Email · PDF purchase order', heading: `Purchase Order ${po}`,
      meta: [['From', `purchasing@${slug(cust)}.example`], ['Ship by', ship], ['Ship to', `${cust}, Ontario`]],
      cols: ['SKU', 'Description', 'Qty'], rows: lines.map((l) => [l.sku, l.d, l.q]),
      foot: 'Please confirm by email.',
    },
    fields: [{ key: 'cust', label: 'Customer', target: cust }, { key: 'po', label: 'Customer PO #', target: po }, { key: 'ship', label: 'Ship date', target: ship }],
    cols: ['SKU', 'Qty', 'Description', 'Unit price', 'Line total'],
    rows: lines.map((l) => ({ cells: [l.sku, String(l.q)], auto: [l.d, money(l.price), money(l.q * l.price)] })),
    buttons: [
      { label: 'Check stock', result: back.length ? { text: `Backorder: ${back.map((l) => `${l.q - STOCK[l.sku]} × ${l.sku}`).join(', ')}`, warn: true } : { text: 'All items in stock' } },
      {
        label: 'Save order', result: { text: `Saved as ${so} · total ${money(total)} incl. HST` },
        gate: total > credit ? { kind: 'always', title: `Order of ${money(total)} is over ${cust}'s credit limit (${money0(credit)})`, detail: 'Approve to save the order anyway, or reject to hold it for the sales manager.', amount: total } : null,
      },
      { label: 'Send confirmation', result: { text: `Confirmation emailed to purchasing@${slug(cust)}.example` } },
    ],
    summary: `${so} saved and confirmed (${money(total)})`,
    explain: `I matched ${cust} by the sender's email domain, used the current price list, and took the ship date straight from the PO.${total > credit ? ' The total is over their credit limit, so I asked you first.' : ''}`,
  };
}

function makeAP() {
  const sup = pick(SUPPLIERS);
  const lines = shuffle(PRODUCTS).slice(0, rnd(2, 3)).map(([sku, d, price]) => ({ sku, d, cost: +(price * 0.62).toFixed(2), q: rnd(20, 300) }));
  const mis = Math.random() < 0.35 ? rnd(0, lines.length - 1) : -1;
  const billed = lines.map((l, i) => (i === mis ? +(l.cost + 0.42).toFixed(2) : l.cost));
  const sub = lines.reduce((s, l, i) => s + l.q * billed[i], 0);
  const inv = 'INV-' + rnd(10000, 99999);
  const po = 'PO-' + rnd(4100, 4999);
  const idate = isoDate(addDays(-rnd(1, 6)));
  const diff = mis >= 0 ? lines[mis].q * 0.42 : 0;
  const run = Math.random() < 0.45;
  const runAmt = rnd(6200, 16800) + rnd(0, 99) / 100;
  const buttons = [
    { label: 'Match to PO + receipt', result: mis >= 0 ? { text: `Price difference on ${lines[mis].sku}: billed ${money(billed[mis])}, PO says ${money(lines[mis].cost)} (${money(diff)} total)`, warn: true } : { text: 'All lines match the PO and the receiving record' } },
    {
      label: 'Post bill', result: { text: `Bill posted · ${money(sub * 1.13)} due ${isoDate(addDays(30))}` },
      gate: mis >= 0 ? { kind: 'always', title: `${sup} billed ${money(diff)} more than the PO on ${inv}`, detail: 'Approve to post the bill as billed, or reject to hold it and dispute with the supplier.', amount: diff } : null,
    },
  ];
  if (run) buttons.push({ label: 'Add to Friday payment run', result: { text: `Payment run scheduled: ${money(runAmt)} by EFT on Friday` }, gate: { kind: 'amount', title: `Friday payment run of ${money(runAmt)}`, detail: `Pay ${rnd(6, 14)} approved bills by EFT, including ${inv} from ${sup}.`, amount: runAmt } });
  return {
    title: `${inv} from ${sup}`, short: `Invoice ${inv} · ${sup}`,
    app: 'ERP · Vendor bill', formTitle: 'Enter vendor bill',
    left: {
      label: 'Email · supplier invoice (PDF)', heading: `Invoice ${inv}`,
      meta: [['Supplier', sup], ['Invoice date', idate], ['Your PO', po]],
      cols: ['SKU', 'Qty', 'Unit', 'Amount'], rows: lines.map((l, i) => [l.sku, l.q, money(billed[i]), money(l.q * billed[i])]),
      foot: `Subtotal ${money(sub)} · HST 13% ${money(sub * 0.13)} · Total ${money(sub * 1.13)}`,
    },
    fields: [{ key: 'ven', label: 'Vendor', target: sup }, { key: 'inv', label: 'Invoice #', target: inv }, { key: 'po', label: 'PO #', target: po }, { key: 'date', label: 'Invoice date', target: idate }],
    cols: ['SKU', 'Billed qty', 'Received', 'PO unit cost', 'Match'],
    rows: lines.map((l, i) => ({ cells: [l.sku, String(l.q)], auto: [String(l.q), money(l.cost), i === mis ? '✗ price' : '✓'] })),
    buttons,
    summary: `${inv} posted (${money(sub * 1.13)})`,
    explain: mis >= 0 ? `I matched every line to ${po} and its receiving record. One price is higher than the PO, so I asked you before posting.` : `Every line matched ${po} and what the warehouse received, so the bill was safe to post.`,
  };
}

function makeService() {
  const [cust, , first] = pick(CUSTOMERS);
  const po = String(rnd(52000, 54999));
  const so = 'SO-' + rnd(10300, 10470);
  const shipped = Math.random() < 0.7;
  const trk = `${rnd(1000, 9999)} ${rnd(1000, 9999)} ${rnd(1000, 9999)}`;
  const reply = shipped
    ? `Hi ${first}, thanks for checking in. Order ${so} (your PO ${po}) shipped on Tuesday. Tracking number: ${trk}. It should arrive within 2 business days. Maple Ridge Distribution`
    : `Hi ${first}, thanks for checking in. Order ${so} (your PO ${po}) is packed and leaves our warehouse tomorrow morning. I will send the tracking number as soon as it ships. Maple Ridge Distribution`;
  return {
    title: `"Where is my order?" from ${cust}`, short: `Order question · ${cust}`,
    app: 'Helpdesk · Reply', formTitle: 'Reply to customer',
    left: {
      label: 'Email · support inbox', heading: `Where is my order? (PO ${po})`,
      meta: [['From', `${first.toLowerCase()}@${slug(cust)}.example`], ['Received', `Today ${clock()}`]],
      text: `Hi, we placed PO ${po} last week and have not received it yet. Can you check where it is? Thanks, ${first}`,
    },
    fields: [{ key: 'cust', label: 'Customer', target: cust }, { key: 'so', label: 'Order found', target: so }, { key: 'reply', label: 'Reply', target: reply, area: true, wide: true }],
    cols: [], rows: [],
    buttons: [
      { label: 'Look up order', result: shipped ? { text: `${so}: shipped Tuesday, tracking ${trk}` } : { text: `${so}: packed, ships tomorrow`, warn: true } },
      { label: 'Send reply', result: { text: `Reply sent to ${first}` } },
    ],
    plan: ['f:cust', 'f:so', 'b:0', 'f:reply', 'b:1'],
    summary: `Answered ${cust} about ${so}`,
    explain: `I found ${so} from their PO number and told them exactly what the ERP shows. I never promise a date the system does not show.`,
  };
}

function makeBuyer() {
  const sup = pick(SUPPLIERS);
  const lines = shuffle(PRODUCTS).slice(0, rnd(2, 3)).map(([sku, d, price]) => { const on = rnd(2, 15); const max = rnd(80, 220); return { sku, d, cost: +(price * 0.62).toFixed(2), on, min: 20, q: max - on }; });
  const total = lines.reduce((s, l) => s + l.q * l.cost, 0);
  const po = 'PO-' + seq.po++;
  return {
    title: `Reorder ${lines.length} low-stock items from ${sup}`, short: `Reorder · ${sup}`,
    app: 'ERP · Purchase order', formTitle: 'New purchase order',
    left: { label: 'Report · low stock today', heading: 'Items below minimum', meta: [['Warehouse', 'Mississauga'], ['Run at', `Today ${clock()}`]], cols: ['SKU', 'On hand', 'Min', 'Max'], rows: lines.map((l) => [l.sku, l.on, l.min, l.on + l.q]) },
    fields: [{ key: 'sup', label: 'Supplier', target: sup }, { key: 'date', label: 'Deliver by', target: isoDate(addDays(rnd(3, 7))) }],
    cols: ['SKU', 'Order qty', 'Unit cost', 'Line total'],
    rows: lines.map((l) => ({ cells: [l.sku, String(l.q)], auto: [money(l.cost), money(l.q * l.cost)] })),
    buttons: [
      { label: 'Create PO', result: { text: `Created ${po} · ${money(total)}` }, gate: { kind: 'amount', title: `Purchase order of ${money(total)} to ${sup}`, detail: `Reorder ${lines.length} items up to their maximum stock level.`, amount: total } },
      { label: 'Email PO to supplier', result: { text: `Sent to orders@${slug(sup)}.example` } },
    ],
    summary: `${po} sent to ${sup} (${money(total)})`,
    explain: `These items fell below their minimum. I ordered up to the maximum level from the preferred supplier.`,
  };
}

function makeInventory() {
  const lines = shuffle(PRODUCTS).slice(0, 3).map(([sku, d, price]) => { const sys = rnd(30, 180); const diff = Math.random() < 0.5 ? rnd(-9, 3) : 0; return { sku, d, price, sys, count: sys + diff, diff }; });
  const value = lines.reduce((s, l) => s + Math.abs(l.diff) * l.price * 0.62, 0);
  const recount = lines.filter((l) => Math.abs(l.diff) > 5);
  const adj = 'ADJ-' + seq.adj++;
  return {
    title: `Cycle count, aisle ${rnd(3, 18)}`, short: 'Cycle count check',
    app: 'ERP · Stock count', formTitle: 'Stock count entry',
    left: { label: 'Warehouse count sheet', heading: 'Counted this morning', meta: [['Counter', 'Night shift'], ['Location', `Aisle ${rnd(3, 18)}`]], cols: ['SKU', 'Description', 'Counted'], rows: lines.map((l) => [l.sku, l.d, l.count]) },
    fields: [{ key: 'ref', label: 'Count reference', target: adj }],
    cols: ['SKU', 'Counted', 'System qty', 'Difference'],
    rows: lines.map((l) => ({ cells: [l.sku, String(l.count)], auto: [String(l.sys), l.diff === 0 ? '0' : (l.diff > 0 ? '+' : '') + l.diff] })),
    buttons: [
      { label: 'Recount check', result: recount.length ? { text: `Recount requested for ${recount.map((l) => l.sku).join(', ')} (difference over 5)`, warn: true } : { text: 'No recount needed' } },
      { label: 'Post adjustment', result: { text: value > 0 ? `${adj} posted · stock value change ${money(value)}` : `${adj} posted · no differences` }, gate: value > 0 ? { kind: 'amount', title: `Stock adjustment worth ${money(value)}`, detail: 'Write the counted quantities into the system.', amount: value } : null },
    ],
    summary: `${adj} done${value > 0 ? ` (${money(value)} adjusted)` : ''}`,
    explain: 'I compared the count sheet with the system and asked for a recount on any difference over 5 units before adjusting.',
  };
}

const ROLES = {
  order: { title: 'Order Entry', dept: 'Sales & Orders', minutes: 7, unit: 'orders', make: makeOrder, defLimit: 5000,
    rules: ['Match customers by their email domain', 'Use the current price list; never change prices', "Ask before saving orders over the customer's credit limit", 'Send an order confirmation after saving'] },
  ap: { title: 'Accounts Payable', dept: 'Finance', minutes: 6, unit: 'invoices', make: makeAP, defLimit: 10000,
    rules: ['Match every invoice to its PO and receiving record', 'Ask before posting a bill that does not match', 'Never pay a new supplier without asking', 'Ask before payment runs over the approval limit'] },
  service: { title: 'Customer Service', dept: 'Sales & Orders', minutes: 5, unit: 'emails', make: makeService, defLimit: 0,
    rules: ['Answer in a short, friendly tone', 'Hand angry or complex emails to a person', 'Never promise a date the ERP does not show'] },
  buyer: { title: 'Purchasing', dept: 'Operations', minutes: 8, unit: 'purchase orders', make: makeBuyer, defLimit: 3000,
    rules: ['Order from the preferred supplier for each item', 'Order up to the maximum stock level', 'Ask before purchase orders over the approval limit'] },
  inventory: { title: 'Inventory Control', dept: 'Operations', minutes: 6, unit: 'counts', make: makeInventory, defLimit: 250,
    rules: ['Ask for a recount on any difference over 5 units', 'Ask before adjustments worth more than the approval limit'] },
};
const DEPTS = ['Sales & Orders', 'Finance', 'Operations'];
const STATUS = { working: ['Working', 'green'], paused: ['Paused', 'gray'], control: ['You are in control', 'blue'], approval: ['Needs approval', 'amber'] };

// ---------- state ----------
const state = { bots: [], approvals: [], view: 'team', focus: null, pausedAll: false, voice: true, answered: 0, nextId: 1 };
const botById = (id) => state.bots.find((b) => b.id === id);

function createBot({ name, role, program, source, limit, hours }) {
  const R = ROLES[role];
  const bot = {
    id: 'b' + state.nextId++, name, role, program, source, hours: hours || 'Business hours (8 to 5)',
    limit: limit ?? R.defLimit, color: COLORS[(state.bots.length) % COLORS.length],
    status: state.pausedAll ? 'paused' : 'working', rules: R.rules.map((t) => ({ t, on: true })),
    upcoming: [R.make(), R.make(), R.make()], done: [], log: [], chat: [], stats: { done: 0, held: 0, corrections: 0, minutes: 0 },
    item: null, f: null, steps: [], si: 0, cursor: null, dirty: true, corrected: new Set(),
  };
  state.bots.push(bot);
  loadNext(bot);
  log(bot, `${name} started work`);
  return bot;
}

function loadNext(bot) {
  const R = ROLES[bot.role];
  bot.item = bot.upcoming.shift() || R.make();
  while (bot.upcoming.length < 3) bot.upcoming.push(R.make());
  const it = bot.item;
  bot.f = { values: {}, cells: it.rows.map((r) => r.cells.map(() => '')), auto: it.rows.map(() => false), pressed: [], status: [] };
  bot.steps = buildSteps(it);
  bot.si = 0; bot.cursor = null; bot.dirty = true; bot.corrected = new Set();
}

function buildSteps(it) {
  const plan = it.plan || [...it.fields.map((f) => 'f:' + f.key), ...it.rows.map((_, i) => 'r:' + i), ...it.buttons.map((_, i) => 'b:' + i)];
  const s = [{ t: 'wait', n: 14 }];
  for (const p of plan) {
    const [k, a] = p.split(':');
    if (k === 'f') { const fd = it.fields.find((x) => x.key === a); s.push({ t: 'move', target: 'f:' + a, n: 7 }, { t: 'type', key: a, text: fd.target, label: fd.label }); }
    if (k === 'r') { const r = +a; it.rows[r].cells.forEach((c, ci) => s.push({ t: 'move', target: `c:${r}:${ci}`, n: 5 }, { t: 'cell', r, c: ci, text: c })); s.push({ t: 'auto', r }); }
    if (k === 'b') { s.push({ t: 'move', target: 'b:' + a, n: 9 }, { t: 'press', i: +a }, { t: 'wait', n: 12 }); }
  }
  s.push({ t: 'wait', n: 18 }, { t: 'finish' });
  return s;
}

function log(bot, text) { bot.log.unshift({ time: clock(), text }); if (bot.log.length > 60) bot.log.pop(); }

const needsApproval = (bot, g) => g && (g.kind === 'always' || g.amount > bot.limit);

// ---------- simulation ----------
function tickBot(bot) {
  const st = bot.steps[bot.si];
  if (!st) return;
  const f = bot.f;
  switch (st.t) {
    case 'wait': if (--st.n <= 0) bot.si++; break;
    case 'move': if (bot.cursor !== st.target) { bot.cursor = st.target; bot.dirty = true; } if (--st.n <= 0) bot.si++; break;
    case 'type': {
      const cur = f.values[st.key] || '';
      if (cur === st.text) { log(bot, `Entered ${st.label}: ${st.text.length > 40 ? st.text.slice(0, 40) + '…' : st.text}`); bot.si++; }
      else if (st.text.startsWith(cur)) { f.values[st.key] = st.text.slice(0, cur.length + (st.text.length > 60 ? 3 : 1)); bot.dirty = true; }
      else { log(bot, `Kept your change to ${st.label}`); bot.si++; }
      break;
    }
    case 'cell': {
      const cur = f.cells[st.r][st.c];
      if (cur === st.text) bot.si++;
      else if (st.text.startsWith(cur)) { f.cells[st.r][st.c] = st.text.slice(0, cur.length + 1); bot.dirty = true; }
      else { log(bot, `Kept your change on line ${st.r + 1}`); bot.si++; }
      break;
    }
    case 'auto': f.auto[st.r] = true; bot.dirty = true; bot.si++; break;
    case 'press': {
      const btn = bot.item.buttons[st.i];
      if (f.pressed.includes(st.i)) { bot.si++; break; }
      if (btn.gate && !st.approved) {
        if (needsApproval(bot, btn.gate)) { if (!st.asked) { st.asked = true; askApproval(bot, btn.gate, st); } return; }
        f.status.push({ text: `Under the ${money0(bot.limit)} limit, approved by rule` });
      }
      pressButton(bot, st.i, false);
      bot.si++;
      break;
    }
    case 'finish': finishItem(bot); break;
  }
}

function pressButton(bot, i, byHuman) {
  const btn = bot.item.buttons[i];
  const res = typeof btn.result === 'function' ? btn.result(bot) : btn.result;
  bot.f.pressed.push(i);
  bot.f.status.push({ text: res.text + (byHuman ? ' (by you)' : ''), warn: res.warn });
  log(bot, `${byHuman ? 'You clicked' : 'Clicked'} ${btn.label}: ${res.text}`);
  bot.dirty = true;
}

function finishItem(bot) {
  const R = ROLES[bot.role];
  bot.stats.done++; bot.stats.minutes += R.minutes;
  bot.done.unshift({ title: bot.item.title, result: bot.item.summary, time: clock() });
  log(bot, `Finished: ${bot.item.summary}`);
  loadNext(bot);
}

function holdItem(bot, reason) {
  bot.stats.held++;
  bot.done.unshift({ title: bot.item.title, result: 'Held: ' + reason, time: clock(), held: true });
  log(bot, `Held ${bot.item.short}: ${reason}`);
  state.approvals = state.approvals.filter((a) => a.botId !== bot.id);
  loadNext(bot);
  if (bot.status === 'approval') bot.status = state.pausedAll ? 'paused' : 'working';
  refreshBadges();
}

function askApproval(bot, gate, step) {
  bot.status = 'approval';
  const a = { id: 'a' + Date.now() + Math.random().toString(16).slice(2, 6), botId: bot.id, title: gate.title, detail: gate.detail, amount: gate.amount, step, time: clock(), item: bot.item.short };
  state.approvals.push(a);
  log(bot, `Asked you: ${gate.title}`);
  bot.dirty = true;
  toast(`<b>${esc(bot.name)}</b> needs your approval: ${esc(gate.title)}`, () => go('approvals'));
  refreshBadges();
  if (state.view === 'approvals') renderView();
}

function decide(id, ok) {
  const a = state.approvals.find((x) => x.id === id);
  if (!a) return;
  const bot = botById(a.botId);
  state.approvals = state.approvals.filter((x) => x.id !== id);
  state.answered++;
  if (ok) {
    a.step.approved = true;
    log(bot, `You approved: ${a.title}`);
    bot.f.status.push({ text: 'Approved by you' });
    if (bot.status === 'approval') bot.status = state.pausedAll ? 'paused' : 'working';
  } else {
    log(bot, `You rejected: ${a.title}`);
    holdItem(bot, 'rejected by you');
  }
  bot.dirty = true;
  refreshBadges();
  renderView();
}

// ---------- screen rendering ----------
function screenHTML(bot, live) {
  const it = bot.item, f = bot.f, L = it.left;
  const act = (k) => (bot.cursor === k && !live ? ' active' : '');
  const ro = live ? '' : 'readonly tabindex="-1"';
  const docTable = L.cols ? `<table><thead><tr>${L.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${L.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const fields = it.fields.map((fd) => `<label class="fld${fd.wide ? ' wide' : ''}"><span>${esc(fd.label)}</span>${fd.area
    ? `<textarea data-k="${fd.key}" data-t="f:${fd.key}" class="${act('f:' + fd.key)}" ${ro}>${esc(f.values[fd.key] || '')}</textarea>`
    : `<input data-k="${fd.key}" data-t="f:${fd.key}" class="${act('f:' + fd.key)}" value="${esc(f.values[fd.key] || '')}" ${ro}>`}</label>`).join('');
  const grid = it.rows.length ? `<table class="grid"><thead><tr>${it.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${it.rows.map((r, ri) => `<tr>${r.cells.map((_, ci) => `<td><input data-r="${ri}" data-c="${ci}" data-t="c:${ri}:${ci}" class="${act(`c:${ri}:${ci}`)}" value="${esc(f.cells[ri][ci])}" ${ro}></td>`).join('')}${r.auto.map((a) => `<td class="auto">${f.auto[ri] ? esc(a) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  const btns = it.buttons.map((b, i) => { const done = f.pressed.includes(i); return `<button type="button" data-b="${i}" data-t="b:${i}" class="${done ? 'done' : ''}${act('b:' + i)}" ${live ? '' : 'tabindex="-1"'}>${done ? '✓ ' : ''}${esc(b.label)}</button>`; }).join('');
  return `<div class="scr${live ? ' live' : ''}">
    <div class="scr-bar"><span class="dots"><i></i><i></i><i></i></span><span class="scr-app">${esc(it.app)} · ${esc(bot.program)}</span><span class="scr-who">${esc(bot.name)}'s computer</span></div>
    <div class="scr-body">
      <section class="doc"><div class="doc-label">${esc(L.label)}</div><div class="paper"><h3>${esc(L.heading)}</h3><dl>${L.meta.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${docTable}${L.text ? `<p class="doc-text">${esc(L.text)}</p>` : ''}${L.foot ? `<div class="doc-foot">${esc(L.foot)}</div>` : ''}</div></section>
      <section class="erp"><h4>${esc(it.formTitle)}</h4><div class="fields">${fields}</div>${grid}<div class="btns">${btns}</div><ul class="statuses">${f.status.map((s) => `<li class="${s.warn ? 'warn' : ''}">${esc(s.text)}</li>`).join('')}</ul></section>
    </div></div>`;
}

const CURSOR_SVG = '<svg class="cursor" viewBox="0 0 24 24"><path d="M4 2.5l6.8 18.2 2.6-7.3 7.3-2.6z"/></svg>';
function hostHTML(bot) { return `<div class="scr-host" data-host="${bot.id}"><div class="scr-inner"></div>${CURSOR_SVG}<div class="scr-flag-slot"></div></div>`; }

function paintHost(host, bot, live) {
  host.querySelector('.scr-inner').innerHTML = screenHTML(bot, live);
  const flag = host.querySelector('.scr-flag-slot');
  const s = bot.status;
  flag.innerHTML = s === 'approval' ? '<div class="scr-flag amber">Waiting for your approval</div>' : s === 'control' && !live ? '<div class="scr-flag blue">You are in control</div>' : s === 'paused' ? '<div class="scr-flag gray">Paused</div>' : '';
  placeCursor(host, bot, live);
}

function placeCursor(host, bot, live) {
  const c = host.querySelector('.cursor');
  const el = bot.cursor && host.querySelector(`[data-t="${bot.cursor}"]`);
  if (!el || live) { c.style.opacity = '0'; return; }
  let x = 0, y = 0, n = el;
  while (n && n !== host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  c.style.opacity = '1';
  c.style.transform = `translate(${x + Math.min(el.offsetWidth * 0.55, 140)}px, ${y + el.offsetHeight * 0.45}px)`;
}

const fitObserver = new ResizeObserver((entries) => {
  for (const e of entries) { const host = e.target.querySelector('.scr-host'); if (host) host.style.transform = `scale(${e.target.clientWidth / 960})`; }
});
function fit(el) { fitObserver.observe(el); const host = el.querySelector('.scr-host'); if (host) host.style.transform = `scale(${el.clientWidth / 960})`; }

// ---------- views ----------
const VIEWS = {
  team: ['Team', 'Your bots by department. Each one has its own computer.'],
  live: ['Live screens', 'Every bot, working right now. Click a screen to watch, talk or take control.'],
  queue: ['Work queue', 'What is waiting, in progress, needs you, and done today.'],
  approvals: ['Approvals', 'Bots ask you before money moves or anything unusual happens.'],
  results: ['Results', 'What your bots got done today.'],
  rules: ['Rules', 'Plain-language rules and limits for each bot. Change them here or tell the Setup bot.'],
};

function go(view) { if (location.hash !== '#' + view) location.hash = view; else setView(view); }
function setView(view) {
  if (!VIEWS[view]) view = 'team';
  state.view = view;
  $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.view === view));
  $('#viewTitle').textContent = VIEWS[view][0];
  $('#viewSub').textContent = VIEWS[view][1];
  renderView();
}

function avatar(bot, cls = '') { return `<div class="av ${cls}" style="background:${bot.color}">${esc(initials(bot.name))}</div>`; }
function chip(bot) { const [t, c] = STATUS[bot.status]; return `<span class="chip ${c}">${t}</span>`; }
function nowText(bot) {
  if (bot.status === 'approval') return `Waiting for you on ${bot.item.short}`;
  if (bot.status === 'control') return `You have control · ${bot.item.short}`;
  return `${bot.status === 'paused' ? 'Paused on' : 'Now:'} ${bot.item.short}`;
}
const hrs = (m) => (m / 60).toFixed(1);

function renderView() {
  const v = $('#view');
  const view = state.view;
  if (view === 'team') v.innerHTML = viewTeam();
  if (view === 'live') { v.innerHTML = viewLive(); $$('.tile', v).forEach((t) => { const bot = botById(t.dataset.bot); const fitEl = $('.screen-fit', t); fit(fitEl); paintHost($('.scr-host', t), bot, false); }); }
  if (view === 'queue') v.innerHTML = viewQueue();
  if (view === 'approvals') v.innerHTML = viewApprovals();
  if (view === 'results') v.innerHTML = viewResults();
  if (view === 'rules') v.innerHTML = viewRules();
  paintIcons(v);
}

function botCard(b) {
  return `<article class="card bot-card"><div class="row">${avatar(b)}<div class="grow"><b>${esc(b.name)}</b><small>${esc(ROLES[b.role].title)} bot · ${esc(b.program)}</small></div>${chip(b)}</div>
    <div class="bot-now">${esc(nowText(b))}</div>
    <div class="bot-stats"><span><b>${b.stats.done}</b> ${ROLES[b.role].unit} today</span><span><b>${hrs(b.stats.minutes)} h</b> saved</span></div>
    <div class="bot-actions"><button class="btn sm" data-open="${b.id}"><span class="ic" data-icon="eye"></span>Watch screen</button><button class="btn sm ghost" data-goto="rules">Rules</button></div></article>`;
}

function viewTeam() {
  return `<div class="org"><div class="card owner"><div class="av" style="background:#334155">You</div><div><b>You</b><small>Owner · Maple Ridge Distribution</small></div></div><div class="org-line"></div>
    <div class="depts">${DEPTS.map((d) => { const bs = state.bots.filter((b) => ROLES[b.role].dept === d); return `<section class="dept"><h3>${d}<span>${bs.length} bot${bs.length === 1 ? '' : 's'}</span></h3>${bs.map(botCard).join('')}<button class="add-card" data-setup>+ Add a bot to ${d}</button></section>`; }).join('')}</div></div>`;
}

function viewLive() {
  return `<div class="wall">${state.bots.map((b) => `<article class="card tile${b.status === 'approval' ? ' need' : ''}${b.status === 'control' ? ' ctl' : ''}" data-bot="${b.id}">
    <div class="tile-head">${avatar(b, 'sm')}<div class="grow"><b>${esc(b.name)}</b><small>${esc(ROLES[b.role].title)}</small></div><span data-chip>${chip(b)}</span></div>
    <div class="screen-fit" data-open="${b.id}">${hostHTML(b)}</div>
    <div class="tile-foot"><span class="now" data-now>${esc(nowText(b))}</span><button class="btn sm" data-open="${b.id}">Open</button><button class="btn sm ghost" data-toggle="${b.id}">${b.status === 'paused' ? 'Resume' : 'Pause'}</button></div></article>`).join('')}</div>`;
}

function qcard(b, title, sub, cls = '') { return `<div class="qcard ${cls}">${avatar(b, 'sm')}<div><b>${esc(title)}</b><small>${esc(sub)}</small></div></div>`; }
function viewQueue() {
  const waiting = state.bots.flatMap((b) => b.upcoming.map((it) => qcard(b, it.short, `${b.name} · next`)));
  const prog = state.bots.filter((b) => b.status !== 'approval').map((b) => qcard(b, b.item.short, `${b.name} · ${STATUS[b.status][0]} · step ${Math.min(b.si + 1, b.steps.length)} of ${b.steps.length}`));
  const need = state.approvals.map((a) => { const b = botById(a.botId); return qcard(b, a.title, `${b.name} · asked ${a.time}`); });
  const done = state.bots.flatMap((b) => b.done.slice(0, 8).map((d) => ({ b, d }))).sort((x, y) => (y.d.time > x.d.time ? 1 : -1)).slice(0, 14).map(({ b, d }) => qcard(b, d.title, `${d.result} · ${d.time}`, d.held ? 'held' : ''));
  const col = (t, list, emptyText) => `<section class="col"><h3>${t}<span>${list.length}</span></h3>${list.join('') || `<div class="empty">${emptyText}</div>`}</section>`;
  return `<div class="board">${col('Waiting', waiting, 'Nothing waiting')}${col('In progress', prog, 'No bot is working')}${col('Needs you', need, 'Nothing needs you')}${col('Done today', done, 'Nothing done yet')}</div>`;
}

function viewApprovals() {
  if (!state.approvals.length) return `<div class="card big-empty"><b>Nothing needs you right now.</b>When a bot wants to move money, go over a limit, or sees something unusual, it waits here for your yes or no.</div>`;
  return `<div class="appr-list">${state.approvals.map((a) => { const b = botById(a.botId); return `<article class="card appr">${avatar(b)}<div class="grow"><small>${esc(b.name)} · ${esc(ROLES[b.role].title)} · ${esc(a.item)} · ${a.time}</small><h3>${esc(a.title)}</h3><p>${esc(a.detail)}</p><div class="amt">${money(a.amount)}</div></div>
    <div class="acts"><button class="btn green" data-approve="${a.id}">Approve</button><button class="btn danger" data-reject="${a.id}">Reject</button><button class="btn ghost sm" data-open="${b.id}">See screen</button></div></article>`; }).join('')}</div>`;
}

const HISTORY = [3.1, 4.6, 4.2, 5.0, 5.8, 6.3];
function viewResults() {
  const done = state.bots.reduce((s, b) => s + b.stats.done, 0);
  const mins = state.bots.reduce((s, b) => s + b.stats.minutes, 0);
  const corr = state.bots.reduce((s, b) => s + b.stats.corrections, 0);
  const today = mins / 60;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const all = [...HISTORY, today];
  const max = Math.max(...all, 1);
  return `<div class="kpis">
      <div class="card kpi"><small>Items done today</small><b>${done}</b><span>orders, invoices, emails and more</span></div>
      <div class="card kpi"><small>Hours saved today</small><b>${today.toFixed(1)}</b><span>staff time not spent retyping</span></div>
      <div class="card kpi"><small>Approvals answered</small><b>${state.answered}</b><span>${state.approvals.length} waiting now</span></div>
      <div class="card kpi"><small>Corrections by people</small><b>${corr}</b><span>fields you changed in take-control</span></div></div>
    <div class="res-grid">
      <section class="card panel"><h3>Hours saved per day</h3><div class="bars">${all.map((h, i) => `<div class="bar${i === all.length - 1 ? ' today' : ''}"><b>${h.toFixed(1)}</b><i style="height:${Math.max(4, (h / max) * 150)}px"></i>${i === all.length - 1 ? 'Today' : days[i]}</div>`).join('')}</div><p class="note">Earlier days are sample data for this demo. Today is live from the bots on this page.</p></section>
      <section class="card panel"><h3>By bot</h3><table class="tbl"><thead><tr><th>Bot</th><th>Done</th><th>Held</th><th>Saved</th></tr></thead><tbody>${state.bots.map((b) => `<tr><td><div class="who">${avatar(b, 'sm')}${esc(b.name)}<small>${esc(ROLES[b.role].title)}</small></div></td><td>${b.stats.done}</td><td>${b.stats.held}</td><td>${hrs(b.stats.minutes)} h</td></tr>`).join('')}</tbody></table></section></div>`;
}

function viewRules() {
  return `<div class="rules-grid">${state.bots.map((b) => `<article class="card rule-card" data-bot="${b.id}"><div class="row">${avatar(b)}<div class="grow"><b>${esc(b.name)}</b><small>${esc(ROLES[b.role].title)} · works in ${esc(b.program)} · watches ${esc(b.source)}</small></div>${chip(b)}</div>
    <div class="settings"><label>Ask a person before amounts over<input type="number" min="0" step="100" value="${b.limit}" data-limit="${b.id}"></label>
    <label>Working hours<select data-hours="${b.id}">${['Business hours (8 to 5)', 'Evenings too (7 to 10)', '24/7'].map((h) => `<option${h === b.hours ? ' selected' : ''}>${h}</option>`).join('')}</select></label></div>
    <ul class="rule-list">${b.rules.map((r, i) => `<li class="${r.on ? '' : 'off'}"><input type="checkbox" ${r.on ? 'checked' : ''} data-rule="${b.id}:${i}" aria-label="Rule on or off"><span>${esc(r.t)}</span><button data-delrule="${b.id}:${i}" aria-label="Delete rule">✕</button></li>`).join('')}</ul>
    <form class="add-rule" data-addrule="${b.id}"><input placeholder="Add a rule, e.g. Never order more than 500 units" aria-label="New rule"><button class="btn sm">Add</button></form></article>`).join('')}</div>`;
}

// ---------- live updates ----------
function refreshBadges() {
  const n = state.approvals.length;
  const nc = $('#navCount'); nc.hidden = !n; nc.textContent = n;
  const ny = $('#needsYou'); ny.hidden = !n; ny.textContent = `${n} need${n === 1 ? 's' : ''} you`;
}

function fastPaint() {
  if (state.view === 'live') {
    for (const t of $$('.tile')) {
      const bot = botById(t.dataset.bot);
      if (!bot || !bot.dirty) continue;
      paintHost($('.scr-host', t), bot, false);
      $('[data-chip]', t).innerHTML = chip(bot);
      $('[data-now]', t).textContent = nowText(bot);
      t.classList.toggle('need', bot.status === 'approval');
      t.classList.toggle('ctl', bot.status === 'control');
      $('[data-toggle]', t).textContent = bot.status === 'paused' ? 'Resume' : 'Pause';
    }
  }
  const fb = state.focus && botById(state.focus);
  if (fb && fb.dirty && fb.status !== 'control') paintHost($('#fScreen .scr-host'), fb, false);
  if (fb) updateFocusMeta(fb);
  state.bots.forEach((b) => { b.dirty = false; });
}

setInterval(() => {
  for (const b of state.bots) if (b.status === 'working') tickBot(b);
  fastPaint();
}, 55);

let lastSig = '';
function viewSig() {
  const v = state.view;
  const base = state.bots.map((b) => [b.id, b.status, b.stats.done, b.stats.held, b.item.short, b.rules.length].join('~')).join('|') + '#' + state.approvals.length;
  return v + base + (v === 'queue' ? state.bots.map((b) => Math.floor(b.si / 6)).join() : '');
}
setInterval(() => {
  if (!['team', 'queue', 'results'].includes(state.view)) return;
  const s = viewSig();
  if (s !== lastSig) { lastSig = s; renderView(); }
}, 900);

// ---------- focus view ----------
function openFocus(id) {
  const bot = botById(id);
  if (!bot) return;
  state.focus = id;
  $('#fAv').outerHTML = `<div class="av lg" id="fAv" style="background:${bot.color}">${esc(initials(bot.name))}</div>`;
  $('#fName').textContent = bot.name;
  $('#fName2').textContent = bot.name;
  $('#fRole').textContent = `${ROLES[bot.role].title} bot · ${bot.program} · watches ${bot.source}`;
  $('#fScreen').innerHTML = hostHTML(bot);
  $('#focus').hidden = false;
  fit($('#fScreen'));
  paintHost($('#fScreen .scr-host'), bot, bot.status === 'control');
  renderChat(bot);
  if (!bot.chat.length) addBotMsg(bot, `Hi, I'm ${bot.name}. Ask me what I'm doing or why, tell me to pause, or give me a new rule. Press Talk to speak.`, false);
  bot._logLen = -1;
  updateFocusMeta(bot);
  paintIcons($('#focus'));
}
function closeFocus() {
  const bot = state.focus && botById(state.focus);
  if (bot && bot.status === 'control') giveBack(bot);
  state.focus = null;
  $('#focus').hidden = true;
}
function updateFocusMeta(bot) {
  const [t, c] = STATUS[bot.status];
  const s = $('#fStatus'); s.className = 'chip ' + c; s.textContent = t;
  $('#fBanner').hidden = bot.status !== 'control';
  const ap = state.approvals.find((a) => a.botId === bot.id);
  const bar = $('#fAppr');
  if (ap && bar.dataset.id !== ap.id) { bar.dataset.id = ap.id; bar.innerHTML = `<div class="grow"><b>${esc(ap.title)}</b><small>${esc(ap.detail)}</small></div><button class="btn green sm" data-approve="${ap.id}">Approve</button><button class="btn danger sm" data-reject="${ap.id}">Reject</button>`; }
  if (!ap) bar.dataset.id = '';
  bar.hidden = !ap;
  $('#fScreen').classList.toggle('ctl', bot.status === 'control');
  const ctl = $('#fControl');
  ctl.innerHTML = bot.status === 'control' ? `<span class="ic">${icon('hand')}</span>Give back` : `<span class="ic">${icon('hand')}</span>Take control`;
  ctl.classList.toggle('on', bot.status === 'control');
  $('#fPause').innerHTML = bot.status === 'paused' ? `<span class="ic">${icon('play')}</span>Resume` : `<span class="ic">${icon('pause')}</span>Pause`;
  $('#fPause').disabled = bot.status === 'control';
  const st = bot.steps[bot.si];
  $('#fNow').innerHTML = `<b>${esc(bot.item.title)}</b> · step ${Math.min(bot.si + 1, bot.steps.length)} of ${bot.steps.length}${st ? ' · ' + esc(describeStep(bot, st)) : ''}`;
  if (bot._logLen !== bot.log.length) { bot._logLen = bot.log.length; $('#fLog').innerHTML = bot.log.slice(0, 30).map((l) => `<li><time>${l.time}</time><span>${esc(l.text)}</span></li>`).join(''); }
}
function describeStep(bot, st) {
  if (bot.status === 'approval') return 'waiting for your approval';
  if (bot.status === 'control') return 'you have control';
  const it = bot.item;
  if (st.t === 'type' || (st.t === 'move' && st.target.startsWith('f:'))) { const k = st.key || st.target.slice(2); return 'typing ' + (it.fields.find((f) => f.key === k)?.label || 'a field'); }
  if (st.t === 'cell' || (st.t === 'move' && st.target.startsWith('c:'))) { const r = st.r ?? +st.target.split(':')[1]; return `entering line ${r + 1}`; }
  if (st.t === 'press' || (st.t === 'move' && st.target.startsWith('b:'))) { const i = st.i ?? +st.target.split(':')[1]; return `clicking ${it.buttons[i].label}`; }
  return 'checking its work';
}

function takeControl(bot) { bot.prev = bot.status === 'paused' ? 'paused' : 'working'; bot.status = 'control'; log(bot, 'You took control'); paintHost($('#fScreen .scr-host'), bot, true); bot.dirty = true; updateFocusMeta(bot); }
function giveBack(bot) { bot.status = state.pausedAll ? 'paused' : 'working'; log(bot, 'You gave control back'); bot.dirty = true; if (state.focus === bot.id) { paintHost($('#fScreen .scr-host'), bot, false); updateFocusMeta(bot); } addBotMsg(bot, 'Thanks, I have it from here. I kept your changes.', true); }
function togglePause(bot) {
  if (bot.status === 'control' || bot.status === 'approval') return;
  bot.status = bot.status === 'paused' ? 'working' : 'paused';
  log(bot, bot.status === 'paused' ? 'Paused by you' : 'Resumed by you');
  bot.dirty = true;
}

// ---------- chat with a bot ----------
function renderChat(bot) { $('#fChat').innerHTML = bot.chat.map((m) => `<div class="msg ${m.me ? 'me' : 'bot'}">${esc(m.text)}</div>`).join(''); $('#fChat').scrollTop = 1e6; }
function addBotMsg(bot, text, speakIt = true) { bot.chat.push({ me: false, text }); if (state.focus === bot.id) renderChat(bot); if (speakIt) speak(text); }
function botReply(bot, raw) {
  const t = raw.toLowerCase();
  bot.chat.push({ me: true, text: raw }); renderChat(bot);
  let r;
  if (/\b(always|never|don't|do not|only)\b/.test(t) && t.split(' ').length > 3) {
    const rule = raw.trim().replace(/^please\s+/i, '');
    bot.rules.push({ t: rule.charAt(0).toUpperCase() + rule.slice(1), on: true });
    r = `Got it. I added this rule: "${rule}". You can change it on the Rules screen.`;
  } else if (/\b(pause|stop|hold on|wait)\b/.test(t)) { if (bot.status === 'working') togglePause(bot); r = "Paused. Say 'continue' when you want me to carry on."; }
  else if (/\b(continue|resume|go ahead|carry on|start)\b/.test(t)) { if (bot.status === 'paused') togglePause(bot); r = 'Carrying on.'; }
  else if (/\bskip\b/.test(t)) { holdItem(bot, 'skipped by you'); r = `Skipped. That item is held for a person. Moving to ${bot.item.short}.`; }
  else if (/\bwhy\b/.test(t)) r = bot.item.explain;
  else if (/how many|today|done|so far/.test(t)) r = `Today I finished ${bot.stats.done} ${ROLES[bot.role].unit}, about ${hrs(bot.stats.minutes)} hours of work. People corrected me ${bot.stats.corrections} time${bot.stats.corrections === 1 ? '' : 's'}.`;
  else if (/what|status|doing|working|now/.test(t)) { const st = bot.steps[bot.si]; r = `I'm on ${bot.item.title}, step ${Math.min(bot.si + 1, bot.steps.length)} of ${bot.steps.length}: ${st ? describeStep(bot, st) : 'finishing up'}.`; }
  else if (/hello|hi\b|hey/.test(t)) r = `Hi! I'm working on ${bot.item.short}. What do you need?`;
  else r = "I can tell you what I'm doing and why, pause, continue, skip this item, or take a new rule. Try: 'always copy the sales manager on big orders'.";
  addBotMsg(bot, r, true);
  bot._logLen = -1;
}

// ---------- voice ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function speak(text) {
  if (!state.voice || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, '')); u.lang = 'en-CA'; u.rate = 1.04; speechSynthesis.speak(u); } catch (e) { /* voice is optional */ }
}
function listen(btn, onText) {
  if (!SR) { toast('Voice input works in Chrome or Edge. You can type instead.'); return; }
  if (btn.classList.contains('rec')) return;
  const r = new SR(); r.lang = 'en-CA'; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e) => onText(e.results[0][0].transcript);
  r.onerror = (e) => { if (e.error === 'not-allowed') toast('Microphone is blocked. Allow it in the browser, or type instead.'); };
  r.onend = () => btn.classList.remove('rec');
  btn.classList.add('rec');
  try { r.start(); } catch (e) { btn.classList.remove('rec'); }
}

// ---------- Setup bot ----------
const setup = { stage: 'role', draft: {}, open: false, started: false };
const ROLE_CHIPS = [
  ['Customer service: answer "where is my order?" emails', 'service'],
  ['Purchasing: reorder low-stock items', 'buyer'],
  ['Inventory: check stock counts', 'inventory'],
  ['Accounts payable: enter supplier invoices', 'ap'],
  ['Order entry: type customer POs into the ERP', 'order'],
];
function detectRole(t) {
  if (/where is my order|customer service|support|repl(y|ies)|complain|questions?/.test(t)) return 'service';
  if (/purchas|reorder|re-order|buyer|low.?stock|buy /.test(t)) return 'buyer';
  if (/inventor|stock count|cycle count|\bcounts?\b/.test(t)) return 'inventory';
  if (/invoice|bills?\b|payable|\bap\b/.test(t)) return 'ap';
  if (/order/.test(t)) return 'order';
  return null;
}
function sbMsg(html, who = 'bot', chips = null) {
  const box = $('#setupMsgs');
  const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; box.appendChild(d);
  if (chips) { const c = document.createElement('div'); c.className = 'chips'; c.innerHTML = chips.map((x) => `<button type="button" data-chip="${esc(x)}">${esc(x)}</button>`).join(''); box.appendChild(c); }
  box.scrollTop = 1e6;
  if (who === 'bot') speak(d.textContent);
  return d;
}
function sbTyping() { return sbMsg('<span class="typing"><i></i><i></i><i></i></span>'); }
function sbSay(html, chips, delay = 550) {
  const t = sbTyping();
  return new Promise((res) => setTimeout(() => { t.remove(); sbMsg(html, 'bot', chips); res(); }, delay));
}
function openSetup() {
  $('#setup').hidden = false; setup.open = true;
  if (!setup.started) {
    setup.started = true;
    sbSay("Hi! I'm the Setup bot. Tell me what job you need done, and I'll create a bot for it with its own computer. You can type, or press the mic and speak.", ROLE_CHIPS.map((c) => c[0]), 300)
      .then(() => sbMsg('You can also change a bot: try "Let Avery post bills under $15,000 without asking" or "How are my bots doing?"'));
  }
  setTimeout(() => $('#setupInput').focus(), 50);
}
function closeSetup() { $('#setup').hidden = true; setup.open = false; }

function setupCommand(t) {
  const lim = t.match(/(?:under|below|less than|up to)\s*\$?\s*([\d,]+)\s*(k\b)?/);
  if (lim) {
    const amount = parseInt(lim[1].replace(/,/g, ''), 10) * (lim[2] ? 1000 : 1);
    const role = detectRole(t);
    const targets = state.bots.filter((b) => t.includes(b.name.toLowerCase()) || (role && b.role === role));
    if (targets.length) {
      targets.forEach((b) => { b.limit = amount; log(b, `Approval limit changed to ${money0(amount)} by the Setup bot`); });
      sbSay(`Done. ${targets.map((b) => b.name).join(' and ')} will now handle amounts up to ${money0(amount)} on their own, and ask you above that. You can see it on the Rules screen.`);
      if (state.view === 'rules') renderView();
      return true;
    }
  }
  if (/pause all|stop all|stop every/.test(t)) { setPausedAll(true); sbSay('All bots are paused. Say "resume all" to start them again.'); return true; }
  if (/resume all|start all|continue all/.test(t)) { setPausedAll(false); sbSay('All bots are working again.'); return true; }
  if (/how are|report|doing|status|summary/.test(t)) {
    const lines = state.bots.map((b) => `<li><b>${esc(b.name)}</b> (${esc(ROLES[b.role].title)}): ${b.stats.done} ${ROLES[b.role].unit} done, ${STATUS[b.status][0].toLowerCase()}</li>`).join('');
    sbSay(`Here is today so far:<ul class="steps" style="list-style:disc;padding-left:18px">${lines}</ul>${state.approvals.length ? `<p>${state.approvals.length} approval${state.approvals.length > 1 ? 's are' : ' is'} waiting for you.</p>` : ''}`);
    return true;
  }
  return false;
}

async function setupHandle(raw) {
  const text = raw.trim();
  if (!text) return;
  sbMsg(esc(text), 'me');
  const t = text.toLowerCase();
  const d = setup.draft;
  const chipRole = ROLE_CHIPS.find((c) => c[0] === text);

  if (/^(start over|cancel|restart)$/.test(t)) { setup.stage = 'role'; setup.draft = {}; return sbSay('No problem. What job should the new bot do?', ROLE_CHIPS.map((c) => c[0])); }

  switch (setup.stage) {
    case 'role': case 'idle': {
      if (!chipRole && setupCommand(t)) return;
      const role = chipRole ? chipRole[1] : detectRole(t);
      if (!role) return sbSay('Which job should the new bot do? In this demo I can create these:', ROLE_CHIPS.map((c) => c[0]));
      setup.draft = { role }; setup.stage = 'program';
      const progs = role === 'service' ? ['Outlook + our ERP', 'Gmail + our ERP', 'Zendesk'] : ['Sage 50', 'QuickBooks Online', 'Odoo', 'Acumatica'];
      return sbSay(`Great, a <b>${ROLES[role].title}</b> bot. Which program does your team use for this work?`, progs);
    }
    case 'program': {
      d.program = text.replace(/^we use\s+/i, '');
      setup.stage = 'source';
      const src = { order: ['orders@ inbox', 'Customer portal', 'EDI folder'], ap: ['ap@ inbox', 'Scanned mail folder'], service: ['support@ inbox', 'Website chat'], buyer: ['Daily low-stock report', 'ERP reorder list'], inventory: ['Warehouse count sheets', 'Scanner exports'] }[d.role];
      return sbSay(`Got it, <b>${esc(d.program)}</b>. Where does the work arrive?`, src);
    }
    case 'source': {
      d.source = text; setup.stage = 'limit';
      return sbSay('When should it ask a person before acting?', ['Over $1,000', 'Over $5,000', 'Over $10,000', 'Always ask']);
    }
    case 'limit': {
      const m = t.replace(/,/g, '').match(/(\d+)\s*(k\b)?/);
      d.limit = /always/.test(t) ? 0 : m ? parseInt(m[1], 10) * (m[2] ? 1000 : 1) : ROLES[d.role].defLimit;
      setup.stage = 'hours';
      return sbSay(d.limit ? `OK, it asks you above ${money0(d.limit)}. When should it work?` : 'OK, it always asks first. When should it work?', ['Business hours (8 to 5)', 'Evenings too (7 to 10)', '24/7']);
    }
    case 'hours': {
      d.hours = /24/.test(t) ? '24/7' : /even/.test(t) ? 'Evenings too (7 to 10)' : 'Business hours (8 to 5)';
      setup.stage = 'name';
      const used = new Set(state.bots.map((b) => b.name));
      d.suggest = NAMES.find((n) => !used.has(n)) || 'Robin';
      return sbSay('Last thing: what should we call it?', [`Call it ${d.suggest}`]);
    }
    case 'name': {
      let n = text.replace(/^(call (it|her|him|them)|name it|let's call it)\s+/i, '').replace(/[.!]$/, '').trim();
      n = n.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || d.suggest;
      d.name = n; setup.stage = 'confirm';
      return sbSay(`Here is the new bot:<dl class="sum"><dt>Name</dt><dd>${esc(d.name)}</dd><dt>Job</dt><dd>${ROLES[d.role].title}</dd><dt>Program</dt><dd>${esc(d.program)}</dd><dt>Work from</dt><dd>${esc(d.source)}</dd><dt>Asks you</dt><dd>${d.limit ? 'over ' + money0(d.limit) : 'always'}</dd><dt>Hours</dt><dd>${esc(d.hours)}</dd></dl>Shall I create it?`, ['Create bot', 'Start over']);
    }
    case 'confirm': {
      if (!/create|yes|go|ok|sure|do it/.test(t)) return sbSay('Say "Create bot" when you are ready, or "Start over".', ['Create bot', 'Start over']);
      setup.stage = 'busy';
      const steps = [`Creating ${d.name}'s own computer`, `Installing ${d.program}`, `Saving ${d.name}'s logins in the vault`, 'Applying the rules and approval limit', `Connecting to ${d.source}`];
      const box = sbMsg(`Setting up ${esc(d.name)}…<ul class="steps"></ul>`);
      const ul = $('.steps', box);
      for (const s of steps) { await new Promise((r) => setTimeout(r, 650)); ul.insertAdjacentHTML('beforeend', `<li>${esc(s)}</li>`); $('#setupMsgs').scrollTop = 1e6; }
      const bot = createBot({ name: d.name, role: d.role, program: d.program, source: d.source, limit: d.limit, hours: d.hours });
      setup.stage = 'idle'; setup.draft = {};
      renderView();
      await sbSay(`Done. <b>${esc(bot.name)}</b> is now working on its first item. You can watch its screen live.`, null, 400);
      const c = document.createElement('div'); c.className = 'chips'; c.innerHTML = `<button type="button" data-open="${bot.id}">Watch ${esc(bot.name)} work</button><button type="button" data-chip="Create another bot">Create another bot</button>`; $('#setupMsgs').appendChild(c); $('#setupMsgs').scrollTop = 1e6;
      return;
    }
    case 'busy': return;
  }
}

function setPausedAll(on) {
  state.pausedAll = on;
  state.bots.forEach((b) => { if (on && b.status === 'working') b.status = 'paused'; else if (!on && b.status === 'paused') b.status = 'working'; b.dirty = true; });
  $('#pauseAll').textContent = on ? 'Resume all' : 'Pause all';
  $('#pauseAll').classList.toggle('primary', on);
  renderView();
}

// ---------- toasts ----------
function toast(html, onClick) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html;
  t.onclick = () => { onClick?.(); t.remove(); };
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 6000);
}

// ---------- events ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-setup],[data-open],[data-goto],[data-toggle],[data-approve],[data-reject],[data-chip],[data-delrule],[data-close-setup]');
  if (!el) return;
  if (el.matches('[data-setup]')) return openSetup();
  if (el.matches('[data-close-setup]')) return closeSetup();
  if (el.dataset.open) { if (setup.open && el.closest('#setup')) closeSetup(); return openFocus(el.dataset.open); }
  if (el.dataset.goto) return go(el.dataset.goto);
  if (el.dataset.toggle) { togglePause(botById(el.dataset.toggle)); return; }
  if (el.dataset.approve) return decide(el.dataset.approve, true);
  if (el.dataset.reject) return decide(el.dataset.reject, false);
  if (el.dataset.chip) { const v = el.dataset.chip; el.parentElement.remove(); return setupHandle(v === 'Create another bot' ? 'start over' : v); }
  if (el.dataset.delrule) { const [id, i] = el.dataset.delrule.split(':'); botById(id).rules.splice(+i, 1); return renderView(); }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.limit) { const b = botById(el.dataset.limit); b.limit = Math.max(0, +el.value || 0); log(b, `Approval limit set to ${money0(b.limit)}`); toast(`${esc(b.name)} now asks above ${money0(b.limit)}`); }
  if (el.dataset.hours) { const b = botById(el.dataset.hours); b.hours = el.value; }
  if (el.dataset.rule) { const [id, i] = el.dataset.rule.split(':'); const b = botById(id); b.rules[+i].on = el.checked; el.closest('li').classList.toggle('off', !el.checked); }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.addrule) { e.preventDefault(); const inp = $('input', f); const v = inp.value.trim(); if (v) { botById(f.dataset.addrule).rules.push({ t: v, on: true }); renderView(); } }
});

$('#setupForm').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#setupInput'); const v = i.value; i.value = ''; $$('#setupMsgs .chips').forEach((c) => c.remove()); setupHandle(v); });
$('#setupMic').addEventListener('click', (e) => listen(e.currentTarget, (txt) => { $$('#setupMsgs .chips').forEach((c) => c.remove()); setupHandle(txt); }));
$('#voiceToggle').addEventListener('change', (e) => { state.voice = e.target.checked; if (!state.voice) window.speechSynthesis?.cancel?.(); });

$('#fClose').addEventListener('click', closeFocus);
$('#focus').addEventListener('click', (e) => { if (e.target.id === 'focus') closeFocus(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#focus').hidden) closeFocus(); else if (setup.open) closeSetup(); } });
$('#fControl').addEventListener('click', () => { const b = botById(state.focus); if (b.status === 'control') giveBack(b); else { if (b.status === 'approval') return toast('Answer the approval first, or reject it to hold the item.'); takeControl(b); } });
$('#fPause').addEventListener('click', () => { const b = botById(state.focus); togglePause(b); updateFocusMeta(b); });
$('#fSkip').addEventListener('click', () => { const b = botById(state.focus); if (b.status === 'control') giveBack(b); holdItem(b, 'skipped by you'); addBotMsg(b, `Skipped. Now working on ${b.item.short}.`); });
$('#fForm').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#fInput'); const v = i.value.trim(); i.value = ''; if (v) botReply(botById(state.focus), v); });
const talk = (btn) => listen(btn, (txt) => botReply(botById(state.focus), txt));
$('#fMic').addEventListener('click', (e) => talk(e.currentTarget));
$('#fTalk').addEventListener('click', () => talk($('#fMic')));
$('#pauseAll').addEventListener('click', () => setPausedAll(!state.pausedAll));
$('#needsYou').addEventListener('click', () => go('approvals'));

// typing and clicking on the bot's screen while in control
$('#fScreen').addEventListener('input', (e) => {
  const bot = botById(state.focus); if (!bot || bot.status !== 'control') return;
  const el = e.target;
  const key = el.dataset.k ? 'f:' + el.dataset.k : `c:${el.dataset.r}:${el.dataset.c}`;
  if (el.dataset.k) bot.f.values[el.dataset.k] = el.value; else if (el.dataset.r != null) bot.f.cells[+el.dataset.r][+el.dataset.c] = el.value;
  if (!bot.corrected.has(key)) { bot.corrected.add(key); bot.stats.corrections++; log(bot, 'You edited a field'); }
  bot.dirty = true;
  for (const t of $$(`.tile[data-bot="${bot.id}"] .scr-host`)) paintHost(t, bot, false);
});
$('#fScreen').addEventListener('click', (e) => {
  const bot = botById(state.focus); if (!bot) return;
  const b = e.target.closest('[data-b]');
  if (bot.status !== 'control') { if (e.target.closest('.scr')) toast('Press <b>Take control</b> to type or click on this screen.'); return; }
  if (!b) return;
  const i = +b.dataset.b;
  if (bot.f.pressed.includes(i)) return;
  pressButton(bot, i, true);
  paintHost($('#fScreen .scr-host'), bot, true);
});

window.addEventListener('hashchange', () => setView(location.hash.slice(1)));

// ---------- start ----------
paintIcons();
createBot({ name: 'Olivia', role: 'order', program: 'Sage 50', source: 'orders@ inbox', limit: 5000 });
createBot({ name: 'Avery', role: 'ap', program: 'Sage 50', source: 'ap@ inbox', limit: 10000 });
setView(location.hash.slice(1) || 'team');
refreshBadges();
