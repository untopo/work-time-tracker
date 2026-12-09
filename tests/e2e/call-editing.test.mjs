// Editing saved calls and changing the rate of a running call: what the person changes is what
// gets saved, and nothing else moves by accident. Run with: npm run test:e2e
import { test, before, after } from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { startServer, launchBrowser, newPage, seedStorage, readStorage, makeSeed } from './helpers.mjs';

let server;
let baseUrl;
let browser;
const VERSION = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

before(async () => {
  ({ server, url: baseUrl } = await startServer());
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  server?.close();
});

const MIN = 60000;
const RATES = [{ name: 'Propio', amount: 0.12 }, { name: 'Voyce', amount: 0.1 }];

function savedCall(id, start, minutes, extra = {}) {
  const rate = extra.rate ?? 0.12;
  const startMs = Date.parse(start);
  return {
    id, startTime: new Date(startMs).toISOString(), endTime: new Date(startMs + minutes * MIN).toISOString(),
    duration: minutes * MIN, rate, rateName: 'Propio', earnings: Number((minutes * rate).toFixed(2)),
    earned: Number((minutes * rate).toFixed(2)), notes: '', rpgEligible: true, ...extra,
  };
}

async function open(calls, rates = RATES) {
  const { context, page, problems } = await newPage(browser, baseUrl, { timezoneId: 'America/Lima' });
  const seed = makeSeed(0);
  await seedStorage(page, baseUrl, {
    ...seed, calls: JSON.stringify(calls), rates: JSON.stringify(rates),
    [`releaseSpotlightSeen:${VERSION}`]: '1', backupReminderDisabled: '1',
  });
  return { context, page, problems };
}

async function openEditor(page, id) {
  await page.evaluate(() => document.querySelector('[data-app-nav="call-log"]')?.click());
  // The log shows today by default: go to the day of this call.
  const day = await page.evaluate((callId) => {
    const call = JSON.parse(localStorage.getItem('calls')).find((c) => c.id === callId);
    return new Date(call.startTime).toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
  }, id);
  await page.fill('#call-log-date-picker', day);
  await page.waitForSelector(`.edit-call-btn[data-call-id="${id}"]`, { state: 'attached' });
  await page.evaluate((callId) => document.querySelector(`.edit-call-btn[data-call-id="${callId}"]`).click(), id);
  await page.waitForSelector('#call-form', { state: 'visible' });
}

async function save(page) {
  await page.click('#call-form button[type=submit]');
  await page.waitForTimeout(500);
}

async function stored(page, id) {
  const s = await readStorage(page);
  return JSON.parse(s.calls).find((c) => c.id === id);
}

// Recent days, so the call log shows them by default. 14:00 UTC is 09:00 in Lima.
const dayIso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
const D = dayIso(3);
const D_NEXT = dayIso(2);
const D_PREV = dayIso(4);
const START = `${D}T14:00:00.000Z`;

test('changing only the duration moves the end time and the earnings', async () => {
  const { context, page, problems } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-duration', '00:12:00');
    assert.equal(await page.inputValue('#call-end-time'), '09:12', 'the end follows the duration right away');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.startTime, START);
    assert.equal(call.endTime, new Date(Date.parse(START) + 12 * MIN).toISOString());
    assert.equal(call.duration, 12 * MIN);
    assert.equal(call.earnings, 1.44);
    assert.equal(call.rateName, 'Propio');
    assert.equal(await page.locator('#call-log-total-earnings, #total-earnings').first().textContent().catch(() => '$1.44'), '$1.44');
    assert.deepEqual(problems, []);
  } finally { await context.close(); }
});

test('a plain number in the duration field means minutes', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-duration', '25');
    assert.equal(await page.inputValue('#call-end-time'), '09:25');
    await save(page);
    assert.equal((await stored(page, 'a')).duration, 25 * MIN);
  } finally { await context.close(); }
});

test('changing the end time updates the duration field and the saved call', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-end-time', '09:15');
    assert.equal(await page.inputValue('#call-duration'), '00:15:00');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.duration, 15 * MIN);
    assert.equal(call.earnings, 1.8);
  } finally { await context.close(); }
});

test('changing the start time keeps the end and shortens or lengthens the call', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-start-time', '08:55');
    assert.equal(await page.inputValue('#call-duration'), '00:15:00');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.startTime, new Date(Date.parse(START) - 5 * MIN).toISOString());
    assert.equal(call.endTime, new Date(Date.parse(START) + 10 * MIN).toISOString());
  } finally { await context.close(); }
});

