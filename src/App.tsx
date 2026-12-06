/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ComposeWindow } from './components/ComposeWindow';
import { EmailConversation } from './components/EmailConversation';
import { EmailList } from './components/EmailList';
import { Header } from './components/Header';
import { ProfileEditorModal } from './components/ProfileEditorModal';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar } from './components/Sidebar';
import { Toolbar } from './components/Toolbar';
import {
  DEFAULT_SETTINGS,
  DEMO_ACCOUNT,
  INITIAL_DATE_TIME_SETTINGS,
  INITIAL_LABELS,
  INITIAL_PROFILES,
  INITIAL_THREADS,
  SHARED_THREAD_ID,
} from './data/demoEmails';
import {
  AdvancedSearchFilters,
  ComposeDraft,
  DateTimeSettings,
  EmailThread,
  FolderId,
  InboxCategory,
  MailLabel,
  ParticipantId,
  ParticipantProfile,
  UserSettings,
} from './types/mail';
import { getEffectiveMessageTimestamp } from './utils/dateTimeUtils';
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
  toggleLabelOnThread,
  toggleThreadStar,
  updateMessageTimestamp,
} from './utils/mailLogic';

const STORAGE_KEYS = {
  threads: 'gmail_demo_threads_v1',
  labels: 'gmail_demo_labels_v1',
  settings: 'gmail_demo_settings_v1',
  draft: 'gmail_demo_draft_v1',
  profiles: 'gmail_demo_profiles_v1',
  activeProfileId: 'gmail_demo_active_profile_v1',
  dateTimeSettings: 'gmail_demo_datetime_v1',
};

const EMPTY_FILTERS: AdvancedSearchFilters = {
  from: '',
  to: '',
  subject: '',
  hasWords: '',
  hasAttachment: false,
  dateWithin: 'any',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadInitialThreads(): EmailThread[] {
  const stored = loadFromStorage<EmailThread[] | null>(STORAGE_KEYS.threads, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return INITIAL_THREADS;
  }
  const sharedDefault = INITIAL_THREADS.find(
    (t) => t.id === SHARED_THREAD_ID
  );
  const hasShared = stored.some((t) => t.id === SHARED_THREAD_ID);
  if (!hasShared) {
    return sharedDefault ? [sharedDefault, ...stored] : stored;
  }
  return stored.map((t) =>
    t.id === SHARED_THREAD_ID ? { ...t, isSharedDualThread: true } : t
  );
}

function loadInitialProfiles(): Record<ParticipantId, ParticipantProfile> {
  const stored = loadFromStorage<
    Partial<Record<ParticipantId, Partial<ParticipantProfile>>> | null
  >(STORAGE_KEYS.profiles, null);
  return {
    sunny: { ...INITIAL_PROFILES.sunny, ...stored?.sunny, id: 'sunny' },
    john: { ...INITIAL_PROFILES.john, ...stored?.john, id: 'john' },
  };
}

function loadInitialActiveProfileId(): ParticipantId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.activeProfileId);
    if (!raw) return 'sunny';
    const parsed = raw.startsWith('"') ? JSON.parse(raw) : raw;
    return parsed === 'john' ? 'john' : 'sunny';
  } catch {
    return 'sunny';
  }
}

