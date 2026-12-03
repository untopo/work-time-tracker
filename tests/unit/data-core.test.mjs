// Direct tests of the data logic in assets/js/data-core.js (no browser needed, runs in a blink).
// Run with: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Load the script the same way a browser would: plain script, global functions.
const sandbox = vm.createContext({ console });
vm.runInContext(fs.readFileSync(new URL('../../assets/js/data-core.js', import.meta.url), 'utf8'), sandbox);
const core = sandbox;
const plain = (value) => JSON.parse(JSON.stringify(value)); // drop vm prototypes for deepEqual

const call = (id, startIso, minutes, rate = 0.12) => ({
  id, startTime: startIso, endTime: new Date(Date.parse(startIso) + minutes * 60000).toISOString(), rate,
});

test('normalizeCall fills in duration and earnings from start, end and rate', () => {
  const result = core.normalizeCall(call('a', '2026-10-01T10:00:00.000Z', 10, 0.12));
  assert.equal(result.id, 'a');
  assert.equal(result.duration, 600000);
  assert.equal(result.earnings, 1.2);
  assert.equal(result.earned, 1.2, 'legacy "earned" field is kept in sync');
});

test('normalizeCall trims notes, keeps unknown fields, and never throws on junk', () => {
  const kept = core.normalizeCall({ ...call('a', '2026-10-01T10:00:00.000Z', 5), notes: '  hello  ', rateName: 'Propio', custom: 7 });
  assert.equal(kept.notes, 'hello');
  assert.equal(kept.rateName, 'Propio');
  assert.equal(kept.custom, 7);
  const empty = core.normalizeCall({});
  assert.equal(empty.duration, 0);
  assert.equal(empty.earnings, 0);
  assert.ok(empty.id, 'gets an id');
});

test('normalizeCall can rebuild the end time from a duration', () => {
  const result = core.normalizeCall({ startTime: '2026-10-01T10:00:00.000Z', duration: 600000, rate: 0.1 });
  assert.equal(result.endTime, '2026-10-01T10:10:00.000Z');
  assert.equal(result.earnings, 1);
});

test('mergeCallsWithExisting adds new calls and skips ones already there, even with a different id', () => {
  const existing = [call('a', '2026-10-01T10:00:00.000Z', 10)];
  const incoming = [
    call('b', '2026-10-01T10:00:00.000Z', 10), // same moment and length as "a" -> duplicate
    call('c', '2026-10-02T10:00:00.000Z', 5),
  ];
  const result = core.mergeCallsWithExisting(existing, incoming);
  assert.equal(result.addedCount, 1);
  assert.equal(result.skippedCount, 1);
  assert.deepEqual(plain(result.merged).map((item) => item.id), ['a', 'c']);
});

test('mergeCallsWithExisting never loses the calls you already have', () => {
  const existing = [call('a', '2026-10-01T10:00:00.000Z', 10), call('b', '2026-10-02T10:00:00.000Z', 3)];
  const result = core.mergeCallsWithExisting(existing, []);
  assert.equal(result.addedCount, 0);
  assert.deepEqual(plain(result.merged).map((item) => item.id), ['a', 'b']);
  const twice = core.mergeCallsWithExisting(result.merged, existing);
  assert.equal(twice.addedCount, 0, 'importing the same calls again adds nothing');
  assert.equal(twice.merged.length, 2);
});

test('mergeCallsWithExisting keeps different calls that share the same start and end (minute-rounded reports)', () => {
  const same = '2026-10-01T10:00:00.000Z';
  const incoming = [call('a', same, 3), call('b', same, 3), call('c', same, 3)];
  const result = core.mergeCallsWithExisting([], incoming);
  assert.equal(result.addedCount, 3, 'three real calls with identical times are all kept');
  assert.equal(result.skippedCount, 0);
});

test('restoring a backup on top of itself adds nothing, even with identical-time calls', () => {
  const same = '2026-10-01T10:00:00.000Z';
  const backup = [call('a', same, 3), call('b', same, 3), call('c', '2026-10-02T10:00:00.000Z', 5)];
  const first = core.mergeCallsWithExisting([], backup);
  assert.equal(first.merged.length, 3);
  const again = core.mergeCallsWithExisting(first.merged, backup);
  assert.equal(again.addedCount, 0);
  assert.equal(again.merged.length, 3);
});

