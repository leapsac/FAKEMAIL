import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTimestampFromParts,
  getEffectiveMessageTimestamp,
  resolveMessageParticipants,
} from './dateTimeUtils';
import {
  DateTimeSettings,
  MailMessage,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';

const baseSettings: DateTimeSettings = {
  dateFormat: 'MMM D, YYYY',
  timeFormat: '12h',
  useCustomTimestamp: false,
  customDate: '2026-12-05',
  customTime: '14:30',
};

test('formatTimestampFromParts formats 12h and 24h and multiple date styles', () => {
  const f1 = formatTimestampFromParts(
    { year: 2026, monthIndex: 11, day: 5, hours: 14, minutes: 5 },
    'MMM D, YYYY',
    '12h'
  );
  assert.equal(f1.shortTime, 'Dec 5, 2026, 2:05 PM');

  const f2 = formatTimestampFromParts(
    { year: 2026, monthIndex: 11, day: 5, hours: 14, minutes: 5 },
    'DD/MM/YYYY',
    '24h'
  );
  assert.equal(f2.shortTime, '05/12/2026, 14:05');

  const f3 = formatTimestampFromParts(
    { year: 2026, monthIndex: 11, day: 5, hours: 9, minutes: 15 },
    'YYYY-MM-DD',
    '24h'
  );
  assert.equal(f3.shortTime, '2026-12-05, 09:15');
});

test('getEffectiveMessageTimestamp prioritizes manual text, per-message custom, global custom, then local now', () => {
  const fixedNow = new Date(2026, 11, 5, 10, 0);

  const manual = getEffectiveMessageTimestamp(
    baseSettings,
    { manualText: 'Yesterday, 6:15 PM' },
    fixedNow
  );
  assert.equal(manual.shortTime, 'Yesterday, 6:15 PM');

  const perMsg = getEffectiveMessageTimestamp(
    baseSettings,
    { useCustom: true, date: '2026-11-20', time: '08:05' },
    fixedNow
  );
  assert.equal(perMsg.shortTime, 'Nov 20, 2026, 8:05 AM');

  const globalCustom = getEffectiveMessageTimestamp(
    { ...baseSettings, useCustomTimestamp: true },
    undefined,
    fixedNow
  );
  assert.equal(globalCustom.shortTime, 'Dec 5, 2026, 2:30 PM');

  const localNow = getEffectiveMessageTimestamp(baseSettings, undefined, fixedNow);
  assert.equal(localNow.shortTime, 'Dec 5, 2026, 10:00 AM');
});

test('resolveMessageParticipants dynamically syncs updated profile name, email, and avatar', () => {
  const profiles: Record<ParticipantId, ParticipantProfile> = {
    sunny: {
      id: 'sunny',
      name: 'Sunny Rajput',
      email: 'sunny@example.com',
      avatarUrl: 'data:image/png;base64,SUNNY',
      accentColor: '#0b57d0',
    },
    john: {
      id: 'john',
      name: 'Johnathan Roy',
      email: 'john.roy@newdomain.io',
      avatarUrl: 'data:image/png;base64,JOHN_NEW',
      accentColor: '#188038',
    },
  };

  const msg: MailMessage = {
    id: 'm1',
    senderProfileId: 'john',
    recipientProfileId: 'sunny',
    senderName: 'John Roy',
    senderEmail: 'john@example.com',
    recipientSummary: 'to Sunny',
    toEmails: ['sunny@example.com'],
    timestamp: 'Dec 5, 2026, 9:45 AM',
    shortTime: 'Dec 5, 2026, 9:45 AM',
    bodyParagraphs: ['Hello Sunny'],
  };

  const resolved = resolveMessageParticipants(msg, profiles);
  assert.equal(resolved.senderName, 'Johnathan Roy');
  assert.equal(resolved.senderEmail, 'john.roy@newdomain.io');
  assert.equal(resolved.senderAvatar, 'data:image/png;base64,JOHN_NEW');
  assert.equal(resolved.recipientSummary, 'to Sunny');
  assert.deepEqual(resolved.toEmails, ['sunny@example.com']);

  // Sunny perspective: message from John -> Sunny renders "to me"
  const sunnyViewingJohnMsg = resolveMessageParticipants(msg, profiles, 'sunny');
  assert.equal(sunnyViewingJohnMsg.recipientSummary, 'to me');
  assert.equal(sunnyViewingJohnMsg.senderName, 'Johnathan Roy');
  assert.deepEqual(sunnyViewingJohnMsg.toEmails, ['sunny@example.com']);

  // Client (John) perspective: own message from John -> Sunny renders "to Sunny"
  const johnViewingOwnMsg = resolveMessageParticipants(msg, profiles, 'john');
  assert.equal(johnViewingOwnMsg.recipientSummary, 'to Sunny');

  // Client (John) perspective: message from Sunny -> John renders "to me"
  const replyFromSunny: MailMessage = {
    id: 'm2',
    senderProfileId: 'sunny',
    recipientProfileId: 'john',
    senderName: 'Sunny Rajput',
    senderEmail: 'sunny@example.com',
    recipientSummary: 'to John',
    toEmails: ['john.roy@newdomain.io'],
    timestamp: 'Dec 5, 2026, 9:50 AM',
    shortTime: 'Dec 5, 2026, 9:50 AM',
    bodyParagraphs: ['Got it, John'],
  };
  const johnViewingSunnyMsg = resolveMessageParticipants(
    replyFromSunny,
    profiles,
    'john'
  );
  assert.equal(johnViewingSunnyMsg.recipientSummary, 'to me');
  const sunnyViewingOwnMsg = resolveMessageParticipants(
    replyFromSunny,
    profiles,
    'sunny'
  );
  assert.equal(sunnyViewingOwnMsg.recipientSummary, 'to Johnathan');
});
