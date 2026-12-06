import {
  AdvancedSearchFilters,
  EmailThread,
  FolderId,
  InboxCategory,
  MailMessage,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';

export interface ThreadFilterCriteria {
  folder: FolderId;
  activeLabel: string | null;
  inboxCategory: InboxCategory;
  searchQuery: string;
  advancedFilters?: AdvancedSearchFilters;
  activeProfileId?: ParticipantId;
}

export function isThreadUnreadForProfile(
  thread: EmailThread,
  activeProfileId?: ParticipantId
): boolean {
  if (Array.isArray(thread.unreadFor)) {
    if (!activeProfileId) return thread.unreadFor.length > 0;
    return thread.unreadFor.includes(activeProfileId);
  }
  return thread.isUnread;
}

export function isThreadInInboxForProfile(
  thread: EmailThread,
  activeProfileId?: ParticipantId
): boolean {
  if (
    thread.folder === 'trash' ||
    thread.folder === 'spam' ||
    thread.folder === 'snoozed' ||
    (thread.folder as string) === 'all_mail'
  ) {
    return false;
  }
  if (Array.isArray(thread.inboxFor)) {
    if (!activeProfileId) return thread.inboxFor.length > 0;
    return thread.inboxFor.includes(activeProfileId);
  }
  return thread.folder === 'inbox';
}

export function isThreadInSentForProfile(
  thread: EmailThread,
  activeProfileId?: ParticipantId
): boolean {
  if (thread.folder === 'trash' || thread.folder === 'spam') {
    return false;
  }
  if (Array.isArray(thread.sentFor)) {
    if (!activeProfileId) return thread.sentFor.length > 0;
    return thread.sentFor.includes(activeProfileId);
  }
  return thread.folder === 'sent';
}

export function isThreadVisibleToProfile(
  thread: EmailThread,
  activeProfileId?: ParticipantId
): boolean {
  if (!activeProfileId) return true;
  if (!Array.isArray(thread.inboxFor) && !Array.isArray(thread.sentFor)) {
    return true;
  }
  return (
    (thread.inboxFor?.includes(activeProfileId) ?? false) ||
    (thread.sentFor?.includes(activeProfileId) ?? false)
  );
}

export function matchesAdvancedFilters(
  thread: EmailThread,
  filters?: AdvancedSearchFilters
): boolean {
  if (!filters) return true;
  const fromNeedle = filters.from.trim().toLowerCase();
  const toNeedle = filters.to.trim().toLowerCase();
  const subjectNeedle = filters.subject.trim().toLowerCase();
  const wordsNeedle = filters.hasWords.trim().toLowerCase();

  if (fromNeedle) {
    const hasFrom = thread.messages.some(
      (m) =>
        m.senderName.toLowerCase().includes(fromNeedle) ||
        m.senderEmail.toLowerCase().includes(fromNeedle)
    );
    if (!hasFrom) return false;
  }

  if (toNeedle) {
    const hasTo = thread.messages.some((m) =>
      m.toEmails.some((e) => e.toLowerCase().includes(toNeedle))
    );
    if (!hasTo) return false;
  }

  if (subjectNeedle && !thread.subject.toLowerCase().includes(subjectNeedle)) {
    return false;
  }

  if (wordsNeedle) {
    const fullText = [
      thread.subject,
      thread.snippet,
      ...thread.messages.flatMap((m) => m.bodyParagraphs),
    ]
      .join(' ')
      .toLowerCase();
    if (!fullText.includes(wordsNeedle)) return false;
  }

  if (filters.hasAttachment && !thread.hasAttachments) {
    return false;
  }

  return true;
}

export function filterThreads(
  threads: EmailThread[],
  criteria: ThreadFilterCriteria
): EmailThread[] {
  const query = criteria.searchQuery.trim().toLowerCase();
  const hasAdvanced =
    criteria.advancedFilters &&
    Boolean(
      criteria.advancedFilters.from.trim() ||
        criteria.advancedFilters.to.trim() ||
        criteria.advancedFilters.subject.trim() ||
        criteria.advancedFilters.hasWords.trim() ||
        criteria.advancedFilters.hasAttachment
    );

  return threads
    .filter((thread) => {
      // Search overrides folder/category scoping (except trash/spam unless explicitly there)
      if (query || hasAdvanced) {
        if (!isThreadVisibleToProfile(thread, criteria.activeProfileId)) {
          return false;
        }
        if (thread.folder === 'trash' || thread.folder === 'spam') {
          if (criteria.folder !== thread.folder) return false;
        }
        if (query) {
          const haystack = [
            thread.subject,
            thread.snippet,
            ...thread.labels,
            ...thread.messages.flatMap((m) => [
              m.senderName,
              m.senderEmail,
              ...m.toEmails,
              ...m.bodyParagraphs,
            ]),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return matchesAdvancedFilters(thread, criteria.advancedFilters);
      }

      if (criteria.activeLabel) {
        if (thread.folder === 'trash' || thread.folder === 'spam') return false;
        if (!isThreadVisibleToProfile(thread, criteria.activeProfileId)) {
          return false;
        }
        return thread.labels.some(
          (l) => l.toLowerCase() === criteria.activeLabel!.toLowerCase()
        );
      }

      switch (criteria.folder) {
        case 'inbox':
          return (
            isThreadInInboxForProfile(thread, criteria.activeProfileId) &&
            (thread.category ?? 'primary') === criteria.inboxCategory
          );
        case 'starred':
          return (
            thread.isStarred &&
            thread.folder !== 'trash' &&
            thread.folder !== 'spam' &&
            isThreadVisibleToProfile(thread, criteria.activeProfileId)
          );
        case 'snoozed':
          return (
            (thread.folder === 'snoozed' || Boolean(thread.isSnoozed)) &&
            isThreadVisibleToProfile(thread, criteria.activeProfileId)
          );
        case 'sent':
          return isThreadInSentForProfile(thread, criteria.activeProfileId);
        case 'drafts':
          return thread.folder === 'drafts';
        case 'mycrm':
          return Boolean(thread.isInMyCRM) && thread.folder !== 'trash';
        case 'all_files':
          return Boolean(thread.hasAttachments) && thread.folder !== 'trash';
        case 'purchases':
          return Boolean(thread.isPurchase) && thread.folder !== 'trash';
        case 'all_mail':
          return (
            thread.folder !== 'trash' &&
            thread.folder !== 'spam' &&
            isThreadVisibleToProfile(thread, criteria.activeProfileId)
          );
        case 'spam':
          return thread.folder === 'spam';
        case 'trash':
          return thread.folder === 'trash';
        default:
          return thread.folder === criteria.folder;
      }
    })
    .sort((a, b) => b.sortOrder - a.sortOrder);
}

export interface FolderCounts {
  inboxUnread: number;
  starredCount: number;
  snoozedCount: number;
  draftsCount: number;
  mycrmCount: number;
  purchasesCount: number;
  spamCount: number;
  primaryUnread: number;
  promotionsUnread: number;
  socialUnread: number;
}

export function computeFolderCounts(
  threads: EmailThread[],
  activeProfileId?: ParticipantId
): FolderCounts {
  let inboxUnread = 0;
  let starredCount = 0;
  let snoozedCount = 0;
  let draftsCount = 0;
  let mycrmCount = 0;
  let purchasesCount = 0;
  let spamCount = 0;
  let primaryUnread = 0;
  let promotionsUnread = 0;
  let socialUnread = 0;

  for (const t of threads) {
    if (
      isThreadInInboxForProfile(t, activeProfileId) &&
      isThreadUnreadForProfile(t, activeProfileId)
    ) {
      inboxUnread += 1;
      const cat = t.category ?? 'primary';
      if (cat === 'primary') primaryUnread += 1;
      if (cat === 'promotions') promotionsUnread += 1;
      if (cat === 'social') socialUnread += 1;
    }
    if (
      t.isStarred &&
      t.folder !== 'trash' &&
      t.folder !== 'spam' &&
      isThreadVisibleToProfile(t, activeProfileId)
    ) {
      starredCount += 1;
    }
    if (
      (t.folder === 'snoozed' || t.isSnoozed) &&
      t.folder !== 'trash' &&
      isThreadVisibleToProfile(t, activeProfileId)
    ) {
      snoozedCount += 1;
    }
    if (t.folder === 'drafts') {
      draftsCount += 1;
    }
    if (t.isInMyCRM && t.folder !== 'trash') {
      mycrmCount += 1;
    }
    if (t.isPurchase && t.folder !== 'trash') {
      purchasesCount += 1;
    }
    if (t.folder === 'spam') {
      spamCount += 1;
    }
  }

  return {
    inboxUnread,
    starredCount,
    snoozedCount,
    draftsCount,
    mycrmCount,
    purchasesCount,
    spamCount,
    primaryUnread,
    promotionsUnread,
    socialUnread,
  };
}

export function toggleThreadStar(
  threads: EmailThread[],
  threadId: string
): EmailThread[] {
  return threads.map((t) =>
    t.id === threadId ? { ...t, isStarred: !t.isStarred } : t
  );
}

export function setThreadsReadState(
  threads: EmailThread[],
  threadIds: string[],
  isUnread: boolean,
  activeProfileId?: ParticipantId
): EmailThread[] {
  const idSet = new Set(threadIds);
  return threads.map((t) => {
    if (!idSet.has(t.id)) return t;
    if (Array.isArray(t.unreadFor) && activeProfileId) {
      const nextUnreadFor = isUnread
        ? Array.from(new Set([...t.unreadFor, activeProfileId]))
        : t.unreadFor.filter((pid) => pid !== activeProfileId);
      return {
        ...t,
        unreadFor: nextUnreadFor,
        isUnread: nextUnreadFor.length > 0,
      };
    }
    return { ...t, isUnread };
  });
}

export function archiveThreads(
  threads: EmailThread[],
  threadIds: string[]
): EmailThread[] {
  const idSet = new Set(threadIds);
  return threads.map((t) =>
    idSet.has(t.id)
      ? {
          ...t,
          folder: 'all_mail' as unknown as EmailThread['folder'],
          labels: t.labels.filter((l) => l !== 'Inbox'),
        }
      : t
  );
}

export function moveThreadsToFolder(
  threads: EmailThread[],
  threadIds: string[],
  targetFolder: 'inbox' | 'spam' | 'trash' | 'snoozed',
  activeProfileId?: ParticipantId
): EmailThread[] {
  const idSet = new Set(threadIds);
  return threads.map((t) => {
    if (!idSet.has(t.id)) return t;
    const nextLabels =
      targetFolder === 'inbox'
        ? Array.from(new Set(['Inbox', ...t.labels]))
        : t.labels.filter((l) => l !== 'Inbox');
    const nextInboxFor =
      targetFolder === 'inbox' && Array.isArray(t.inboxFor) && activeProfileId
        ? Array.from(new Set([...t.inboxFor, activeProfileId]))
        : t.inboxFor;
    return {
      ...t,
      folder: targetFolder,
      isSnoozed: targetFolder === 'snoozed',
      labels: nextLabels,
      ...(nextInboxFor ? { inboxFor: nextInboxFor } : {}),
    };
  });
}

export function removeLabelFromThread(
  threads: EmailThread[],
  threadId: string,
  labelName: string
): EmailThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const nextLabels = t.labels.filter(
      (l) => l.toLowerCase() !== labelName.toLowerCase()
    );
    const nextFolder =
      labelName === 'Inbox' && t.folder === 'inbox'
        ? ('all_mail' as unknown as EmailThread['folder'])
        : t.folder;
    return { ...t, labels: nextLabels, folder: nextFolder };
  });
}