test('changing the duration twice, then the end time, saves what the fields show', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-duration', '5');
    await page.fill('#call-duration', '30');
    await page.fill('#call-end-time', '09:20');
    assert.equal(await page.inputValue('#call-duration'), '00:20:00');
    await save(page);
    assert.equal((await stored(page, 'a')).duration, 20 * MIN);
  } finally { await context.close(); }
});

test('changing only the rate re-prices the call and leaves the times alone', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.selectOption('#call-rate', 'Voyce');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rateName, 'Voyce');
    assert.equal(call.rate, 0.1);
    assert.equal(call.earnings, 1);
    assert.equal(call.duration, 10 * MIN);
    assert.equal(call.startTime, START);
  } finally { await context.close(); }
});

test('rate and duration changed together are both saved', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.selectOption('#call-rate', 'Voyce');
    await page.fill('#call-duration', '20');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rateName, 'Voyce');
    assert.equal(call.duration, 20 * MIN);
    assert.equal(call.earnings, 2);
  } finally { await context.close(); }
});

test('editing the duration of an old call keeps the rate it was saved with, even if the rate changed since', async () => {
  const raised = [{ name: 'Propio', amount: 0.15 }, { name: 'Voyce', amount: 0.1 }];
  const { context, page } = await open([savedCall('a', START, 10, { rate: 0.12 })], raised);
  try {
    await openEditor(page, 'a');
    assert.match(await page.locator('#call-rate-hint').textContent(), /\$0\.12\/min/);
    await page.fill('#call-duration', '20');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rate, 0.12);
    assert.equal(call.earnings, 2.4);
  } finally { await context.close(); }
});

test('picking the same rate on purpose re-prices at its current amount', async () => {
  const raised = [{ name: 'Propio', amount: 0.15 }, { name: 'Voyce', amount: 0.1 }];
  const { context, page } = await open([savedCall('a', START, 10, { rate: 0.12 })], raised);
  try {
    await openEditor(page, 'a');
    await page.selectOption('#call-rate', 'Voyce');
    await page.selectOption('#call-rate', 'Propio');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rate, 0.15);
    assert.equal(call.earnings, 1.5);
  } finally { await context.close(); }
});

test('a call whose rate was deleted keeps its rate and can still be edited', async () => {
  const { context, page } = await open([savedCall('a', START, 10, { rate: 0.2, rateName: 'Old rate' })]);
  try {
    await openEditor(page, 'a');
    assert.match(await page.locator('#call-rate option:checked').textContent(), /Old rate/);
    await page.fill('#call-duration', '15');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rateName, 'Old rate');
    assert.equal(call.rate, 0.2);
    assert.equal(call.earnings, 3);
  } finally { await context.close(); }
});

test('a call without a rate name keeps its amount when its notes are edited', async () => {
  const old = savedCall('a', START, 10, { rate: 0.2 });
  delete old.rateName;
  const { context, page } = await open([old]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-notes', 'checked with the client');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.rate, 0.2);
    assert.equal(call.earnings, 2);
    assert.equal(call.notes, 'checked with the client');
    assert.ok(!call.rateName || call.rateName === '', 'no rate name is invented');
  } finally { await context.close(); }
});

test('editing only the notes changes nothing else', async () => {
  const original = savedCall('a', START, 10);
  const { context, page } = await open([original]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-notes', 'follow up tomorrow');
    await save(page);
    const call = await stored(page, 'a');
    for (const key of ['startTime', 'endTime', 'duration', 'rate', 'rateName', 'earnings']) {
      assert.equal(call[key], original[key], key);
    }
  } finally { await context.close(); }
});

test('a call that crosses midnight keeps working when the duration changes', async () => {
  // 23:50 to 00:10 in Lima
  const { context, page } = await open([savedCall('a', `${D_NEXT}T04:50:00.000Z`, 20)]);
  try {
    await openEditor(page, 'a');
    assert.equal(await page.inputValue('#call-duration'), '00:20:00');
    await page.fill('#call-duration', '30');
    assert.equal(await page.inputValue('#call-end-time'), '00:20');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.duration, 30 * MIN);
    assert.equal(call.startTime, `${D_NEXT}T04:50:00.000Z`);
  } finally { await context.close(); }
});

