import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankPlayersOfMonth, malaysiaMonth, monthBounds, MIN_ASSESSED_MATCHES } from '../lib/playerOfMonth.ts';

const r = (n: number) => ({ mechanics_score: n, macro_score: n, communication_score: n, role_execution_score: n, discipline_score: n, hero_pool_score: n });
const matches = [
  { id: 1, team: 'DAG Ladies', match_date: '2026-11-03' },
  { id: 2, team: 'DAG Ladies', match_date: '2026-11-10' },
  { id: 3, team: 'DAG Montrix', match_date: '2026-11-04' },
  { id: 4, team: 'DAG Montrix', match_date: '2026-11-12' },
  { id: 5, team: 'DAG Ladies', match_date: '2026-10-30' }, // previous month: ignored
];
const profiles = [
  { id: 1, team: 'DAG Ladies', ign: 'Alpha', role: 'Midlaner' },
  { id: 2, team: 'DAG Ladies', ign: 'Bravo', role: 'Jungler' },
  { id: 3, team: 'DAG Montrix', ign: 'Charlie', role: 'Roamer' },
  { id: 4, team: 'DAG Ladies', ign: 'Coachy', role: 'Coach' },
  { id: 5, team: 'DAG Montrix', ign: 'Delta', role: 'Goldlaner' },
];

test('month helpers use Malaysia time', () => {
  // 1 Dec 00:30 MYT is still 30 Nov in UTC
  assert.equal(malaysiaMonth(new Date('2026-11-30T16:30:00Z')), '2026-12');
  assert.equal(malaysiaMonth(new Date('2026-11-30T16:30:00Z'), -1), '2026-11');
  assert.equal(malaysiaMonth(new Date('2026-01-15T00:00:00Z'), -1), '2025-12');
  assert.deepEqual(monthBounds('2028-02'), { start: '2028-02-01', end: '2028-02-29' });
});

test('highest monthly overall evaluation wins; staff and under-rated players excluded', () => {
  const stats = [
    { match_id: 1, ign: 'Alpha', status: 'played', ...r(4) },
    { match_id: 2, ign: 'Alpha', status: 'played', ...r(4) },
    { match_id: 1, ign: 'Bravo', status: 'played', ...r(5) },          // only one rated match → not eligible
    { match_id: 2, ign: 'Bravo', status: 'absent' },
    { match_id: 3, ign: 'Charlie', status: 'played', ...r(5) },
    { match_id: 4, ign: 'Charlie', status: 'played', ...r(5) },
    { match_id: 1, ign: 'Coachy', status: 'played', ...r(5) },
    { match_id: 2, ign: 'Coachy', status: 'played', ...r(5) },
    { match_id: 5, ign: 'Delta', status: 'played', ...r(5) },          // wrong team + wrong month
  ];
  const res = rankPlayersOfMonth('2026-11', matches, stats, profiles);
  assert.equal(MIN_ASSESSED_MATCHES, 2);
  assert.equal(res.winner?.player.ign, 'Charlie');
  assert.equal(res.winner?.score, 5);
  assert.deepEqual(res.teamWinners.map((c) => c.player.ign), ['Charlie', 'Alpha']);
});

test('attendance over the month lowers the score of a player who missed matches', () => {
  const extra = [...matches, { id: 6, team: 'DAG Ladies', match_date: '2026-11-20' }];
  const stats = [
    { match_id: 1, ign: 'Alpha', status: 'played', ...r(4) },
    { match_id: 2, ign: 'Alpha', status: 'played', ...r(4) },
    { match_id: 6, ign: 'Alpha', status: 'absent' },
    { match_id: 1, ign: 'Bravo', status: 'played', ...r(4) },
    { match_id: 2, ign: 'Bravo', status: 'played', ...r(4) },
    { match_id: 6, ign: 'Bravo', status: 'bench' },
  ];
  const res = rankPlayersOfMonth('2026-11', extra, stats, profiles);
  assert.equal(res.winner?.player.ign, 'Bravo');
  assert.ok((res.teamWinners[0].score) > 4 * 0.7 + 1);
});

test('no qualifying players gives no winner', () => {
  const res = rankPlayersOfMonth('2026-11', matches, [{ match_id: 1, ign: 'Alpha', status: 'played', ...r(5) }], profiles);
  assert.equal(res.winner, null);
  assert.equal(res.teamWinners.length, 0);
});