export function toggleLabelOnThread(
  threads: EmailThread[],
  threadId: string,
  labelName: string
): EmailThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const exists = t.labels.some(
      (l) => l.toLowerCase() === labelName.toLowerCase()
    );
    const nextLabels = exists
      ? t.labels.filter((l) => l.toLowerCase() !== labelName.toLowerCase())
      : [...t.labels, labelName];
    return { ...t, labels: nextLabels };
  });
}

export function appendReplyToThread(
  threads: EmailThread[],
  threadId: string,
  message: MailMessage,
  dateLabel?: string
): EmailThread[] {
  const maxOrder = threads.reduce((m, t) => Math.max(m, t.sortOrder), 100);
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const snippet = message.bodyParagraphs.join(' ').slice(0, 115);
    const hasPerProfileRouting =
      Array.isArray(t.inboxFor) || Array.isArray(t.sentFor);

    if (!hasPerProfileRouting) {
      return {
        ...t,
        snippet,
        dateLabel: dateLabel ?? message.shortTime ?? 'Just now',
        sortOrder: maxOrder + 1,
        isUnread: false,
        messages: [...t.messages, message],
      };
    }

    const nextSentFor = message.senderProfileId
      ? Array.from(new Set([...(t.sentFor ?? []), message.senderProfileId]))
      : t.sentFor ?? [];
    const nextInboxFor = message.recipientProfileId
      ? Array.from(new Set([...(t.inboxFor ?? []), message.recipientProfileId]))
      : t.inboxFor ?? [];
    const baseUnread = (t.unreadFor ?? []).filter(
      (pid) => pid !== message.senderProfileId
    );
    const nextUnreadFor = message.recipientProfileId
      ? Array.from(new Set([...baseUnread, message.recipientProfileId]))
      : baseUnread;
    const nextFolder =
      nextInboxFor.length > 0 && t.folder === 'sent' ? 'inbox' : t.folder;
    const nextLabels =
      nextFolder === 'inbox' && !t.labels.some((l) => l.toLowerCase() === 'inbox')
        ? ['Inbox', ...t.labels]
        : t.labels;

    return {
      ...t,
      folder: nextFolder,
      labels: nextLabels,
      snippet,
      dateLabel: dateLabel ?? message.shortTime ?? 'Just now',
      sortOrder: maxOrder + 1,
      isUnread: nextUnreadFor.length > 0,
      sentFor: nextSentFor,
      inboxFor: nextInboxFor,
      unreadFor: nextUnreadFor,
      messages: [...t.messages, message],
    };
  });
}