export default function App() {
  const [threads, setThreads] = useState<EmailThread[]>(loadInitialThreads);
  const [labels, setLabels] = useState<MailLabel[]>(() =>
    loadFromStorage(STORAGE_KEYS.labels, INITIAL_LABELS)
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadFromStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [savedDraft, setSavedDraft] = useState<ComposeDraft | null>(() =>
    loadFromStorage<ComposeDraft | null>(STORAGE_KEYS.draft, null)
  );

  // Dual Profile Conversation System state — single centralized activeProfileId
  const [profiles, setProfiles] = useState<
    Record<ParticipantId, ParticipantProfile>
  >(loadInitialProfiles);
  const [activeProfileId, setActiveProfileId] = useState<ParticipantId>(
    loadInitialActiveProfileId
  );
  const [dateTimeSettings, setDateTimeSettings] = useState<DateTimeSettings>(
    () =>
      loadFromStorage(
        STORAGE_KEYS.dateTimeSettings,
        INITIAL_DATE_TIME_SETTINGS
      )
  );
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false);

  // Navigation & view state — opens directly into the shared dual-profile conversation
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeFolder, setActiveFolder] = useState<FolderId>('inbox');
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [inboxCategory, setInboxCategory] = useState<InboxCategory>('primary');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    SHARED_THREAD_ID
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [advancedFilters, setAdvancedFilters] =
    useState<AdvancedSearchFilters>(EMPTY_FILTERS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Floating Compose window state
  const [composeDraft, setComposeDraft] = useState<ComposeDraft | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeProfile = profiles[activeProfileId];
  const otherProfileId: ParticipantId =
    activeProfileId === 'sunny' ? 'john' : 'sunny';
  const otherProfile = profiles[otherProfileId];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(threads));
    } catch {
      // Ignore storage quota errors
    }
  }, [threads]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.labels, JSON.stringify(labels));
    } catch {
      // Ignore storage quota errors
    }
  }, [labels]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.settings,
        JSON.stringify(settings)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      if (savedDraft) {
        window.localStorage.setItem(
          STORAGE_KEYS.draft,
          JSON.stringify(savedDraft)
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.draft);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [savedDraft]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.profiles,
        JSON.stringify(profiles)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.activeProfileId,
        JSON.stringify(activeProfileId)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [activeProfileId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.dateTimeSettings,
        JSON.stringify(dateTimeSettings)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [dateTimeSettings]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const counts = useMemo(() => computeFolderCounts(threads), [threads]);

  const visibleThreads = useMemo(
    () =>
      filterThreads(threads, {
        folder: activeFolder,
        activeLabel,
        inboxCategory,
        searchQuery,
        advancedFilters,
      }),
    [threads, activeFolder, activeLabel, inboxCategory, searchQuery, advancedFilters]
  );

  const activeThread = useMemo(
    () =>
      activeThreadId
        ? threads.find((t) => t.id === activeThreadId) ?? null
        : null,
    [threads, activeThreadId]
  );

  const activeThreadIndex = useMemo(() => {
    if (!activeThreadId) return 0;
    const idx = visibleThreads.findIndex((t) => t.id === activeThreadId);
    return idx >= 0 ? idx : 0;
  }, [visibleThreads, activeThreadId]);

  const handleOpenThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setThreads((prev) => setThreadsReadState(prev, [threadId], false));
    setSelectedIds([]);
  };

  const handleSelectFolder = (folder: FolderId) => {
    setActiveFolder(folder);
    setActiveLabel(null);
    setActiveThreadId(null);
    setSelectedIds([]);
  };

  const handleSelectLabel = (labelName: string) => {
    setActiveLabel(labelName);
    setActiveThreadId(null);
    setSelectedIds([]);
  };

  const handleAddLabel = (name: string) => {
    const exists = labels.some(
      (l) => l.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      showToast(`Label "${name}" already exists`);
      return;
    }
    const palette = [
      { color: '#1a73e8', chipBg: '#e8f0fe', chipText: '#1967d2' },
      { color: '#188038', chipBg: '#e6f4ea', chipText: '#137333' },
      { color: '#f29900', chipBg: '#fef7e0', chipText: '#b06000' },
      { color: '#9334e6', chipBg: '#f3e8fd', chipText: '#7627bb' },
    ][labels.length % 4];
    setLabels((prev) => [
      ...prev,
      {
        id: `lbl-${Date.now()}`,
        name,
        ...palette,
      },
    ]);
    showToast(`Label "${name}" created`);
  };

  const isParticipantEmail = (emailStr: string): boolean => {
    const norm = emailStr.trim().toLowerCase();
    if (!norm) return true;
    return (
      norm === profiles.sunny.email.toLowerCase() ||
      norm === profiles.john.email.toLowerCase()
    );
  };

  // Switch profile silently inside the sidebar without any conversation notification
  const handleSwitchProfile = (nextId: ParticipantId) => {
    const nextOtherId: ParticipantId = nextId === 'sunny' ? 'john' : 'sunny';
    const nextOtherEmail = profiles[nextOtherId].email;

    setActiveProfileId(nextId);
    setComposeDraft((prev) =>
      prev && isParticipantEmail(prev.to) ? { ...prev, to: nextOtherEmail } : prev
    );
    setSavedDraft((prev) =>
      prev && isParticipantEmail(prev.to) ? { ...prev, to: nextOtherEmail } : prev
    );
  };

  const handleSaveProfileEditor = (
    nextProfiles: Record<ParticipantId, ParticipantProfile>,
    nextDateTime: DateTimeSettings
  ) => {
    setProfiles(nextProfiles);
    setDateTimeSettings(nextDateTime);
    setIsProfileEditorOpen(false);
    showToast('Profile settings saved');
  };

  const handleOpenCompose = () => {
    if (composeDraft) {
      setComposeDraft({
        ...composeDraft,
        to: isParticipantEmail(composeDraft.to)
          ? otherProfile.email
          : composeDraft.to,
        isMinimized: false,
      });
      return;
    }
    if (savedDraft) {
      setComposeDraft({
        ...savedDraft,
        to: isParticipantEmail(savedDraft.to)
          ? otherProfile.email
          : savedDraft.to,
        isMinimized: false,
      });
      return;
    }
    setComposeDraft({
      id: `draft-${Date.now()}`,
      to: otherProfile.email,
      cc: '',
      bcc: '',
      subject: '',
      body: '',
      showCc: false,
      showBcc: false,
      isMinimized: false,
      isMaximized: false,
      useCustomTimestamp: dateTimeSettings.useCustomTimestamp,
      customDate: dateTimeSettings.customDate,
      customTime: dateTimeSettings.customTime,
      updatedAt: Date.now(),
    });
  };

  const handleComposeChange = (updated: ComposeDraft) => {
    setComposeDraft(updated);
    if (updated.to || updated.subject || updated.body) {
      setSavedDraft(updated);
    }
  };

  const handleSendCompose = (draft: ComposeDraft) => {
    const sender = profiles[activeProfileId];
    const defaultRecipient =
      profiles[activeProfileId === 'sunny' ? 'john' : 'sunny'];

    const formattedTs = getEffectiveMessageTimestamp(dateTimeSettings, {
      useCustom: draft.useCustomTimestamp,
      date: draft.customDate,
      time: draft.customTime,
      manualText: draft.manualTimestampText,
    });
    const manualOverride = draft.manualTimestampText?.trim() || undefined;
    const toTokens = draft.to
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const matchesProfile = (p: ParticipantProfile) =>
      toTokens.includes(p.email.toLowerCase()) ||
      toTokens.includes(p.name.toLowerCase());

    const isSharedRecipient =
      matchesProfile(defaultRecipient) || matchesProfile(sender);

    const sharedExists = threads.some((t) => t.id === SHARED_THREAD_ID);

    if (isSharedRecipient && sharedExists) {
      const bodyParagraphs = draft.body
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      const safeParagraphs =
        bodyParagraphs.length > 0
          ? bodyParagraphs
          : [draft.body.trim() || draft.subject.trim() || '(no body)'];

      const msg = buildDualProfileMessage({
        id: `msg-shared-${Date.now()}`,
        activeProfileId,
        profiles,
        bodyParagraphs: safeParagraphs,
        timestamp: formattedTs.fullTimestamp,
        shortTime: formattedTs.shortTime,
        customIso: manualOverride ? undefined : formattedTs.isoLocal,
        manualTimestampOverride: manualOverride,
        isSharedThread: true,
      });

      setThreads((prev) =>
        appendReplyToThread(prev, SHARED_THREAD_ID, msg, formattedTs.dateLabel)
      );
      setActiveThreadId(SHARED_THREAD_ID);
    } else {
      const newThread = createSentThread(threads, {
        to: draft.to,
        subject: draft.subject,
        body: draft.body,
        senderProfileId: sender.id,
        senderName: sender.name,
        senderEmail: sender.email,
        senderAvatar: sender.avatarUrl,
        senderColor: sender.accentColor,
        timestamp: formattedTs.fullTimestamp,
        shortTime: formattedTs.shortTime,
        dateLabel: formattedTs.dateLabel,
        customIso: manualOverride ? undefined : formattedTs.isoLocal,
        manualTimestampOverride: manualOverride,
      });
      setThreads((prev) => [newThread, ...prev]);
    }

    setComposeDraft(null);
    setSavedDraft(null);
    showToast('Message sent');
  };

  const handleDiscardCompose = () => {
    setComposeDraft(null);
    setSavedDraft(null);
    showToast('Draft discarded');
  };

  const handleCloseCompose = () => {
    if (
      composeDraft &&
      (composeDraft.to.trim() ||
        composeDraft.subject.trim() ||
        composeDraft.body.trim())
    ) {
      setSavedDraft(composeDraft);
      showToast('Draft saved locally');
    }
    setComposeDraft(null);
  };

  const handleSendReply = (
    threadId: string,
    mode: 'reply' | 'forward',
    toEmail: string,
    bodyText: string,
    customTimestamp?: {
      useCustom: boolean;
      date: string;
      time: string;
      manualText?: string;
    }
  ) => {
    const paragraphs = bodyText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const formattedTs = getEffectiveMessageTimestamp(
      dateTimeSettings,
      customTimestamp
    );
    const manualOverride = customTimestamp?.manualText?.trim() || undefined;
    const isSharedThread = threadId === SHARED_THREAD_ID;
    const message = buildDualProfileMessage({
      id: `msg-reply-${Date.now()}`,
      activeProfileId,
      profiles,
      bodyParagraphs: paragraphs.length > 0 ? paragraphs : [bodyText],
      timestamp: formattedTs.fullTimestamp,
      shortTime: formattedTs.shortTime,
      customIso: manualOverride ? undefined : formattedTs.isoLocal,
      manualTimestampOverride: manualOverride,
      mode,
      explicitToEmail: toEmail,
      isSharedThread,
    });

    setThreads((prev) =>
      appendReplyToThread(prev, threadId, message, formattedTs.dateLabel)
    );
    showToast(mode === 'forward' ? 'Message forwarded' : 'Reply sent');
  };

  const handleUpdateMessageTimestamp = (
    threadId: string,
    messageId: string,
    next: {
      timestamp: string;
      shortTime: string;
      customIso?: string;
      manualTimestampOverride?: string;
      dateLabel?: string;
    }
  ) => {
    setThreads((prev) => updateMessageTimestamp(prev, threadId, messageId, next));
    showToast('Timestamp updated');
  };

  const handleReactToMessage = (
    threadId: string,
    messageId: string,
    emoji: string
  ) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          messages: t.messages.map((m) =>
            m.id === messageId ? { ...m, reaction: emoji || undefined } : m
          ),
        };
      })
    );
  };

  const targetIdsForToolbar = activeThread ? [activeThread.id] : selectedIds;

  const handleArchiveAction = (ids = targetIdsForToolbar) => {
    if (ids.length === 0) return;
    setThreads((prev) => archiveThreads(prev, ids));
    if (activeThread && ids.includes(activeThread.id)) {
      setActiveThreadId(null);
    }
    setSelectedIds([]);
    showToast(
      ids.length === 1
        ? 'Conversation archived'
        : `${ids.length} conversations archived`
    );
  };

  const handleMoveAction = (
    folder: 'inbox' | 'spam' | 'trash' | 'snoozed',
    ids = targetIdsForToolbar
  ) => {
    if (ids.length === 0) return;
    setThreads((prev) => moveThreadsToFolder(prev, ids, folder));
    if (activeThread && ids.includes(activeThread.id)) {
      setActiveThreadId(null);
    }
    setSelectedIds([]);
    const labelsMap = {
      inbox: 'Moved to Inbox',
      spam: 'Reported as spam',
      trash: 'Moved to Trash',
      snoozed: 'Conversation snoozed',
    };
    showToast(labelsMap[folder]);
  };

  const handleMarkUnreadAction = (ids = targetIdsForToolbar) => {
    if (ids.length === 0) return;
    setThreads((prev) => setThreadsReadState(prev, ids, true));
    if (activeThread && ids.includes(activeThread.id)) {
      setActiveThreadId(null);
    }
    setSelectedIds([]);
    showToast('Marked as unread');
  };

  const handleMarkReadAction = (ids = targetIdsForToolbar) => {
    if (ids.length === 0) return;
    setThreads((prev) => setThreadsReadState(prev, ids, false));
    setSelectedIds([]);
    showToast('Marked as read');
  };

  const handleSelectByFilter = (
    filter: 'all' | 'none' | 'read' | 'unread' | 'starred'
  ) => {
    if (filter === 'none') {
      setSelectedIds([]);
      return;
    }
    if (filter === 'all') {
      setSelectedIds(visibleThreads.map((t) => t.id));
      return;
    }
    if (filter === 'read') {
      setSelectedIds(visibleThreads.filter((t) => !t.isUnread).map((t) => t.id));
      return;
    }
    if (filter === 'unread') {
      setSelectedIds(visibleThreads.filter((t) => t.isUnread).map((t) => t.id));
      return;
    }
    if (filter === 'starred') {
      setSelectedIds(visibleThreads.filter((t) => t.isStarred).map((t) => t.id));
    }
  };

  const handleResetDemoData = () => {
    setThreads(INITIAL_THREADS);
    setLabels(INITIAL_LABELS);
    setSettings(DEFAULT_SETTINGS);
    setProfiles(INITIAL_PROFILES);
    setActiveProfileId('sunny');
    setDateTimeSettings(INITIAL_DATE_TIME_SETTINGS);
    setComposeDraft(null);
    setSavedDraft(null);
    setActiveFolder('inbox');
    setActiveLabel(null);
    setInboxCategory('primary');
    setSearchQuery('');
    setAdvancedFilters(EMPTY_FILTERS);
    setActiveThreadId(SHARED_THREAD_ID);
    showToast('Demo inbox restored');
  };

  const allVisibleSelected =
    visibleThreads.length > 0 &&
    visibleThreads.every((t) => selectedIds.includes(t.id));
  const someVisibleSelected = visibleThreads.some((t) =>
    selectedIds.includes(t.id)
  );

  const canPrevConversation = activeThreadIndex > 0;
  const canNextConversation =
    visibleThreads.length > 0 && activeThreadIndex < visibleThreads.length - 1;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#131314] flex flex-col">
      {/* Top Fixed Header */}
      <Header
        account={DEMO_ACCOUNT}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={() => setIsSidebarCollapsed((v) => !v)}
        searchQuery={searchQuery}
        onSearchQueryChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && activeThreadId) {
            setActiveThreadId(null);
          }
        }}
        advancedFilters={advancedFilters}
        onApplyAdvancedFilters={(filters) => {
          setAdvancedFilters(filters);
          setActiveThreadId(null);
        }}
        onClearSearch={() => {
          setSearchQuery('');
          setAdvancedFilters(EMPTY_FILTERS);
        }}
        onToggleSettings={() => setIsSettingsOpen((v) => !v)}
        isSettingsOpen={isSettingsOpen}
        onResetDemoData={handleResetDemoData}
        onGoHome={() => {
          setActiveFolder('inbox');
          setActiveLabel(null);
          setSearchQuery('');
          setAdvancedFilters(EMPTY_FILTERS);
          setActiveThreadId(null);
        }}
      />

      {/* Body Shell: Sidebar + Main White Workspace + Optional Settings Drawer */}
      <div className="flex-1 flex min-h-0 pr-3 pb-3">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          activeFolder={activeFolder}
          activeLabel={activeLabel}
          counts={counts}
          labels={labels}
          activeProfile={activeProfile}
          otherProfile={otherProfile}
          onSwitchProfile={handleSwitchProfile}
          onOpenProfileEditor={() => setIsProfileEditorOpen(true)}
          onCompose={handleOpenCompose}
          onSelectFolder={handleSelectFolder}
          onSelectLabel={handleSelectLabel}
          onAddLabel={handleAddLabel}
        />

        {/* White Rounded Main Email Workspace */}
        <main className="flex-1 min-w-0 bg-white rounded-2xl flex flex-col overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.3),0_2px_6px_rgba(0,0,0,0.18)]">
          <Toolbar
            mode={activeThread ? 'conversation' : 'list'}
            totalCount={visibleThreads.length}
            currentIndex={activeThreadIndex}
            selectedIds={selectedIds}
            allVisibleSelected={allVisibleSelected}
            someVisibleSelected={someVisibleSelected}
            onToggleSelectAll={() =>
              handleSelectByFilter(allVisibleSelected ? 'none' : 'all')
            }
            onSelectByFilter={handleSelectByFilter}
            onRefresh={() => showToast('Inbox up to date (demo)')}
            activeThread={activeThread ?? undefined}
            labels={labels}
            onBack={() => setActiveThreadId(null)}
            onArchive={() => handleArchiveAction()}
            onReportSpam={() => handleMoveAction('spam')}
            onDelete={() => handleMoveAction('trash')}
            onMarkUnread={() => handleMarkUnreadAction()}
            onMarkRead={() => handleMarkReadAction()}
            onSnooze={() => handleMoveAction('snoozed')}
            onMoveTo={(dest) => handleMoveAction(dest)}
            onToggleLabel={(labelName) => {
              if (!activeThread) return;
              setThreads((prev) =>
                toggleLabelOnThread(prev, activeThread.id, labelName)
              );
            }}
            canPrev={activeThread ? canPrevConversation : false}
            canNext={activeThread ? canNextConversation : false}
            onPrev={() => {
              if (activeThread && canPrevConversation) {
                const prevThread = visibleThreads[activeThreadIndex - 1];
                if (prevThread) handleOpenThread(prevThread.id);
              }
            }}
            onNext={() => {
              if (activeThread && canNextConversation) {
                const nextThread = visibleThreads[activeThreadIndex + 1];
                if (nextThread) handleOpenThread(nextThread.id);
              }
            }}
          />

          {activeThread ? (
            <EmailConversation
              thread={activeThread}
              labels={labels}
              profiles={profiles}
              activeProfile={activeProfile}
              otherProfile={otherProfile}
              dateTimeSettings={dateTimeSettings}
              showTrackingBadge={settings.trackingBadgeVisible}
              onRemoveLabel={(threadId, labelName) =>
                setThreads((prev) =>
                  removeLabelFromThread(prev, threadId, labelName)
                )
              }
              onToggleStar={(threadId) =>
                setThreads((prev) => toggleThreadStar(prev, threadId))
              }
              onSendReply={handleSendReply}
              onReactToMessage={handleReactToMessage}
              onUpdateMessageTimestamp={handleUpdateMessageTimestamp}
            />
          ) : (
            <EmailList
              threads={visibleThreads}
              labels={labels}
              profiles={profiles}
              activeFolder={activeFolder}
              activeLabel={activeLabel}
              inboxCategory={inboxCategory}
              searchQuery={searchQuery}
              selectedIds={selectedIds}
              density={settings.density}
              counts={counts}
              onChangeInboxCategory={(cat) => {
                setInboxCategory(cat);
                setSelectedIds([]);
              }}
              onOpenThread={handleOpenThread}
              onToggleSelect={(id) =>
                setSelectedIds((prev) =>
                  prev.includes(id)
                    ? prev.filter((item) => item !== id)
                    : [...prev, id]
                )
              }
              onToggleStar={(id) =>
                setThreads((prev) => toggleThreadStar(prev, id))
              }
              onArchiveThread={(id) => handleArchiveAction([id])}
              onDeleteThread={(id) => handleMoveAction('trash', [id])}
              onToggleReadThread={(id, makeUnread) =>
                setThreads((prev) => setThreadsReadState(prev, [id], makeUnread))
              }
              onSnoozeThread={(id) => handleMoveAction('snoozed', [id])}
              onClearFilters={() => {
                setSearchQuery('');
                setAdvancedFilters(EMPTY_FILTERS);
                setActiveLabel(null);
                setActiveFolder('inbox');
              }}
            />
          )}
        </main>

        {isSettingsOpen && (
          <SettingsPanel
            settings={settings}
            onUpdateSettings={setSettings}
            onResetDemoData={handleResetDemoData}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}
      </div>

      {/* Floating Compose Window */}
      {composeDraft && (
        <ComposeWindow
          draft={composeDraft}
          activeProfile={activeProfile}
          isSettingsOpen={isSettingsOpen}
          onChange={handleComposeChange}
          onSend={handleSendCompose}
          onDiscard={handleDiscardCompose}
          onClose={handleCloseCompose}
        />
      )}

      {/* Centered Profile Editor Modal */}
      {isProfileEditorOpen && (
        <ProfileEditorModal
          profiles={profiles}
          initialTab={activeProfileId}
          dateTimeSettings={dateTimeSettings}
          onSave={handleSaveProfileEditor}
          onClose={() => setIsProfileEditorOpen(false)}
        />
      )}

      {/* Bottom-left Workspace Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 ${
            isSidebarCollapsed ? 'left-[88px]' : 'left-[272px]'
          } z-50 bg-[#202124] text-white text-[13px] px-4 py-2.5 rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.3)] flex items-center gap-4 border border-white/10 transition-[left] duration-150`}
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-[#a8c7fa] font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