test('importing matches one for one: only as many calls are skipped as the log already has', () => {
  const same = '2026-10-01T10:00:00.000Z';
  const existing = [call('a', same, 3)];
  const incoming = [call('x', same, 3), call('y', same, 3), call('z', same, 3)]; // new ids (for example from a CSV)
  const result = core.mergeCallsWithExisting(existing, incoming);
  assert.equal(result.skippedCount, 1, 'one matches the call that is already there');
  assert.equal(result.addedCount, 2, 'the other two are different calls and are kept');
  const twice = core.mergeCallsWithExisting(result.merged, incoming);
  assert.equal(twice.addedCount, 0, 'running the same import again still adds nothing');
});

test('mergeRatesWithExisting ignores duplicates (any capitalization), blank names and negative amounts', () => {
  const result = core.mergeRatesWithExisting(
    [{ name: 'A', amount: 0.1 }],
    [{ name: 'a', amount: 0.1 }, { name: 'B', amount: 0.2 }, { name: '', amount: 1 }, { name: 'C', amount: -1 }],
  );
  assert.deepEqual(plain(result.merged), [{ name: 'A', amount: 0.1 }, { name: 'B', amount: 0.2 }]);
  assert.equal(result.addedCount, 1);
  assert.equal(result.skippedCount, 3);
});

test('mergePaymentCyclesWithExisting does not duplicate a cycle with the same dates', () => {
  const cycle = { startDate: '2026-10-03T05:00:00.000Z', endDate: '2026-10-16T05:00:00.000Z', payDate: '2026-10-21T05:00:00.000Z' };
  const result = core.mergePaymentCyclesWithExisting([cycle], [cycle, { ...cycle, startDate: '2026-10-17T05:00:00.000Z' }]);
  assert.equal(result.addedCount, 1);
  assert.equal(result.merged.length, 2);
});

test('parseCsvText handles quotes, commas inside quotes, doubled quotes and line breaks', () => {
  const rows = plain(core.parseCsvText('a,b\r\n"x,1","he said ""hi"""\n"two\nlines",z\n'));
  assert.deepEqual(rows[0], ['a', 'b']);
  assert.deepEqual(rows[1], ['x,1', 'he said "hi"']);
  assert.deepEqual(rows[2], ['two\nlines', 'z']);
});

test('escapeCsvCell quotes only when needed and doubles inner quotes', () => {
  assert.equal(core.escapeCsvCell('plain'), 'plain');
  assert.equal(core.escapeCsvCell('a,b'), '"a,b"');
  assert.equal(core.escapeCsvCell('say "hi"'), '"say ""hi"""');
});

test('escapeHTML neutralizes markup so notes can never inject HTML', () => {
  assert.equal(core.escapeHTML('<b onclick="x">&</b>'), '&lt;b onclick=&quot;x&quot;&gt;&amp;&lt;/b&gt;');
});

test('formatTime and formatEarnings give the formats shown on screen', () => {
  assert.equal(core.formatTime(3725000), '01:02:05');
  assert.equal(core.formatTime(0), '00:00:00');
  assert.equal(core.formatEarnings(12.3), '$12.30');
  assert.equal(core.formatEarnings('not a number'), '$0.00');
});

test('normalizeDailyGoal repairs bad stored values instead of breaking', () => {
  assert.deepEqual(plain(core.normalizeDailyGoal({ amount: '40', minutes: 240 })), { amount: 40, minutes: 240 });
  const broken = plain(core.normalizeDailyGoal(null));
  assert.equal(broken.amount, 0);
  assert.equal(broken.minutes, 0);
  const negative = plain(core.normalizeDailyGoal({ amount: -5, minutes: 'x' }));
  assert.ok(negative.amount >= 0 && negative.minutes >= 0);
});

test('getDayStartMs returns local midnight of the given day', () => {
  // Build the date inside the same VM realm, because the function checks `instanceof Date`.
  const noon = vm.runInContext('new Date(2026, 9, 16, 12, 34, 56)', sandbox);
  assert.equal(core.getDayStartMs(noon), new Date(2026, 9, 16).getTime());
});

test('describeBackupAge says "No backup yet", "Today", "Yesterday" or how many days ago', () => {
  const now = new Date(2026, 9, 28, 15, 0).getTime();
  const at = (days, hour = 9) => new Date(2026, 9, 28 - days, hour, 0).getTime();
  assert.equal(core.describeBackupAge(0, now), 'No backup yet');
  assert.equal(core.describeBackupAge(undefined, now), 'No backup yet');
  assert.equal(core.describeBackupAge('junk', now), 'No backup yet');
  assert.equal(core.describeBackupAge(at(0), now), 'Today');
  assert.equal(core.describeBackupAge(at(1, 23), now), 'Yesterday');
  assert.equal(core.describeBackupAge(at(12), now), '12 days ago');
  assert.equal(core.describeBackupAge(now + 5 * 3600000, now), 'Today', 'a clock set in the future never shows a negative age');
});

