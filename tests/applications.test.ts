import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teamShort, cleanLocalNumber, fullPhone, whatsappNumber, whatsappLink, prettyPhone, socialUrl, validDiscord } from '../lib/applications.ts';

test('phone numbers from all four countries become clean international numbers', () => {
  assert.equal(fullPhone('60', '012-345 6789'), '+60123456789');
  assert.equal(fullPhone('62', '0812 3456 7890'), '+6281234567890');
  assert.equal(fullPhone('65', '8123 4567'), '+6581234567');
  assert.equal(fullPhone('63', '0917 123 4567'), '+639171234567');
  assert.equal(cleanLocalNumber('+60 12 345 6789', '60'), '123456789');
});

test('WhatsApp links work for new and older phone formats', () => {
  assert.equal(whatsappNumber('+6281234567890'), '6281234567890');
  assert.equal(whatsappNumber('0123456789'), '60123456789');
  assert.equal(whatsappNumber('60123456789'), '60123456789');
  assert.equal(whatsappNumber(''), '');
  assert.match(whatsappLink('+6581234567', 'Aisy'), /^https:\/\/wa\.me\/6581234567\?text=Hi%20Aisy/);
  assert.equal(prettyPhone('+60123456789'), '+60 12-345 6789');
});

test('social handles and links become safe profile links', () => {
  assert.equal(socialUrl('tiktok', '@aisy.dag'), 'https://www.tiktok.com/@aisy.dag');
  assert.equal(socialUrl('instagram', 'aisy.esports'), 'https://www.instagram.com/aisy.esports');
  assert.equal(socialUrl('threads', 'https://www.threads.net/@aisy'), 'https://www.threads.net/@aisy');
  assert.equal(socialUrl('facebook', 'https://evil.example/x'), '');
  assert.equal(socialUrl('facebook', 'javascript:alert(1)'), '');
  assert.equal(socialUrl('instagram', 'two words'), '');
  assert.equal(validDiscord('@ryzen.mlbb'), true);
  assert.equal(validDiscord('a'), false);
});

test('team short codes', () => {
  assert.equal(teamShort('DAG Esports'), 'DAGE');
  assert.equal(teamShort('DAG Inferyx'), 'DAGI');
  assert.equal(teamShort('DAG Junior'), 'DAGJr');
  assert.equal(teamShort('DAG Valkyrie'), 'DAGV');
  assert.equal(teamShort('Any team'), 'Any team');
});

test('accepted applicants carry their details to the roster', async () => {
  const { rosterDraftFrom } = await import('../lib/applications.ts');
  const p = rosterDraftFrom({ kind: 'recruitment', display_name: 'Ryzen', real_name: 'Muhammad Aiman', birth_date: '2005-03-14', town: 'Shah Alam', state: 'Selangor', team: 'DAG Junior', player_role: 'Midlaner', mlbb_id: '123456789', server_id: '1234', favourite_heroes: 'Valentina, Xavier', achievements: 'Champion' });
  assert.deepEqual(p, { team: 'DAG Junior', role: 'Midlaner', ign: 'Ryzen', full_name: 'Muhammad Aiman', date_of_birth: '2005-03-14', stay: 'Shah Alam, Selangor', mlbb_id: '123456789', mlbb_server: '1234', main_hero: 'VALENTINA', achievements: 'Champion' });
  assert.equal(rosterDraftFrom({ kind: 'recruitment', team: 'Any team', player_role: 'Flex' }).team, '');
  assert.equal(rosterDraftFrom({ kind: 'recruitment', team: 'Any team', player_role: 'Flex' }).role, '');
  const c = rosterDraftFrom({ kind: 'coach', display_name: 'Nick', staff: { ign: 'Aisy' }, team: 'DAG Ladies', mlbb_id: '9', server_id: '8' });
  assert.equal(c.role, 'Coach'); assert.equal(c.ign, 'Aisy'); assert.equal(c.team, 'DAG Ladies'); assert.equal(c.mlbb_id, '9');
  const m = rosterDraftFrom({ kind: 'manager', display_name: 'Kai', staff: { ign: '' }, mlbb_id: '5' });
  assert.equal(m.role, 'Manager'); assert.equal(m.ign, 'Kai'); assert.equal(m.mlbb_id, ''); assert.equal(m.team, '');
});

test('inbox shows when an application was sent', async () => {
  const { timeAgo, sentAt } = await import('../lib/recruitmentInbox.ts');
  const now = new Date('2026-12-18T05:46:00Z');
  assert.equal(timeAgo('2026-12-18T05:45:40Z', now), 'just now');
  assert.equal(timeAgo('2026-12-18T05:30:00Z', now), '16 min ago');
  assert.equal(timeAgo('2026-12-18T03:42:00Z', now), '2 hours ago');
  assert.equal(timeAgo('2026-12-17T04:00:00Z', now), 'yesterday');
  assert.equal(timeAgo('2026-12-14T08:20:00Z', now), '4 days ago');
  assert.equal(timeAgo('2026-11-27T08:20:00Z', now), '3 weeks ago');
  assert.match(sentAt('2026-12-18T03:42:00Z'), /18 Dec 2026, 11:42\s?am/i);
});

test('names and places get neat capitals', async () => {
  const { tidyName } = await import('../lib/applications.ts');
  assert.equal(tidyName('Muhammad Izz Syahmi bin mujahidatul nurullah'), 'Muhammad Izz Syahmi bin Mujahidatul Nurullah');
  assert.equal(tidyName('MUHAMMAD KHAIRUL IMRAN BIN KHAIRUDIN'), 'Muhammad Khairul Imran bin Khairudin');
  assert.equal(tidyName('nur aisyah BINTI rahman'), 'Nur Aisyah binti Rahman');
  assert.equal(tidyName('  melaka   tengah '), 'Melaka Tengah');
  assert.equal(tidyName("siti nur'ain"), "Siti Nur'Ain");
  assert.equal(tidyName('kuala-lumpur'), 'Kuala-Lumpur');
  assert.equal(tidyName('090728040171'), '090728040171');
  assert.equal(tidyName(''), '');
});

test('whatsapp message uses reviewer role, position and Discord link', async () => {
  const { whatsappMessage } = await import('../lib/applications.ts');
  const m = whatsappMessage('Aisy', 'coach', 'player (Jungler)', 'https://x.app/discord');
  assert.equal(m, "Hi Aisy, I'm DAG's Coach. Thanks for applying to DE ANT GAMING as a player (Jungler)! We've received your application and would like to get to know you a bit more. Are you free for a short chat this week? Meanwhile, join our Discord: https://x.app/discord");
  assert.match(whatsappLink('+6581234567', 'Aisy', m), /text=Hi%20Aisy%2C%20I'm%20DAG's%20Coach/);
});
