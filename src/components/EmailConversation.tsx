import React, { useEffect, useState } from 'react';
import {
  ChevronsUpDown,
  Clock,
  ExternalLink,
  Forward,
  Printer,
  Reply,
  Trash2,
  X,
} from 'lucide-react';
import { SHARED_THREAD_ID } from '../data/demoEmails';
import {
  DateTimeSettings,
  EmailThread,
  MailLabel,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';
import { getTodayInputValues } from '../utils/dateTimeUtils';
import { EmailMessage } from './EmailMessage';

interface EmailConversationProps {
  thread: EmailThread;
  labels: MailLabel[];
  profiles: Record<ParticipantId, ParticipantProfile>;
  activeProfile: ParticipantProfile;
  otherProfile: ParticipantProfile;
  dateTimeSettings: DateTimeSettings;
  showTrackingBadge: boolean;
  onRemoveLabel: (threadId: string, labelName: string) => void;
  onToggleStar: (threadId: string) => void;
  onSendReply: (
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
  ) => void;
  onReactToMessage: (threadId: string, messageId: string, emoji: string) => void;
  onUpdateMessageTimestamp: (
    threadId: string,
    messageId: string,
    next: {
      timestamp: string;
      shortTime: string;
      customIso?: string;
      manualTimestampOverride?: string;
      dateLabel?: string;
    }
  ) => void;
}

export const EmailConversation: React.FC<EmailConversationProps> = ({
  thread,
  labels,
  profiles,
  activeProfile,
  otherProfile,
  dateTimeSettings,
  showTrackingBadge,
  onRemoveLabel,
  onToggleStar,
  onSendReply,
  onReactToMessage,
  onUpdateMessageTimestamp,
}) => {
  // Expand the latest message by default; earlier messages collapsed for authentic multi-message view
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [composerMode, setComposerMode] = useState<null | 'reply' | 'forward'>(
    null
  );
  const [replyTo, setReplyTo] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [replyError, setReplyError] = useState('');

  // Optional custom timestamp inside inline reply composer
  const [showCustomTime, setShowCustomTime] = useState(false);
  const [customDate, setCustomDate] = useState(
    () => getTodayInputValues().date
  );
  const [customTime, setCustomTime] = useState(
    () => getTodayInputValues().time
  );
  const [manualTimeText, setManualTimeText] = useState('');

  const isSharedThread =
    Boolean(thread.isSharedDualThread) || thread.id === SHARED_THREAD_ID;

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    thread.messages.forEach((m, index) => {
      initial[m.id] = isSharedThread
        ? true
        : index === thread.messages.length - 1;
    });
    setExpandedIds(initial);
    setComposerMode(null);
    setReplyBody('');
    setReplyError('');
    setShowCustomTime(false);
    setManualTimeText('');
  }, [thread.id, thread.messages.length, isSharedThread]);

  // Keep inline reply recipient synced cleanly if the user switches profiles while reply box is open on a dual-profile thread
  useEffect(() => {
    if (
      composerMode === 'reply' &&
      (isSharedThread ||
        replyTo.trim().toLowerCase() === activeProfile.email.toLowerCase())
    ) {
      setReplyTo(otherProfile.email);
    }
  }, [
    activeProfile.id,
    activeProfile.email,
    otherProfile.email,
    composerMode,
    isSharedThread,
    replyTo,
  ]);

  const toggleMessage = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded = thread.messages.every((m) => expandedIds[m.id]);

  const toggleAllMessages = () => {
    const nextVal = !allExpanded;
    const next: Record<string, boolean> = {};
    thread.messages.forEach((m) => {
      next[m.id] = nextVal;
    });
    setExpandedIds(next);
  };

  const openInlineComposer = (mode: 'reply' | 'forward') => {
    const lastMsg = thread.messages[thread.messages.length - 1];
    let defaultTarget = '';
    if (isSharedThread) {
      defaultTarget = otherProfile.email;
    } else if (lastMsg) {
      defaultTarget =
        lastMsg.senderProfileId === activeProfile.id ||
        lastMsg.senderEmail === activeProfile.email ||
        lastMsg.senderEmail === 'prosonsagency@gmail.com'
          ? lastMsg.toEmails[0] ?? 'raj.roy@analytikglobal.co.uk'
          : lastMsg.senderEmail;
    }

    const today = getTodayInputValues();
    setCustomDate(
      dateTimeSettings.useCustomTimestamp ? dateTimeSettings.customDate : today.date
    );
    setCustomTime(
      dateTimeSettings.useCustomTimestamp ? dateTimeSettings.customTime : today.time
    );
    setManualTimeText('');
    setShowCustomTime(false);

    setReplyTo(mode === 'reply' ? defaultTarget : '');
    setReplyBody(
      mode === 'forward' && lastMsg
        ? `\n\n---------- Forwarded message ---------\nFrom: ${lastMsg.senderName} <${lastMsg.senderEmail}>\nDate: ${lastMsg.timestamp}\nSubject: ${thread.subject}\n\n${lastMsg.bodyParagraphs.join('\n\n')}`
        : ''
    );
    setReplyError('');
    setComposerMode(mode);
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTo.trim()) {
      setReplyError('Please enter at least one recipient.');
      return;
    }
    if (!replyBody.trim()) {
      setReplyError('Message body cannot be empty.');
      return;
    }
    onSendReply(
      thread.id,
      composerMode ?? 'reply',
      replyTo.trim(),
      replyBody.trim(),
      showCustomTime
        ? {
            useCustom: true,
            date: customDate,
            time: customTime,
            manualText: manualTimeText.trim() || undefined,
          }
        : undefined
    );
    setComposerMode(null);
    setReplyBody('');
    setReplyError('');
    setShowCustomTime(false);
    setManualTimeText('');
  };

  const getLabelColors = (name: string) => {
    if (name.toLowerCase() === 'inbox') {
      return { bg: '#dddddd', text: '#444746' };
    }
    const found = labels.find(
      (l) => l.name.toLowerCase() === name.toLowerCase()
    );
    if (found) {
      return { bg: found.chipBg, text: found.chipText };
    }
    return { bg: '#e8eaed', text: '#444746' };
  };

  return (
    <div className="flex-1 overflow-y-auto gmail-scroll bg-white rounded-b-2xl pb-12">
      {/* Subject & Labels Header */}
      <div className="pl-[72px] pr-4 pt-4 pb-2 flex items-start justify-between gap-4">
        <div className="flex items-center flex-wrap gap-2 min-w-0">
          <h1 className="text-[22px] leading-[28px] tracking-[-0.01em] font-normal text-[#1f1f1f] mr-1">
            {thread.subject}
          </h1>

          {/* Gmail-style Subject Label Chips */}
          {thread.labels.map((labelName) => {
            const colors = getLabelColors(labelName);
            const isInboxChip = labelName.toLowerCase() === 'inbox';
            return (
              <span
                key={labelName}
                className={`inline-flex items-center rounded-[4px] overflow-hidden leading-none ${
                  isInboxChip ? 'h-[18px] text-[11px]' : 'h-[20px] text-[12px]'
                }`}
                style={{ backgroundColor: colors.bg, color: colors.text }}
              >
                <span className="pl-1.5 pr-1 py-0.5 font-normal">{labelName}</span>
                <button
                  type="button"
                  aria-label={`Remove ${labelName} label`}
                  onClick={() => onRemoveLabel(thread.id, labelName)}
                  className="px-1 h-full flex items-center justify-center hover:bg-black/10 transition-colors"
                >
                  <X className="w-3 h-3" strokeWidth={2} />
                </button>
              </span>
            );
          })}
        </div>

        {/* Right utility icons: Expand/Collapse all, Print, New Window */}
        <div className="flex items-center gap-0.5 shrink-0">
          {thread.messages.length > 1 && (
            <button
              type="button"
              aria-label={allExpanded ? 'Collapse all messages' : 'Expand all messages'}
              title={allExpanded ? 'Collapse all' : 'Expand all'}
              onClick={toggleAllMessages}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <ChevronsUpDown className="w-[17px] h-[17px]" strokeWidth={1.75} />
            </button>
          )}
          <button
            type="button"
            aria-label="Print all"
            title="Print all"
            onClick={() => window.print()}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
          >
            <Printer className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label="In new window"
            title="In new window (Expand all)"
            onClick={toggleAllMessages}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
          >
            <ExternalLink className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Conversation Messages */}
      <div>
        {thread.messages.map((message) => (
          <EmailMessage
            key={message.id}
            message={message}
            subject={thread.subject}
            profiles={profiles}
            activeProfileId={activeProfile.id}
            dateTimeSettings={dateTimeSettings}
            isExpanded={Boolean(expandedIds[message.id])}
            isThreadStarred={thread.isStarred}
            showTrackingBadge={showTrackingBadge}
            onToggleExpand={() => toggleMessage(message.id)}
            onToggleStar={() => onToggleStar(thread.id)}
            onReplyClick={() => openInlineComposer('reply')}
            onForwardClick={() => openInlineComposer('forward')}
            onReact={(msgId, emoji) => onReactToMessage(thread.id, msgId, emoji)}
            onUpdateTimestamp={(msgId, next) =>
              onUpdateMessageTimestamp(thread.id, msgId, next)
            }
          />
        ))}
      </div>

      {/* Bottom Reply / Forward Buttons or Inline Reply Box */}
      <div className="pl-[72px] pr-4 pt-4">
        {!composerMode ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openInlineComposer('reply')}
              className="h-9 px-4 rounded-full border border-[#747775]/80 hover:border-[#444746] text-[14px] font-medium text-[#444746] hover:bg-[#1f1f1f]/[0.04] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Reply className="w-4 h-4" strokeWidth={1.75} />
              <span>Reply</span>
            </button>
            <button
              type="button"
              onClick={() => openInlineComposer('forward')}
              className="h-9 px-4 rounded-full border border-[#747775]/80 hover:border-[#444746] text-[14px] font-medium text-[#444746] hover:bg-[#1f1f1f]/[0.04] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Forward className="w-4 h-4" strokeWidth={1.75} />
              <span>Forward</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitReply}
            data-sender-profile={activeProfile.id}
            data-sender-email={activeProfile.email}
            className="max-w-[780px] rounded-2xl border border-[#dadce0] shadow-[0_2px_8px_rgba(0,0,0,0.08)] bg-white overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-[#f1f3f4] flex items-center gap-2 text-[13px] text-[#5e5e5e]">
              {composerMode === 'reply' ? (
                <Reply className="w-4 h-4 text-[#444746] shrink-0" />
              ) : (
                <Forward className="w-4 h-4 text-[#444746] shrink-0" />
              )}
              <span className="shrink-0">
                {composerMode === 'reply' ? 'To:' : 'Forward to:'}
              </span>
              <input
                type="text"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                placeholder="Recipients"
                aria-label="Reply recipient"
                className="flex-1 outline-none text-[#1f1f1f] text-[13px]"
              />
            </div>

            <textarea
              value={replyBody}
              onChange={(e) => {
                setReplyBody(e.target.value);
                if (replyError) setReplyError('');
              }}
              rows={5}
              autoFocus
              aria-label="Reply message body"
              placeholder={
                composerMode === 'reply'
                  ? 'Write your reply...'
                  : 'Add a note before forwarding...'
              }
              className="w-full px-4 py-3 text-[14px] leading-[1.55] text-[#1f1f1f] outline-none resize-y"
            />

            {showCustomTime && (
              <div className="mx-4 mb-3 p-3 rounded-xl bg-[#f8f9fa] border border-[#eceff1] flex flex-wrap items-center gap-2 text-[12px]">
                <input
                  type="date"
                  aria-label="Reply custom date"
                  value={customDate}
                  onChange={(e) => {
                    setCustomDate(e.target.value);
                    setManualTimeText('');
                  }}
                  className="h-8 px-2 rounded border border-[#dadce0] bg-white outline-none"
                />
                <input
                  type="time"
                  aria-label="Reply custom time"
                  value={customTime}
                  onChange={(e) => {
                    setCustomTime(e.target.value);
                    setManualTimeText('');
                  }}
                  className="h-8 px-2 rounded border border-[#dadce0] bg-white outline-none"
                />
                <input
                  type="text"
                  aria-label="Reply manual timestamp"
                  value={manualTimeText}
                  onChange={(e) => setManualTimeText(e.target.value)}
                  placeholder="Or manual timestamp label"
                  className="flex-1 min-w-[160px] h-8 px-2.5 rounded border border-[#dadce0] bg-white outline-none"
                />
              </div>
            )}

            {replyError && (
              <p className="px-4 pb-2 text-[12px] text-[#c5221f]">{replyError}</p>
            )}

            <div className="px-4 py-2.5 bg-[#f8f9fa] border-t border-[#f1f3f4] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="h-9 px-6 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] text-white text-[14px] font-medium transition-colors cursor-pointer"
                >
                  Send
                </button>
                <button
                  type="button"
                  aria-label="Toggle custom timestamp"
                  title="Custom timestamp"
                  onClick={() => setShowCustomTime((v) => !v)}
                  className={`h-8 px-2.5 rounded-full flex items-center gap-1 text-[12px] transition-colors cursor-pointer ${
                    showCustomTime
                      ? 'bg-[#d3e3fd] text-[#041e49] font-medium'
                      : 'text-[#5e5e5e] hover:bg-black/[0.06]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Custom time</span>
                </button>
              </div>

              <button
                type="button"
                aria-label="Discard draft"
                title="Discard draft"
                onClick={() => {
                  setComposerMode(null);
                  setReplyBody('');
                  setReplyError('');
                  setShowCustomTime(false);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5e5e5e] hover:bg-[#1f1f1f]/[0.08]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
