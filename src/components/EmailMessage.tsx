import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCheck,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  FileText,
  MoreVertical,
  Paperclip,
  Reply,
  Smile,
  Star,
} from 'lucide-react';
import {
  DateTimeSettings,
  MailMessage,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';
import {
  formatTimestampFromParts,
  getEffectiveMessageTimestamp,
  getTodayInputValues,
  parseIsoLocal,
  resolveMessageParticipants,
} from '../utils/dateTimeUtils';

interface EmailMessageProps {
  message: MailMessage;
  subject: string;
  profiles: Record<ParticipantId, ParticipantProfile>;
  activeProfileId?: ParticipantId;
  dateTimeSettings: DateTimeSettings;
  isExpanded: boolean;
  isThreadStarred: boolean;
  showTrackingBadge: boolean;
  onToggleExpand: () => void;
  onToggleStar: () => void;
  onReplyClick: () => void;
  onForwardClick: () => void;
  onReact: (messageId: string, emoji: string) => void;
  onUpdateTimestamp: (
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

const QUICK_EMOJIS = ['👍', '❤️', '🎉', '🔥', '👀', '🙏'];

export const EmailMessage: React.FC<EmailMessageProps> = ({
  message,
  subject,
  profiles,
  activeProfileId,
  dateTimeSettings,
  isExpanded,
  isThreadStarred,
  showTrackingBadge,
  onToggleExpand,
  onToggleStar,
  onReplyClick,
  onForwardClick,
  onReact,
  onUpdateTimestamp,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showTrackingInfo, setShowTrackingInfo] = useState(false);
  const [showTimestampEditor, setShowTimestampEditor] = useState(false);

  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editManualText, setEditManualText] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowDetails(false);
        setShowEmojiPicker(false);
        setShowMoreMenu(false);
        setShowTrackingInfo(false);
        setShowTimestampEditor(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const resolved = resolveMessageParticipants(
    message,
    profiles,
    activeProfileId
  );

  // Format timestamp respecting dateTimeSettings if customIso exists and no manual text override
  const formattedFromIso = (() => {
    if (message.manualTimestampOverride) return null;
    if (!message.customIso) return null;
    const [d, t] = message.customIso.split('T');
    if (!d || !t) return null;
    const parsed = parseIsoLocal(d, t);
    if (!parsed) return null;
    return formatTimestampFromParts(
      parsed,
      dateTimeSettings.dateFormat,
      dateTimeSettings.timeFormat
    );
  })();

  const displayedShortTime =
    message.manualTimestampOverride ??
    formattedFromIso?.shortTime ??
    message.shortTime;
  const displayedFullTimestamp =
    message.manualTimestampOverride ??
    formattedFromIso?.fullTimestamp ??
    message.timestamp;

  const openTimestampEditor = () => {
    const today = getTodayInputValues();
    if (message.customIso && message.customIso.includes('T')) {
      const [d, t] = message.customIso.split('T');
      setEditDate(d || today.date);
      setEditTime(t || today.time);
    } else {
      setEditDate(today.date);
      setEditTime(today.time);
    }
    setEditManualText(message.manualTimestampOverride ?? '');
    setShowDetails(false);
    setShowMoreMenu(false);
    setShowEmojiPicker(false);
    setShowTimestampEditor(true);
  };

  const handleSaveTimestamp = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = getEffectiveMessageTimestamp(dateTimeSettings, {
      useCustom: true,
      date: editDate,
      time: editTime,
      manualText: editManualText.trim() || undefined,
    });
    onUpdateTimestamp(message.id, {
      timestamp: formatted.fullTimestamp,
      shortTime: formatted.shortTime,
      customIso: editManualText.trim() ? undefined : formatted.isoLocal,
      manualTimestampOverride: editManualText.trim() || undefined,
      dateLabel: formatted.dateLabel,
    });
    setShowTimestampEditor(false);
  };

  const handleResetTimestampToNow = () => {
    const nowFormatted = getEffectiveMessageTimestamp({
      ...dateTimeSettings,
      useCustomTimestamp: false,
    });
    onUpdateTimestamp(message.id, {
      timestamp: nowFormatted.fullTimestamp,
      shortTime: nowFormatted.shortTime,
      customIso: nowFormatted.isoLocal,
      manualTimestampOverride: undefined,
      dateLabel: nowFormatted.dateLabel,
    });
    setShowTimestampEditor(false);
  };

  const avatarInitial = resolved.senderName.charAt(0).toUpperCase();

  const renderAvatar = () => {
    if (resolved.senderAvatar) {
      return (
        <img
          src={resolved.senderAvatar}
          alt={resolved.senderName}
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-black/[0.08]"
        />
      );
    }
    return (
      <div
        aria-hidden="true"
        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white font-medium text-[15px]"
        style={{ backgroundColor: resolved.senderColor ?? '#1a73e8' }}
      >
        {avatarInitial}
      </div>
    );
  };

  if (!isExpanded) {
    return (
      <div className="border-b border-[#e8eaed] px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#f8f9fa] transition-colors">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={false}
          aria-label={`Expand message from ${resolved.senderName}`}
          className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
        >
          {renderAvatar()}
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-bold leading-[19px] text-[#1f1f1f] truncate">
              {resolved.senderName}
            </div>
            <div className="text-[12.5px] leading-[18px] text-[#5e5e5e] truncate">
              {message.bodyParagraphs.join(' ')}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleExpand}
            className="text-[12px] text-[#5e5e5e] hover:text-[#1f1f1f] tabular-nums whitespace-nowrap px-1.5 py-0.5 rounded cursor-pointer"
          >
            {displayedShortTime}
          </button>
          <button
            type="button"
            aria-label={isThreadStarred ? 'Unstar conversation' : 'Star conversation'}
            title={isThreadStarred ? 'Starred' : 'Not starred'}
            onClick={onToggleStar}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#444746]/[0.08] transition-colors cursor-pointer"
          >
            <Star
              className={`w-[17px] h-[17px] ${
                isThreadStarred
                  ? 'fill-[#f4b400] text-[#f4b400]'
                  : 'text-[#444746]'
              }`}
              strokeWidth={1.75}
            />
          </button>
        </div>
      </div>
    );
  }

  return (
    <article
      ref={menuRef}
      aria-label={`Message from ${resolved.senderName}`}
      data-sender-profile={message.senderProfileId ?? ''}
      className="px-4 pt-3.5 pb-4 border-b border-[#e8eaed]"
    >
      {/* Message Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-4 min-w-0">
          {renderAvatar()}

          <div className="min-w-0 relative">
            <div className="flex items-baseline flex-wrap gap-x-1">
              <button
                type="button"
                onClick={onToggleExpand}
                className="text-[14px] font-bold leading-[19px] tracking-[-0.005em] text-[#1f1f1f] hover:underline text-left cursor-pointer"
              >
                {resolved.senderName}
              </button>
              <span className="text-[12px] leading-[19px] font-normal text-[#5e5e5e] truncate">
                &lt;{resolved.senderEmail}&gt;
              </span>
            </div>

            <div className="flex items-center gap-0.5 mt-0 text-[12px] leading-[16px] text-[#5e5e5e]">
              <span>{resolved.recipientSummary}</span>
              <button
                type="button"
                aria-label="Show message details"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
                className="w-4 h-4 rounded hover:bg-[#444746]/[0.08] inline-flex items-center justify-center text-[#5e5e5e]"
              >
                <ChevronDown className="w-3 h-3" strokeWidth={2} />
              </button>
            </div>

            {/* Message Details Popover */}
            {showDetails && (
              <div
                role="dialog"
                aria-label="Message header details"
                className="absolute left-0 top-11 z-40 w-[340px] bg-white rounded-lg shadow-[0_4px_18px_rgba(0,0,0,0.2)] border border-[#e0e2e0] p-4 text-[12px] text-[#1f1f1f]"
              >
                <dl className="grid grid-cols-[72px_1fr] gap-y-1.5 gap-x-2">
                  <dt className="text-[#5e5e5e] text-right">from:</dt>
                  <dd className="break-all">
                    <span className="font-medium">{resolved.senderName}</span> &lt;
                    {resolved.senderEmail}&gt;
                  </dd>
                  <dt className="text-[#5e5e5e] text-right">to:</dt>
                  <dd className="break-all">{resolved.toEmails.join(', ')}</dd>
                  <dt className="text-[#5e5e5e] text-right">date:</dt>
                  <dd>{displayedFullTimestamp}</dd>
                  <dt className="text-[#5e5e5e] text-right">subject:</dt>
                  <dd>{subject}</dd>
                  <dt className="text-[#5e5e5e] text-right">mailed-by:</dt>
                  <dd>gmail.com</dd>
                  <dt className="text-[#5e5e5e] text-right">signed-by:</dt>
                  <dd>gmail.com</dd>
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-0.5 shrink-0 -mt-0.5 relative">
          <button
            type="button"
            onClick={openTimestampEditor}
            aria-label={`Edit timestamp (${displayedShortTime})`}
            title="Click to edit timestamp"
            className="text-[12px] leading-[20px] font-normal text-[#5e5e5e] hover:text-[#1f1f1f] hover:bg-[#444746]/[0.06] px-1.5 py-0.5 rounded mr-1 tabular-nums whitespace-nowrap transition-colors cursor-pointer"
          >
            {displayedShortTime}
          </button>

          {/* Per-Message Timestamp Editor Popover */}
          {showTimestampEditor && (
            <form
              onSubmit={handleSaveTimestamp}
              role="dialog"
              aria-label="Edit message timestamp"
              className="absolute right-0 top-9 z-40 w-[300px] bg-white rounded-xl shadow-[0_6px_22px_rgba(0,0,0,0.24)] border border-[#dadce0] p-4 text-[12px] text-[#1f1f1f] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-[13px]">Edit Timestamp</span>
                <button
                  type="button"
                  onClick={handleResetTimestampToNow}
                  className="text-[#0b57d0] hover:underline font-medium"
                >
                  Use current
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor={`ts-date-${message.id}`}
                    className="flex items-center gap-1 text-[#5e5e5e] mb-1"
                  >
                    <Calendar className="w-3 h-3" />
                    <span>Date</span>
                  </label>
                  <input
                    id={`ts-date-${message.id}`}
                    type="date"
                    value={editDate}
                    onChange={(e) => {
                      setEditDate(e.target.value);
                      setEditManualText('');
                    }}
                    className="w-full h-8 px-2 rounded border border-[#dadce0] focus:border-[#0b57d0] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`ts-time-${message.id}`}
                    className="flex items-center gap-1 text-[#5e5e5e] mb-1"
                  >
                    <Clock className="w-3 h-3" />
                    <span>Time</span>
                  </label>
                  <input
                    id={`ts-time-${message.id}`}
                    type="time"
                    value={editTime}
                    onChange={(e) => {
                      setEditTime(e.target.value);
                      setEditManualText('');
                    }}
                    className="w-full h-8 px-2 rounded border border-[#dadce0] focus:border-[#0b57d0] outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`ts-manual-${message.id}`}
                  className="block text-[#5e5e5e] mb-1"
                >
                  Or Manual Timestamp Label (Optional)
                </label>
                <input
                  id={`ts-manual-${message.id}`}
                  type="text"
                  value={editManualText}
                  onChange={(e) => setEditManualText(e.target.value)}
                  placeholder="e.g. Dec 5, 2026, 2:15 PM"
                  className="w-full h-8 px-2.5 rounded border border-[#dadce0] focus:border-[#0b57d0] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTimestampEditor(false)}
                  className="px-3 py-1 rounded-full text-[#444746] hover:bg-[#f1f3f4] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] text-white font-medium"
                >
                  Apply
                </button>
              </div>
            </form>
          )}

          {/* Tracking Indicator (Demo Only) */}
          {message.isTracked && showTrackingBadge && (
            <div className="relative">
              <button
                type="button"
                aria-label="Email tracking status"
                title={message.trackingDetails ?? 'Tracked with Mailsuite (Demo)'}
                onClick={() => setShowTrackingInfo((v) => !v)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#1f1f1f]/[0.08] transition-colors"
              >
                <CheckCheck
                  className={`w-[16px] h-[16px] ${
                    message.trackingStatus === 'opened'
                      ? 'text-[#188038]'
                      : 'text-[#5e5e5e]'
                  }`}
                  strokeWidth={2.2}
                />
              </button>

              {showTrackingInfo && (
                <div className="absolute right-0 top-9 z-40 w-64 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] p-3 text-[12px]">
                  <p className="font-medium text-[#1f1f1f]">
                    Mailsuite Tracking (Demo)
                  </p>
                  <p className="text-[#5e5e5e] mt-1">
                    {message.trackingDetails ?? 'Tracking active'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Star Toggle */}
          <button
            type="button"
            aria-label={isThreadStarred ? 'Unstar conversation' : 'Star conversation'}
            title={isThreadStarred ? 'Starred' : 'Not starred'}
            onClick={onToggleStar}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#444746]/[0.08] transition-colors"
          >
            <Star
              className={`w-[18px] h-[18px] ${
                isThreadStarred
                  ? 'fill-[#f4b400] text-[#f4b400]'
                  : 'text-[#444746]'
              }`}
              strokeWidth={1.75}
            />
          </button>

          {/* Emoji Reaction */}
          <div className="relative">
            <button
              type="button"
              aria-label="Add reaction"
              title="Add reaction"
              aria-expanded={showEmojiPicker}
              onClick={() => setShowEmojiPicker((v) => !v)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <Smile className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            {showEmojiPicker && (
              <div
                role="dialog"
                aria-label="Emoji reactions"
                className="absolute right-0 top-9 z-40 bg-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.22)] border border-[#e0e2e0] px-2 py-1 flex items-center gap-1"
              >
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onReact(message.id, emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="w-8 h-8 rounded-full hover:bg-[#f1f3f4] flex items-center justify-center text-[16px]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reply */}
          <button
            type="button"
            aria-label={`Reply to ${resolved.senderName}`}
            title="Reply"
            onClick={onReplyClick}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
          >
            <Reply className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          {/* More options */}
          <div className="relative">
            <button
              type="button"
              aria-label="More message options"
              title="More"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((v) => !v)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <MoreVertical className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-9 z-40 w-44 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                <button
                  type="button"
                  onClick={() => {
                    onReplyClick();
                    setShowMoreMenu(false);
                  }}
                  className="w-full px-4 py-1.5 text-left hover:bg-[#f2f6fc]"
                >
                  Reply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onForwardClick();
                    setShowMoreMenu(false);
                  }}
                  className="w-full px-4 py-1.5 text-left hover:bg-[#f2f6fc]"
                >
                  Forward
                </button>
                <button
                  type="button"
                  onClick={openTimestampEditor}
                  className="w-full px-4 py-1.5 text-left hover:bg-[#f2f6fc]"
                >
                  Edit timestamp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                    setShowMoreMenu(false);
                  }}
                  className="w-full px-4 py-1.5 text-left hover:bg-[#f2f6fc]"
                >
                  Print
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Email Body */}
      <div className="pl-[56px] pr-4 pt-3.5">
        <div className="w-full font-[Arial,Helvetica,sans-serif] text-[13px] leading-[21px] tracking-normal font-normal text-[#222222] space-y-[14px] select-text break-words">
          {message.bodyParagraphs.map((para, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>

        {/* Reaction Display */}
        {message.reaction && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => onReact(message.id, '')}
              title="Click to remove reaction"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#dadce0] bg-[#f8f9fa] text-[13px] hover:bg-[#f1f3f4]"
            >
              <span>{message.reaction}</span>
              <span className="text-[11px] text-[#5e5e5e]">1</span>
            </button>
          </div>
        )}

        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {message.attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-[#dadce0] bg-[#f8f9fa] hover:bg-[#f1f3f4] transition-colors max-w-[260px]"
              >
                {att.type === 'xlsx' ? (
                  <FileSpreadsheet className="w-4 h-4 text-[#188038] shrink-0" />
                ) : att.type === 'pdf' ? (
                  <FileText className="w-4 h-4 text-[#d93025] shrink-0" />
                ) : (
                  <Paperclip className="w-4 h-4 text-[#1a73e8] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-[#1f1f1f] truncate">
                    {att.name}
                  </p>
                  <p className="text-[11px] text-[#5e5e5e]">{att.size}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Gmail-style Trimmed Content Indicator */}
        <div className="mt-4 flex items-center">
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label="Show trimmed content"
            title="Show trimmed content"
            className="w-[24px] h-[12px] rounded-full bg-[#e8eaed] hover:bg-[#dadce0] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg
              width="14"
              height="4"
              viewBox="0 0 14 4"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="3" cy="2" r="1.1" fill="#444746" />
              <circle cx="7" cy="2" r="1.1" fill="#444746" />
              <circle cx="11" cy="2" r="1.1" fill="#444746" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
};
