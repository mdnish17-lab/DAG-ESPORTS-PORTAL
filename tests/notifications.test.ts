import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reminderDue, resultMessage, reminderMessage, malaysiaClock, scheduledMessage } from '../lib/notificationMessages.ts';

// 2026-12-05 20:00 Malaysia time = 12:00 UTC
const at = (myTime: string, date = '2026-12-05') => new Date(`${date}T${myTime}:00+08:00`);

test('reminder window: from 1 hour before until the start, Malaysia time', () => {
  const m = { match_date: '2026-12-05', match_time: '20:00:00' };
  assert.equal(reminderDue(m, at('18:55')), false);
  assert.equal(reminderDue(m, at('19:00')), true);
  assert.equal(reminderDue(m, at('19:45')), true);
  assert.equal(reminderDue(m, at('20:00')), false);
  assert.equal(reminderDue(m, at('19:30', '2026-12-04')), false); // wrong day
});

test('reminder works for an early-morning match when UTC is still the previous day', () => {
  const m = { match_date: '2026-12-05', match_time: '00:30:00' };
  assert.equal(reminderDue(m, new Date('2026-12-04T16:00:00Z')), true); // 00:00 MYT on the 5th
});

test('matches without a time are reminded from 9 AM on the day', () => {
  const m = { match_date: '2026-12-05', match_time: null };
  assert.equal(reminderDue(m, at('08:50')), false);
  assert.equal(reminderDue(m, at('09:00')), true);
  assert.equal(reminderDue(m, at('21:00')), true);
});

test('malaysiaClock', () => {
  const c = malaysiaClock(new Date('2026-11-30T16:30:00Z'));
  assert.equal(c.date, '2026-12-01');
  assert.equal(c.minutes, 30);
  assert.equal(c.day, 1);
  assert.equal(c.month, '2026-12');
});

test('result message wording and link', () => {
  const msg = resultMessage({ id: 9, team: 'DAG Valkyrie', opponent_name: 'Team X', match_type: 'Tournament', match_date: '2026-12-05', result: 'WIN', dag_score: 2, opponent_score: 1 });
  assert.equal(msg.title, '🏆 VICTORY · DAG Valkyrie 2–1');
  assert.equal(msg.url, '/team-performance?team=DAG%20Valkyrie');
  assert.equal(msg.tag, 'result-9');
});

test('reminder and schedule messages show 12-hour time', () => {
  const m = { id: 3, team: 'DAG Ladies', opponent_name: 'Alpha', match_date: '2026-12-05', match_time: '20:30:00', match_type: 'Scrim' };
  assert.match(reminderMessage(m).body, /Starts at 8:30 PM · Scrim/);
  assert.match(scheduledMessage(m).body, /Sat 5 Dec · 8:30 PM · Scrim/);
});