// --- Editing a call: times and rate (v1.8.8) ---
const at = (h, m, s = 0) => vm.runInContext(`new Date(2026, 9, 16, ${h}, ${m}, ${s})`, sandbox);
const day = at(0, 0);

test('resolveCallTimes: the duration moves the end when it was edited last', () => {
  const r = core.resolveCallTimes({ day, start: at(9, 0), end: at(9, 10), durationMs: 12 * 60000, lastEdited: 'duration' });
  assert.equal(r.end.getTime(), at(9, 12).getTime());
  assert.equal(r.start.getTime(), at(9, 0).getTime());
});

test('resolveCallTimes: start and end win when a time was edited last', () => {
  const r = core.resolveCallTimes({ day, start: at(9, 0), end: at(9, 15), durationMs: 10 * 60000, lastEdited: 'time' });
  assert.equal(r.end.getTime(), at(9, 15).getTime());
});

test('resolveCallTimes: a duration with only an end moves the start', () => {
  const r = core.resolveCallTimes({ day, start: null, end: at(10, 0), durationMs: 20 * 60000, lastEdited: 'duration' });
  assert.equal(r.start.getTime(), at(9, 40).getTime());
});

test('resolveCallTimes: an end earlier than the start means the next day', () => {
  const r = core.resolveCallTimes({ day, start: at(23, 50), end: at(0, 10), durationMs: 0, lastEdited: 'time' });
  assert.equal(r.end.getTime() - r.start.getTime(), 20 * 60000);
});

test('resolveCallTimes: a duration crossing midnight is respected', () => {
  const r = core.resolveCallTimes({ day, start: at(23, 50), end: at(0, 5), durationMs: 25 * 60000, lastEdited: 'duration' });
  assert.equal(r.end.getTime() - r.start.getTime(), 25 * 60000);
});

test('resolveCallTimes: only a duration places the call at noon of the chosen day', () => {
  const r = core.resolveCallTimes({ day, start: null, end: null, durationMs: 15 * 60000, lastEdited: 'duration' });
  assert.equal(r.start.getTime(), at(12, 0).getTime());
  assert.equal(r.end.getTime(), at(12, 15).getTime());
});

test('resolveCallTimes: nothing usable gives null', () => {
  assert.equal(core.resolveCallTimes({ day, start: null, end: null, durationMs: 0 }), null);
  assert.equal(core.resolveCallTimes({ day, start: at(9, 0), end: null, durationMs: 0 }), null);
});

test('formatDurationForInput writes HH:MM:SS and nothing for empty lengths', () => {
  assert.equal(core.formatDurationForInput(12 * 60000), '00:12:00');
  assert.equal(core.formatDurationForInput(3723000), '01:02:03');
  assert.equal(core.formatDurationForInput(0), '');
  assert.equal(core.formatDurationForInput(NaN), '');
});

test('resolveEditedCallRate: an edited call keeps the rate it was saved with', () => {
  const original = { rateName: 'Propio', rate: 0.12 };
  const current = { name: 'Propio', amount: 0.15 }; // the rate was raised later
  assert.equal(core.resolveEditedCallRate({ original, selectedRateName: 'Propio', selectedRate: current, touched: false }), 0.12);
});

test('resolveEditedCallRate: picking a rate on purpose uses its current amount, even the same one', () => {
  const original = { rateName: 'Propio', rate: 0.12 };
  assert.equal(core.resolveEditedCallRate({ original, selectedRateName: 'Voyce', selectedRate: { name: 'Voyce', amount: 0.1 }, touched: true }), 0.1);
  assert.equal(core.resolveEditedCallRate({ original, selectedRateName: 'Propio', selectedRate: { name: 'Propio', amount: 0.15 }, touched: true }), 0.15);
});

test('resolveEditedCallRate: a rate that no longer exists never becomes $0', () => {
  const original = { rateName: 'Old rate', rate: 0.2 };
  assert.equal(core.resolveEditedCallRate({ original, selectedRateName: 'Old rate', selectedRate: null, touched: false }), 0.2);
  assert.equal(core.resolveEditedCallRate({ original, selectedRateName: 'Old rate', selectedRate: null, touched: true }), 0.2);
});

test('resolveEditedCallRate: a new call uses the selected rate', () => {
  assert.equal(core.resolveEditedCallRate({ original: null, selectedRateName: 'Voyce', selectedRate: { name: 'Voyce', amount: 0.1 }, touched: false }), 0.1);
  assert.equal(core.resolveEditedCallRate({ original: null, selectedRateName: 'Gone', selectedRate: null, touched: false }), 0);
});
