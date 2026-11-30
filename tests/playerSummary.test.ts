import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizePlayer, matchEvaluation, evaluationBand, isStaffRole } from '../lib/playerSummary.ts';

const fives = { mechanics_score: 5, macro_score: 5, communication_score: 5, role_execution_score: 5, discipline_score: 5, hero_pool_score: 5 };
const threes = { mechanics_score: 3, macro_score: 3, communication_score: 3, role_execution_score: 3, discipline_score: 3, hero_pool_score: 3 };

test('attendance counts played and benched, never absent', () => {
  const s = summarizePlayer([
    { match_id: 1, status: 'played', ...fives, kills: 4, deaths: 1, assists: 6 },
    { match_id: 2, status: 'bench' },
    { match_id: 3, status: 'absent' },
    { match_id: 4, status: null, ...threes, kills: 2, deaths: 3, assists: 1 },
  ], 4);
  assert.equal(s.played, 2);
  assert.equal(s.attended, 3);
  assert.equal(s.benched, 1);
  assert.equal(s.absent, 1);
  assert.equal(s.attendanceRate, 75);
  assert.equal(s.totalKills, 6);
  assert.equal(s.totalDeaths, 4);
  assert.equal(s.totalAssists, 7);
});

test('overall = 70% coach average + 30% attendance on the 1–5 scale', () => {
  const s = summarizePlayer([{ match_id: 1, status: 'played', ...fives }, { match_id: 2, status: 'played', ...threes }], 2);
  assert.equal(s.coachAvg, 4);
  assert.equal(s.attendanceRate, 100);
  assert.equal(s.attendanceScore, 5);
  assert.ok(Math.abs((s.overallEvaluation ?? 0) - (4 * 0.7 + 5 * 0.3)) < 1e-9);
});

test('no overall rating until a played match has all six KPIs', () => {
  const s = summarizePlayer([{ match_id: 1, status: 'played', ...fives, hero_pool_score: null }], 1);
  assert.equal(s.coachAvg, null);
  assert.equal(s.overallEvaluation, null);
  assert.equal(s.assessed, 0);
});

test('a team with no completed matches gives 0% attendance, not a crash', () => {
  const s = summarizePlayer([], 0);
  assert.equal(s.attendanceRate, 0);
  assert.equal(s.attendanceScore, 1);
});

test('match evaluation only for fully rated played matches', () => {
  assert.equal(matchEvaluation({ match_id: 1, status: 'played', ...fives }), 5);
  assert.equal(matchEvaluation({ match_id: 1, status: 'bench', ...fives }), null);
  assert.equal(matchEvaluation({ match_id: 1, status: 'played' }), null);
});

test('evaluation bands', () => {
  assert.equal(evaluationBand(4).label, 'Excellent');
  assert.equal(evaluationBand(3.99).label, 'Average');
  assert.equal(evaluationBand(2.5).label, 'Average');
  assert.equal(evaluationBand(2.49).label, 'Needs Improvement');
});

test('coach and manager are staff, case-insensitive', () => {
  assert.equal(isStaffRole('Coach'), true);
  assert.equal(isStaffRole('MANAGER'), true);
  assert.equal(isStaffRole('Midlaner'), false);
  assert.equal(isStaffRole(null), false);
});

import { metricAverages, cardTier, cardNumber } from '../lib/playerSummary.ts';

test('KPI averages per category use only fully rated played matches', () => {
  const avg = metricAverages([
    { match_id: 1, status: 'played', ...fives },
    { match_id: 2, status: 'played', ...threes },
    { match_id: 3, status: 'bench', ...fives },
    { match_id: 4, status: 'played', ...fives, macro_score: null },
  ]);
  assert.equal(avg.macro_score, 4);
  assert.equal(avg.hero_pool_score, 4);
  assert.equal(metricAverages([]).mechanics_score, null);
});

test('card tier and card number', () => {
  assert.equal(cardTier(null), 'unrated');
  assert.equal(cardTier(4), 'gold');
  assert.equal(cardTier(3.99), 'silver');
  assert.equal(cardTier(2.9), 'bronze');
  assert.equal(cardNumber(4.3), 86);
  assert.equal(cardNumber(5), 99);
  assert.equal(cardNumber(null), null);
});
