import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WEEKLY_METRICS, weightedScore, weekStartOf, currentMalaysiaWeekStart,
  hasSixRatings, weeklyReviewsFromMatches, formatWeek,
} from '../lib/weeklyKpi.ts';

const allFives = { mechanics_score: 5, macro_score: 5, communication_score: 5, role_execution_score: 5, discipline_score: 5, hero_pool_score: 5 };
const allOnes = { mechanics_score: 1, macro_score: 1, communication_score: 1, role_execution_score: 1, discipline_score: 1, hero_pool_score: 1 };

test('KPI weights add up to exactly 100%', () => {
  const total = WEEKLY_METRICS.reduce((sum, m) => sum + m.weight, 0);
  assert.ok(Math.abs(total - 1) < 1e-9, `weights sum to ${total}`);
  assert.equal(WEEKLY_METRICS.length, 6);
});

test('weightedScore keeps the 1–5 scale', () => {
  assert.equal(weightedScore(allFives), 5);
  assert.equal(weightedScore(allOnes), 1);
});

test('weightedScore applies the workbook weights', () => {
  // Only Macro (25%) at 5, everything else at 1 → 1 + 4 × 0.25 = 2
  assert.ok(Math.abs(weightedScore({ ...allOnes, macro_score: 5 }) - 2) < 1e-9);
  // Only Discipline (10%) at 5 → 1 + 4 × 0.10 = 1.4
  assert.ok(Math.abs(weightedScore({ ...allOnes, discipline_score: 5 }) - 1.4) < 1e-9);
});

test('weekStartOf returns the Monday of the week (Mon–Sun weeks)', () => {
  assert.equal(weekStartOf('2026-11-30'), '2026-11-30'); // Monday
  assert.equal(weekStartOf('2026-12-06'), '2026-11-30'); // Sunday belongs to the same week
  assert.equal(weekStartOf('2026-12-07'), '2026-12-07'); // next Monday
  assert.equal(weekStartOf('2027-01-01'), '2026-12-28'); // across a year boundary
  assert.equal(weekStartOf('not-a-date'), '');
});

test('current week rolls over at Monday 00:00 Malaysia time, not UTC', () => {
  // Sunday 23:59 MYT = Sunday 15:59 UTC → still the old week
  assert.equal(currentMalaysiaWeekStart(new Date('2026-12-06T15:59:00Z')), '2026-11-30');
  // Monday 00:00 MYT = Sunday 16:00 UTC → new week already, though UTC is still Sunday
  assert.equal(currentMalaysiaWeekStart(new Date('2026-12-06T16:00:00Z')), '2026-12-07');
});

test('hasSixRatings only accepts whole numbers from 1 to 5 for every KPI', () => {
  assert.equal(hasSixRatings(allFives), true);
  assert.equal(hasSixRatings({ ...allFives, hero_pool_score: null }), false);
  assert.equal(hasSixRatings({ ...allFives, macro_score: 0 }), false);
  assert.equal(hasSixRatings({ ...allFives, macro_score: 6 }), false);
  assert.equal(hasSixRatings({ ...allFives, macro_score: 3.5 }), false);
  assert.equal(hasSixRatings({ ...allFives, macro_score: '4' }), false);
});

test('weekly reviews average only fully assessed, played matches per Monday week', () => {
  const stats = [
    { match_id: 1, status: 'played', ...allFives },
    { match_id: 2, status: 'played', ...allOnes },
    { match_id: 3, status: 'bench', ...allOnes },              // bench: ignored
    { match_id: 4, status: 'played', ...allOnes, macro_score: null }, // incomplete: ignored
    { match_id: 5, status: 'played', ...allFives },            // next week
    { match_id: 6, status: 'played', ...allFives },            // match date unknown: ignored
  ];
  const dates = { 1: '2026-11-30', 2: '2026-12-06', 3: '2026-12-01', 4: '2026-12-02', 5: '2026-12-07' };
  const weeks = weeklyReviewsFromMatches(stats, dates, 7, 'DAG Ladies');
  assert.deepEqual(weeks.map((w) => w.week_start), ['2026-11-30', '2026-12-07']);
  assert.equal(weeks[0].match_count, 2);
  assert.equal(weeks[0].macro_score, 3); // (5 + 1) / 2
  assert.equal(weeks[1].match_count, 1);
  assert.equal(weeks[1].player_id, 7);
  assert.equal(weeks[1].team, 'DAG Ladies');
});

test('weeks without assessed matches are left out, never filled with zero', () => {
  const weeks = weeklyReviewsFromMatches(
    [{ match_id: 1, status: 'absent' }, { match_id: 2, status: 'bench' }],
    { 1: '2026-11-30', 2: '2026-11-30' }, 1, 'DAG Ladies');
  assert.equal(weeks.length, 0);
});

test('legacy rows without a status count as played', () => {
  const weeks = weeklyReviewsFromMatches([{ match_id: 1, status: null, ...allFives }], { 1: '2026-11-30' }, 1, 'DAG Ladies');
  assert.equal(weeks.length, 1);
});

test('formatWeek shows a short date and passes bad input through', () => {
  assert.equal(formatWeek('2026-11-30'), '30 Nov');
  assert.equal(formatWeek('oops'), 'oops');
});
