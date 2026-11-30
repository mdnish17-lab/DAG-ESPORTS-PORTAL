import { test } from 'node:test';
import assert from 'node:assert/strict';
import { opponentRecords, heroStats, filterMatches, displayHero, normalizeName } from '../lib/teamStats.ts';

const matches = [
  { id: 1, match_date: '2026-11-01', opponent_name: 'Team Alpha', match_type: 'Scrim', result: 'WIN', dag_score: 2, opponent_score: 0 },
  { id: 2, match_date: '2026-11-08', opponent_name: 'team alpha ', match_type: 'Tournament', result: 'LOSS', dag_score: 1, opponent_score: 2 },
  { id: 3, match_date: '2026-11-15', opponent_name: 'Bravo Esports', match_type: 'Scrim', result: 'WIN', dag_score: 2, opponent_score: 1 },
  { id: 4, match_date: '2026-08-01', opponent_name: 'Bravo Esports', match_type: 'Scrim', result: 'DRAW', dag_score: 1, opponent_score: 1 },
];

test('opponent names match regardless of case and spaces', () => {
  assert.equal(normalizeName('  Team   ALPHA '), 'team alpha');
  const recs = opponentRecords(matches);
  const alpha = recs.find((r) => normalizeName(r.opponent) === 'team alpha')!;
  assert.equal(alpha.played, 2);
  assert.equal(alpha.wins, 1);
  assert.equal(alpha.losses, 1);
  assert.equal(alpha.winRate, 50);
  assert.equal(alpha.gameDiff, 1);   // (2-0) + (1-2)
  assert.equal(alpha.lastResult, 'LOSS');
  assert.equal(alpha.lastDate, '2026-11-08');
});

test('records are sorted by matches played', () => {
  const recs = opponentRecords(matches);
  assert.equal(recs.length, 2);
  assert.equal(recs[0].played, 2);
  const bravo = recs.find((r) => r.opponent === 'Bravo Esports')!;
  assert.equal(bravo.draws, 1);
  assert.equal(bravo.winRate, 50);
});

test('hero stats count picks and the result of those matches', () => {
  const drafts = [
    { match_id: 1, side: 'dag' as const, kind: 'pick' as const, slot: 1, hero: 'lancelot', player_ign: 'Alpha' },
    { match_id: 2, side: 'dag' as const, kind: 'pick' as const, slot: 1, hero: 'Lancelot ', player_ign: 'Alpha' },
    { match_id: 3, side: 'dag' as const, kind: 'pick' as const, slot: 2, hero: 'Mathilda', player_ign: 'Bravo' },
    { match_id: 1, side: 'opponent' as const, kind: 'ban' as const, slot: 1, hero: 'Mathilda' },
    { match_id: 99, side: 'dag' as const, kind: 'pick' as const, slot: 1, hero: 'Ghost' }, // match not in list
  ];
  const picks = heroStats(matches, drafts, 'dag', 'pick');
  assert.equal(picks[0].hero, 'Lancelot');
  assert.equal(picks[0].played, 2);
  assert.equal(picks[0].winRate, 50);
  assert.deepEqual(picks[0].players, ['Alpha']);
  assert.equal(picks.length, 2);
  const bansAgainst = heroStats(matches, drafts, 'opponent', 'ban');
  assert.deepEqual(bansAgainst.map((h) => h.hero), ['Mathilda']);
});

test('filters by period and match type', () => {
  assert.equal(filterMatches(matches, { days: 30, type: 'all', today: '2026-11-30' }).length, 3);
  assert.equal(filterMatches(matches, { days: null, type: 'Scrim', today: '2026-11-30' }).length, 3);
  assert.equal(filterMatches(matches, { days: 30, type: 'Tournament', today: '2026-11-30' }).length, 1);
});

test('hero names are tidied for display', () => {
  assert.equal(displayHero('  yu   zhong '), 'Yu Zhong');
  assert.equal(displayHero("chang'e"), "Chang'e");
  assert.equal(displayHero('x.borg'), 'X.borg');
});