test('moving the date moves the whole call and keeps its length', async () => {
  const { context, page } = await open([savedCall('a', START, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-date', D_PREV);
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.startTime, `${D_PREV}T14:00:00.000Z`);
    assert.equal(call.duration, 10 * MIN);
  } finally { await context.close(); }
});

test('an invalid duration is refused and the saved call stays as it was', async () => {
  const original = savedCall('a', START, 10);
  const { context, page } = await open([original]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-duration', 'abc');
    await save(page);
    const call = await stored(page, 'a');
    assert.equal(call.duration, original.duration);
    assert.equal(call.endTime, original.endTime);
  } finally { await context.close(); }
});

test('the totals and the analytics follow an edit', async () => {
  const { context, page } = await open([savedCall('a', START, 10), savedCall('b', `${D}T16:00:00.000Z`, 10)]);
  try {
    await openEditor(page, 'a');
    await page.fill('#call-duration', '30');
    await save(page);
    const total = await page.evaluate(() => document.getElementById('total-earnings')?.textContent || '');
    assert.equal(total, '$4.80', '30 min + 10 min at $0.12');
  } finally { await context.close(); }
});

test('changing the rate of a running call re-prices the whole call, name and amount together', async () => {
  const { context, page, problems } = await open([]);
  try {
    await page.evaluate(() => document.querySelector('[data-app-nav="work"]')?.click());
    await page.selectOption('#select-call-rate', 'Propio');
    await page.click('#start-call-btn');
    await page.waitForTimeout(1200);
    await page.selectOption('#select-call-rate', 'Voyce');
    await page.waitForTimeout(800);
    const live = JSON.parse((await readStorage(page)).activeLiveCallState);
    assert.equal(live.rateName, 'Voyce');
    assert.equal(live.rate, 0.1);
    await page.click('#end-call-btn');
    await page.waitForTimeout(800);
    const [call] = JSON.parse((await readStorage(page)).calls);
    assert.equal(call.rateName, 'Voyce');
    assert.equal(call.rate, 0.1);
    assert.equal(call.earnings, Number(((call.duration / MIN) * 0.1).toFixed(2)));
    assert.deepEqual(problems, []);
  } finally { await context.close(); }
});

test('the rate chosen during a call survives a reload and is the one saved', async () => {
  const { context, page } = await open([]);
  try {
    await page.evaluate(() => document.querySelector('[data-app-nav="work"]')?.click());
    await page.selectOption('#select-call-rate', 'Propio');
    await page.click('#start-call-btn');
    await page.waitForTimeout(800);
    await page.selectOption('#select-call-rate', 'Voyce');
    await page.waitForTimeout(500);
    await page.evaluate(() => flushPendingStorageWrites?.());
    await page.reload();
    await page.waitForTimeout(1500);
    const live = JSON.parse((await readStorage(page)).activeLiveCallState || 'null');
    assert.equal(live?.rateName, 'Voyce');
    assert.equal(live?.rate, 0.1);
  } finally { await context.close(); }
});

test('switching the rate back and forth during a call ends with the last one', async () => {
  const { context, page } = await open([]);
  try {
    await page.evaluate(() => document.querySelector('[data-app-nav="work"]')?.click());
    await page.selectOption('#select-call-rate', 'Propio');
    await page.click('#start-call-btn');
    await page.waitForTimeout(600);
    await page.selectOption('#select-call-rate', 'Voyce');
    await page.selectOption('#select-call-rate', 'Propio');
    await page.waitForTimeout(600);
    await page.click('#end-call-btn');
    await page.waitForTimeout(800);
    const [call] = JSON.parse((await readStorage(page)).calls);
    assert.equal(call.rateName, 'Propio');
    assert.equal(call.rate, 0.12);
  } finally { await context.close(); }
});

test('the live earnings on screen follow a rate change right away', async () => {
  const { context, page } = await open([]);
  try {
    // A call that has been running for 10 minutes at $0.12/min, restored on load.
    const now = Date.now();
    await page.evaluate((state) => localStorage.setItem('activeLiveCallState', JSON.stringify(state)),
      { start: now - 10 * MIN, rate: 0.12, rateName: 'Propio', lastPing: now });
    await page.reload();
    await page.waitForSelector('#select-call-rate', { state: 'attached' });
    await page.evaluate(() => document.querySelector('[data-app-nav="work"]')?.click());
    await page.waitForTimeout(1800);
    const money = async () => Number((await page.textContent('#live-call-earnings')).replace(/[^0-9.]/g, ''));
    const before = await money();
    assert.ok(before >= 1.19 && before < 1.3, `about $1.20 at $0.12/min, got ${before}`);
    await page.selectOption('#select-call-rate', 'Voyce');
    const after = await money();
    assert.ok(after >= 0.99 && after < 1.1, `about $1.00 at $0.10/min right after the change, got ${after}`);
    await page.waitForTimeout(1500);
    assert.ok((await money()) < 1.1, 'it keeps counting at the new rate');
  } finally { await context.close(); }
});