export function updateMessageTimestamp(
  threads: EmailThread[],
  threadId: string,
  messageId: string,
  next: {
    timestamp: string;
    shortTime: string;
    customIso?: string;
    manualTimestampOverride?: string;
    dateLabel?: string;
  }
): EmailThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const nextMessages = t.messages.map((m) =>
      m.id === messageId
        ? {
            ...m,
            timestamp: next.timestamp,
            shortTime: next.shortTime,
            customIso: next.customIso,
            manualTimestampOverride: next.manualTimestampOverride,
          }
        : m
    );
    const isLast =
      t.messages.length > 0 &&
      t.messages[t.messages.length - 1].id === messageId;
    return {
      ...t,
      dateLabel: isLast && next.dateLabel ? next.dateLabel : t.dateLabel,
      messages: nextMessages,
    };
  });
}

let uniqueIdCounter = 0;

function generateUniqueId(prefix: string, existingIds?: Set<string>): string {
  let candidate = '';
  do {
    uniqueIdCounter += 1;
    candidate = `${prefix}-${Date.now()}-${uniqueIdCounter}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
  } while (existingIds && existingIds.has(candidate));
  return candidate;
}

function normalizeRecipientTokens(rawRecipients: string): string[] {
  return rawRecipients
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const bracketMatch = entry.match(/<([^>]+)>/);
      const tokens = [entry.toLowerCase()];
      if (bracketMatch?.[1]) {
        tokens.push(bracketMatch[1].trim().toLowerCase());
      }
      return tokens;
    });
}

export function resolveRecipientProfileIds(
  rawRecipients: string,
  profiles: Record<ParticipantId, ParticipantProfile>
): ParticipantId[] {
  const tokens = normalizeRecipientTokens(rawRecipients);
  const matched: ParticipantId[] = [];
  (['sunny', 'john'] as const).forEach((pid) => {
    const profile = profiles[pid];
    const emailLower = profile.email.trim().toLowerCase();
    const nameLower = profile.name.trim().toLowerCase();
    if (tokens.includes(emailLower) || tokens.includes(nameLower)) {
      matched.push(pid);
    }
  });
  return matched;
}

export function createComposedThread(
  threads: EmailThread[],
  params: {
    to: string;
    cc?: string;
    bcc?: string;
    subject: string;
    body: string;
    activeProfileId: ParticipantId;
    profiles: Record<ParticipantId, ParticipantProfile>;
    timestamp?: string;
    shortTime?: string;
    dateLabel?: string;
    customIso?: string;
    manualTimestampOverride?: string;
  }
): EmailThread {
  const existingIds = new Set(threads.map((t) => t.id));
  const maxOrder = threads.reduce((m, t) => Math.max(m, t.sortOrder), 100);
  const sender = params.profiles[params.activeProfileId];

  const paragraphs = params.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const safeParagraphs =
    paragraphs.length > 0 ? paragraphs : [params.body.trim() || '(no body)'];

  const rawToList = params.to
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ccList = (params.cc ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const recipientProfileIds = resolveRecipientProfileIds(
    [params.to, params.cc ?? '', params.bcc ?? ''].filter(Boolean).join(','),
    params.profiles
  );

  const otherProfileId: ParticipantId =
    params.activeProfileId === 'sunny' ? 'john' : 'sunny';
  const primaryRecipientProfileId: ParticipantId | undefined =
    recipientProfileIds.includes(otherProfileId)
      ? otherProfileId
      : recipientProfileIds[0];
  const primaryRecipientProfile = primaryRecipientProfileId
    ? params.profiles[primaryRecipientProfileId]
    : undefined;

  const resolvedToEmails = rawToList.map((entry) => {
    const tokens = normalizeRecipientTokens(entry);
    for (const pid of ['sunny', 'john'] as const) {
      const p = params.profiles[pid];
      if (
        tokens.includes(p.email.trim().toLowerCase()) ||
        tokens.includes(p.name.trim().toLowerCase())
      ) {
        return p.email;
      }
    }
    return entry;
  });

  const toEmails =
    resolvedToEmails.length > 0 ? resolvedToEmails : ['recipient@example.com'];

  const recipientSummary = primaryRecipientProfile
    ? `to ${primaryRecipientProfile.name.split(' ')[0]}`
    : `to ${toEmails.join(', ')}`;

  const threadId = generateUniqueId('thread-compose', existingIds);
  const messageId = generateUniqueId('msg-compose');
  const hasInboxRecipient = recipientProfileIds.length > 0;

  return {
    id: threadId,
    subject: params.subject.trim() || '(no subject)',
    snippet: safeParagraphs.join(' ').slice(0, 115),
    folder: hasInboxRecipient ? 'inbox' : 'sent',
    category: 'primary',
    labels: hasInboxRecipient ? ['Inbox'] : [],
    isUnread: hasInboxRecipient,
    isStarred: false,
    sentFor: [params.activeProfileId],
    inboxFor: recipientProfileIds,
    unreadFor: recipientProfileIds,
    dateLabel: params.dateLabel ?? 'Just now',
    sortOrder: maxOrder + 1,
    messages: [
      {
        id: messageId,
        senderProfileId: sender.id,
        recipientProfileId: primaryRecipientProfileId,
        senderName: sender.name,
        senderEmail: sender.email,
        senderAvatar: sender.avatarUrl,
        senderColor: sender.accentColor,
        recipientSummary,
        toEmails,
        ...(ccList.length > 0 ? { ccEmails: ccList } : {}),
        timestamp: params.timestamp ?? 'Just now',
        shortTime: params.shortTime ?? 'Just now (0 minutes ago)',
        customIso: params.customIso,
        manualTimestampOverride: params.manualTimestampOverride,
        bodyParagraphs: safeParagraphs,
      },
    ],
  };
}

export function createSentThread(
  threads: EmailThread[],
  params: {
    to: string;
    subject: string;
    body: string;
    senderName: string;
    senderEmail: string;
    senderAvatar?: string;
    senderColor?: string;
    senderProfileId?: MailMessage['senderProfileId'];
    recipientProfileId?: MailMessage['recipientProfileId'];
    timestamp?: string;
    shortTime?: string;
    dateLabel?: string;
    customIso?: string;
    manualTimestampOverride?: string;
  }
): EmailThread {
  const existingIds = new Set(threads.map((t) => t.id));
  const maxOrder = threads.reduce((m, t) => Math.max(m, t.sortOrder), 100);
  const paragraphs = params.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const safeParagraphs = paragraphs.length > 0 ? paragraphs : [params.body.trim() || '(no body)'];
  const id = generateUniqueId('thread-sent', existingIds);
  const toList = params.to
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    id,
    subject: params.subject.trim() || '(no subject)',
    snippet: safeParagraphs.join(' ').slice(0, 115),
    folder: 'sent',
    labels: [],
    isUnread: false,
    isStarred: false,
    dateLabel: params.dateLabel ?? 'Just now',
    sortOrder: maxOrder + 1,
    messages: [
      {
        id: generateUniqueId('msg-sent'),
        senderProfileId: params.senderProfileId,
        recipientProfileId: params.recipientProfileId,
        senderName: params.senderName,
        senderEmail: params.senderEmail,
        senderAvatar: params.senderAvatar,
        senderColor: params.senderColor ?? '#0b57d0',
        recipientSummary: `to ${toList.join(', ') || 'recipient'}`,
        toEmails: toList.length > 0 ? toList : ['recipient@example.com'],
        timestamp: params.timestamp ?? 'Just now',
        shortTime: params.shortTime ?? 'Just now (0 minutes ago)',
        customIso: params.customIso,
        manualTimestampOverride: params.manualTimestampOverride,
        bodyParagraphs: safeParagraphs,
      },
    ],
  };
}

export function buildDualProfileMessage(params: {
  id: string;
  activeProfileId: ParticipantId;
  profiles: Record<ParticipantId, ParticipantProfile>;
  bodyParagraphs: string[];
  timestamp: string;
  shortTime: string;
  customIso?: string;
  manualTimestampOverride?: string;
  mode?: 'reply' | 'forward';
  explicitToEmail?: string;
  isSharedThread?: boolean;
}): MailMessage {
  const sender = params.profiles[params.activeProfileId];
  const otherId: ParticipantId =
    params.activeProfileId === 'sunny' ? 'john' : 'sunny';
  const defaultRecipient = params.profiles[otherId];

  const trimmedExplicit = params.explicitToEmail?.trim() ?? '';
  const explicitTokens = normalizeRecipientTokens(trimmedExplicit);

  const isForward = params.mode === 'forward';
  const useDefaultRecipient =
    !isForward &&
    (Boolean(params.isSharedThread) ||
      explicitTokens.length === 0 ||
      explicitTokens.includes(defaultRecipient.email.toLowerCase()) ||
      explicitTokens.includes(sender.email.toLowerCase()));

  const recipientProfile = useDefaultRecipient
    ? defaultRecipient
    : explicitTokens.includes(defaultRecipient.email.toLowerCase())
    ? defaultRecipient
    : undefined;

  const toEmails =
    useDefaultRecipient
      ? [defaultRecipient.email]
      : trimmedExplicit
      ? trimmedExplicit.split(',').map((s) => s.trim()).filter(Boolean)
      : [defaultRecipient.email];

  const recipientSummary = isForward
    ? `fwd to ${trimmedExplicit || defaultRecipient.email}`
    : recipientProfile
    ? `to ${recipientProfile.name.split(' ')[0]}`
    : `to ${trimmedExplicit || defaultRecipient.email}`;

  return {
    id: params.id,
    senderProfileId: sender.id,
    recipientProfileId: recipientProfile?.id,
    senderName: sender.name,
    senderEmail: sender.email,
    senderAvatar: sender.avatarUrl,
    senderColor: sender.accentColor,
    recipientSummary,
    toEmails,
    timestamp: params.timestamp,
    shortTime: params.shortTime,
    customIso: params.customIso,
    manualTimestampOverride: params.manualTimestampOverride,
    bodyParagraphs: params.bodyParagraphs,
  };
}
