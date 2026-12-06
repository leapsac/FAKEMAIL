import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PROFILES,
  INITIAL_THREADS,
  SHARED_THREAD_ID,
} from '../data/demoEmails';
import { ParticipantId } from '../types/mail';
import {
  appendReplyToThread,
  archiveThreads,
  buildDualProfileMessage,
  computeFolderCounts,
  createSentThread,
  filterThreads,
  moveThreadsToFolder,
  removeLabelFromThread,
  setThreadsReadState,
  toggleThreadStar,
  updateMessageTimestamp,
} from './mailLogic';

test('filterThreads returns primary inbox threads sorted newest first', () => {
  const result = filterThreads(INITIAL_THREADS, {
    folder: 'inbox',
    activeLabel: null,
    inboxCategory: 'primary',
    searchQuery: '',
  });
  assert.ok(result.length >= 6);
  assert.equal(result[0].id, SHARED_THREAD_ID);
  assert.equal(result[1].id, 'thread-analytik-raj');
  assert.ok(result.every((t) => t.folder === 'inbox' && (t.category ?? 'primary') === 'primary'));
});

test('filterThreads searches across subject, sender, and body text', () => {
  const bySubject = filterThreads(INITIAL_THREADS, {
    folder: 'inbox',
    activeLabel: null,
    inboxCategory: 'primary',
    searchQuery: 'Fintech Nigeria',
  });
  assert.equal(bySubject.length, 1);
  assert.equal(bySubject[0].id, 'thread-analytik-raj');

  const byBody = filterThreads(INITIAL_THREADS, {
    folder: 'inbox',
    activeLabel: null,
    inboxCategory: 'primary',
    searchQuery: 'zero SEO structure',
  });
  assert.equal(byBody.length, 1);
  assert.equal(byBody[0].id, 'thread-analytik-raj');
});

test('computeFolderCounts accurately counts unread inbox, starred, drafts, and purchases', () => {
  const counts = computeFolderCounts(INITIAL_THREADS);
  assert.equal(counts.primaryUnread, 3);
  assert.equal(counts.promotionsUnread, 1);
  assert.equal(counts.inboxUnread, 4);
  assert.equal(counts.starredCount, 3);
  assert.equal(counts.draftsCount, 1);
  assert.equal(counts.purchasesCount, 2);
});

test('toggleThreadStar and setThreadsReadState update state immutably', () => {
  const toggled = toggleThreadStar(INITIAL_THREADS, 'thread-elena-q4');
  const elena = toggled.find((t) => t.id === 'thread-elena-q4');
  assert.equal(elena?.isStarred, true);

  const markedRead = setThreadsReadState(toggled, ['thread-elena-q4'], false);
  const elenaRead = markedRead.find((t) => t.id === 'thread-elena-q4');
  assert.equal(elenaRead?.isUnread, false);
});

test('archiveThreads and moveThreadsToFolder remove Inbox label and relocate thread', () => {
  const archived = archiveThreads(INITIAL_THREADS, ['thread-analytik-raj']);
  const rajArchived = archived.find((t) => t.id === 'thread-analytik-raj');
  assert.ok(rajArchived);
  assert.ok(!rajArchived.labels.includes('Inbox'));

  const trashed = moveThreadsToFolder(INITIAL_THREADS, ['thread-elena-q4'], 'trash');
  const elenaTrash = trashed.find((t) => t.id === 'thread-elena-q4');
  assert.equal(elenaTrash?.folder, 'trash');
});

test('removeLabelFromThread removes specific label cleanly', () => {
  const updated = removeLabelFromThread(
    INITIAL_THREADS,
    'thread-analytik-raj',
    'hot conversation'
  );
  const raj = updated.find((t) => t.id === 'thread-analytik-raj');
  assert.deepEqual(raj?.labels, ['Inbox']);
});

test('appendReplyToThread, updateMessageTimestamp, and createSentThread build valid threads', () => {
  const replied = appendReplyToThread(INITIAL_THREADS, SHARED_THREAD_ID, {
    id: 'msg-test-reply',
    senderProfileId: 'sunny',
    senderName: 'Sunny Rajput',
    senderEmail: 'sunny@example.com',
    recipientSummary: 'to John',
    toEmails: ['john@example.com'],
    timestamp: 'Sat, Dec 5, 2026, 9:50 AM',
    shortTime: 'Dec 5, 2026, 9:50 AM',
    bodyParagraphs: ['Hi John, how are you?'],
  });
  const shared = replied.find((t) => t.id === SHARED_THREAD_ID);
  assert.equal(shared?.messages.length, 2);

  const retimed = updateMessageTimestamp(replied, SHARED_THREAD_ID, 'msg-test-reply', {
    timestamp: 'Mon, Dec 7, 2026, 11:30 AM',
    shortTime: 'Dec 7, 2026, 11:30 AM',
    manualTimestampOverride: 'Dec 7, 2026, 11:30 AM',
    dateLabel: 'Dec 7',
  });
  const sharedRetimed = retimed.find((t) => t.id === SHARED_THREAD_ID);
  assert.equal(sharedRetimed?.messages[1].shortTime, 'Dec 7, 2026, 11:30 AM');
  assert.equal(sharedRetimed?.dateLabel, 'Dec 7');

  const sent = createSentThread(retimed, {
    to: 'john@example.com',
    subject: 'Follow-up Leads',
    body: 'First paragraph.\n\nSecond paragraph.',
    senderName: 'Sunny Rajput',
    senderEmail: 'sunny@example.com',
  });
  assert.equal(sent.folder, 'sent');
  assert.equal(sent.messages[0].bodyParagraphs.length, 2);
});

test('buildDualProfileMessage strictly derives sender & recipient from activeProfileId across repeated switches', () => {
  let threads = INITIAL_THREADS;
  const sequence: ParticipantId[] = ['sunny', 'john', 'sunny', 'john', 'sunny', 'john'];

  sequence.forEach((pid, idx) => {
    const msg = buildDualProfileMessage({
      id: `msg-seq-${idx}`,
      activeProfileId: pid,
      profiles: INITIAL_PROFILES,
      bodyParagraphs: [`Turn ${idx} from ${pid}`],
      timestamp: `Dec 5, 2026, 10:0${idx} AM`,
      shortTime: `Dec 5, 2026, 10:0${idx} AM`,
      isSharedThread: true,
    });
    threads = appendReplyToThread(threads, SHARED_THREAD_ID, msg, 'Dec 5');
  });

  const shared = threads.find((t) => t.id === SHARED_THREAD_ID)!;
  assert.equal(shared.messages.length, 7);

  for (let idx = 0; idx < sequence.length; idx++) {
    const pid = sequence[idx];
    const expectedOther: ParticipantId = pid === 'sunny' ? 'john' : 'sunny';
    const m = shared.messages[idx + 1];
    assert.equal(m.senderProfileId, pid);
    assert.equal(m.senderName, INITIAL_PROFILES[pid].name);
    assert.equal(m.senderEmail, INITIAL_PROFILES[pid].email);
    assert.equal(m.recipientProfileId, expectedOther);
    assert.deepEqual(m.toEmails, [INITIAL_PROFILES[expectedOther].email]);
  }
});
