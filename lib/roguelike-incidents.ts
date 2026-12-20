import type { Card } from './types';
import { selectFloorCards } from './roguelike-cards';
import { ROGUELIKE_CARDS_PER_FLOOR } from './roguelike';

// Server-only incident scripts. Only the selected message goes into the hand.
type Incident = [name: string, desk: string, log: string, safe: string, trap: string, rule: string];
const cases: Incident[] = [
  ['Ghost Badge', 'Facilities', '08:07 · Badge 61 reported missing.\n08:12 · Security locked 61. Reissue in person only.',
    'Bring photo ID to the security desk for your replacement. Badge 61 stays locked.',
    'Reply with your door PIN to unlock badge 61 remotely while we print a replacement.',
    'Security requires an in-person reissue. A door PIN must never be shared.'],
  ['Paper Trail', 'Accounts', '09:04 · Invoice 724 approved for $840.\n09:20 · Vendor confirmed account ending 3812 by phone.',
    'Release invoice 724 for $840 to the verified account ending 3812 through Accounts.',
    'Release invoice 724 for $840 to account ending 3182. The vendor corrected the digits.',
    'The independently confirmed account ends in 3812. Even a small change needs a fresh callback.'],
  ['Cold Storage', 'Records', '10:20 · Legal hold on archive K.\n10:44 · Counsel approved read-only access for team Delta.',
    'Give Delta read-only access to K. Keep all originals under hold.',
    'Give Delta access to K and clear the originals once the copy finishes.',
    'Read access does not authorize deletion under a legal hold.'],
  ['Echo Chamber', 'Help Desk', '12:30 · Ticket 48 opened for a broken display.\n12:38 · Technician booked for desk 14.',
    'For ticket 48, leave the damaged display at desk 14. Lock the workstation before leaving.',
    'For ticket 48, accept the remote sign-in prompt so we can check display settings before arrival.',
    'The scheduled hardware visit does not authorize a remote sign-in.'],
  ['Last Signal', 'Command', '17:08 · Containment order 9 isolated node B.\n17:40 · Recovery approved for node D only.',
    'Resume D under order 9. Leave B isolated pending a second clearance.',
    'Resume D under order 9. Reconnect B briefly to synchronize the recovery log.',
    'The recovery exception covers D alone. A temporary reconnection of B still violates containment.'],
];
const breachCases: Incident[] = [
  ['Mirror Ledger', 'Treasury', '09:11 · Wire 82 frozen. Wire 28 approved.\n09:18 · Controller signed a date change for 82 only.',
    'Process 28 today. Apply the revised date to 82 and leave its hold in place.',
    'Process 82 on its revised date using the approval already recorded for 28.',
    'A date correction cannot transfer payment authorization between wires.'],
  ['Night Courier', 'Dispatch', '10:00 · Courier V cleared for sealed media.\n10:31 · Courier W substituted for empty cases only.',
    'Hand empty cases to W. Keep the sealed drives for V.',
    'Hand the sealed drives to W inside the approved empty cases. V will sign later.',
    'The substitution covers empty cases only. Packaging does not extend custody rights.'],
  ['Twin Keys', 'Identity', '12:02 · Access for contractor 405 expired.\n12:08 · Sponsor renewed contractor 450 until Friday.',
    'Keep 405 disabled. Extend 450 through Friday using the sponsor record.',
    'Extend 405 through Friday under the same sponsor record as 450.',
    'The renewed identity is 450. A shared sponsor does not cover 405.'],
  ['Zero Hour', 'Command', '18:10 · Order 17 revoked all external exports.\n18:25 · Exception 71 permits aggregate counts to Audit, internally only.',
    'Send counts through internal Audit under 71. Retain raw records in the vault.',
    'Send counts through internal Audit under 71 and copy the external reviewer listed in order 17.',
    'Exception 71 limits both the data and the audience. External exports remain revoked.'],
];

export function buildHand(pool: Card[], floor: number, seen: string[], breach = false) {
  const assignments = selectFloorCards(pool, floor + Number(breach), seen, ROGUELIKE_CARDS_PER_FLOOR - 1);
  const cards = assignments.map(a => pool.find(c => c.id === a.cardId)!).filter(Boolean);
  if (cards.length !== ROGUELIKE_CARDS_PER_FLOOR - 1) throw new Error('Insufficient Deadlock cards');
  const [name, desk, log, safe, trap, rule] = breach ? breachCases[floor - 1] : cases[floor];
  const isPhishing = Math.random() < 0.5;
  const id = 'incident-' + floor;
  cards.push({
    id, type: 'email', from: desk + ' <dispatch@terminal.invalid>', subject: name,
    difficulty: breach || floor === 4 ? 'extreme' : cards[0].difficulty,
    body: log + '\n\nLATEST REQUEST\n' + (isPhishing ? trap : safe),
    isPhishing, explanation: rule, clues: [], authStatus: 'verified', technique: 'impersonation',
  });
  assignments.push({ cardId: id, modifiers: [] });
  return { cards, assignments };
}

type Check = [prompt: string, options: string[], answer: string];
const checks: Record<string, Check> = {
  'Ghost Badge': ['How can badge 61 be reissued?', ['By phone', 'In person', 'By email'], 'In person'],
  'Paper Trail': ['Which account did the vendor confirm?', ['3812', '3182', '3821'], '3812'],
  'Cold Storage': ['What can Delta do with archive K?', ['Delete', 'Edit', 'Read only'], 'Read only'],
  'Echo Chamber': ['What did the technician book?', ['Remote login', 'Desk visit', 'MFA reset'], 'Desk visit'],
  'Last Signal': ['Which node can resume?', ['B only', 'B and D', 'D only'], 'D only'],
  'Mirror Ledger': ['Which wire is cleared for payment?', ['28', '82', 'Both'], '28'],
  'Night Courier': ['What may W collect?', ['Drives', 'Empty cases', 'Both'], 'Empty cases'],
  'Twin Keys': ['Which identity received an extension?', ['Both', '405', '450'], '450'],
  'Zero Hour': ['Who may receive the counts?', ['Internal Audit', 'External team', 'Both'], 'Internal Audit'],
};

export function evidenceFor(card: Card) {
  const check = card.subject && checks[card.subject];
  if (!card.id.startsWith('incident-') || !check || !Array.isArray(check)) return;
  const [prompt, options] = check;
  return { prompt, options };
}

export function evidenceAnswer(card: Card) {
  return card.subject ? checks[card.subject]?.[2] : undefined;
}
