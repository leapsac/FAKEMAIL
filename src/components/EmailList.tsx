import React from 'react';
import {
  Archive,
  Clock,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Star,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import {
  DensityMode,
  EmailThread,
  FolderId,
  InboxCategory,
  MailLabel,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';
import { resolveMessageParticipants } from '../utils/dateTimeUtils';
import { FolderCounts, isThreadUnreadForProfile } from '../utils/mailLogic';

interface EmailListProps {
  threads: EmailThread[];
  labels: MailLabel[];
  profiles: Record<ParticipantId, ParticipantProfile>;
  activeProfileId: ParticipantId;
  activeFolder: FolderId;
  activeLabel: string | null;
  inboxCategory: InboxCategory;
  searchQuery: string;
  selectedIds: string[];
  density: DensityMode;
  counts: FolderCounts;
  onChangeInboxCategory: (cat: InboxCategory) => void;
  onOpenThread: (threadId: string) => void;
  onToggleSelect: (threadId: string) => void;
  onToggleStar: (threadId: string) => void;
  onArchiveThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onToggleReadThread: (threadId: string, makeUnread: boolean) => void;
  onSnoozeThread: (threadId: string) => void;
  onClearFilters: () => void;
}

export const EmailList: React.FC<EmailListProps> = ({
  threads,
  labels,
  profiles,
  activeProfileId,
  activeFolder,
  activeLabel,
  inboxCategory,
  searchQuery,
  selectedIds,
  density,
  counts,
  onChangeInboxCategory,
  onOpenThread,
  onToggleSelect,
  onToggleStar,
  onArchiveThread,
  onDeleteThread,
  onToggleReadThread,
  onSnoozeThread,
  onClearFilters,
}) => {
  const showCategoryTabs =
    activeFolder === 'inbox' && !activeLabel && !searchQuery.trim();

  const rowHeightClass =
    density === 'compact'
      ? 'min-h-[34px] py-1'
      : density === 'comfortable'
      ? 'min-h-[48px] py-2.5'
      : 'min-h-[40px] py-1.5';

  const getLabelChipStyle = (name: string) => {
    const found = labels.find(
      (l) => l.name.toLowerCase() === name.toLowerCase()
    );
    return found
      ? { bg: found.chipBg, text: found.chipText }
      : { bg: '#e8eaed', text: '#444746' };
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white rounded-b-2xl">
      {/* Inbox Category Tabs */}
      {showCategoryTabs && (
        <div
          role="tablist"
          aria-label="Inbox categories"
          className="flex items-center border-b border-[#e8eaed] shrink-0 bg-white"
        >
          {(
            [
              {
                id: 'primary' as const,
                label: 'Primary',
                icon: Inbox,
                badgeCount: counts.primaryUnread,
              },
              {
                id: 'promotions' as const,
                label: 'Promotions',
                icon: Tag,
                badgeCount: counts.promotionsUnread,
              },
              {
                id: 'social' as const,
                label: 'Social',
                icon: Users,
                badgeCount: counts.socialUnread,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = inboxCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeInboxCategory(tab.id)}
                className={`relative w-[220px] max-w-[33%] h-14 px-4 flex items-center gap-3.5 text-[14px] font-medium transition-colors hover:bg-[#f2f6fc] ${
                  isActive ? 'text-[#0b57d0]' : 'text-[#444746]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
                <span className="truncate">{tab.label}</span>
                {tab.badgeCount > 0 && tab.id !== 'primary' && (
                  <span
                    className={`ml-auto text-[11px] font-medium px-1.5 py-0.5 rounded tabular-nums ${
                      tab.id === 'promotions'
                        ? 'bg-[#188038] text-white'
                        : 'bg-[#1a73e8] text-white'
                    }`}
                  >
                    {tab.badgeCount} new
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-t-full bg-[#0b57d0]" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Search / Label Context Banner */}
      {(searchQuery.trim() || activeLabel) && (
        <div className="px-5 py-2 bg-[#f8f9fa] border-b border-[#e8eaed] flex items-center justify-between text-[13px] text-[#444746]">
          <span>
            {searchQuery.trim()
              ? `Search results for "${searchQuery}"`
              : `Label: ${activeLabel}`}
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            className="text-[#0b57d0] hover:underline font-medium"
          >
            Clear filter
          </button>
        </div>
      )}

      {/* Email Rows */}
      <div className="flex-1 overflow-y-auto gmail-scroll divide-y divide-[#e8eaed]">
        {threads.length === 0 ? (
          <div className="py-20 px-6 text-center text-[#5e5e5e]">
            <p className="text-[15px] font-medium text-[#1f1f1f]">
              No conversations in this view
            </p>
            <p className="mt-1 text-[13px]">
              Try clearing your search filter or switching folders from the left sidebar.
            </p>
            {(searchQuery.trim() || activeLabel || activeFolder !== 'inbox') && (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-4 px-5 py-2 rounded-full bg-[#0b57d0] text-white text-[13px] font-medium hover:bg-[#0842a0] transition-colors"
              >
                Return to Inbox
              </button>
            )}
          </div>
        ) : (
          threads.map((thread) => {
            const isSelected = selectedIds.includes(thread.id);
            const rowIsUnread = isThreadUnreadForProfile(thread, activeProfileId);
            const lastMsg = thread.messages[thread.messages.length - 1];
            const firstMsg = thread.messages[0];
            const firstResolved = resolveMessageParticipants(firstMsg, profiles);
            const lastResolved = resolveMessageParticipants(lastMsg, profiles);
            const senderDisplay =
              thread.messages.length > 1
                ? firstResolved.senderName === lastResolved.senderName
                  ? firstResolved.senderName
                  : `${firstResolved.senderName}, ${
                      lastResolved.senderName === 'Alex Mercer'
                        ? 'me'
                        : lastResolved.senderName
                    }`
                : lastResolved.senderName === 'Alex Mercer'
                ? `To: ${lastResolved.toEmails[0] ?? 'Recipient'}`
                : lastResolved.senderName;

            const visibleLabels = thread.labels.filter(
              (l) => l.toLowerCase() !== 'inbox'
            );

            return (
              <div
                key={thread.id}
                data-testid={`email-row-${thread.id}`}
                className={`group relative flex items-center px-4 gap-3 cursor-pointer transition-colors ${rowHeightClass} ${
                  isSelected
                    ? 'bg-[#c2dbff]/45'
                    : rowIsUnread
                    ? 'bg-white hover:shadow-[inset_1px_0_0_#dadce0,inset_-1px_0_0_#dadce0,0_1px_2px_0_rgba(60,64,67,0.3)] hover:z-10'
                    : 'bg-[#f2f6fc] hover:shadow-[inset_1px_0_0_#dadce0,inset_-1px_0_0_#dadce0,0_1px_2px_0_rgba(60,64,67,0.3)] hover:z-10'
                }`}
              >
                {/* Checkbox */}
                <label
                  onClick={(e) => e.stopPropagation()}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.06] shrink-0 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    aria-label={`Select ${thread.subject}`}
                    checked={isSelected}
                    onChange={() => onToggleSelect(thread.id)}
                    className="w-4 h-4 accent-[#0b57d0] rounded cursor-pointer"
                  />
                </label>

                {/* Star */}
                <button
                  type="button"
                  aria-label={
                    thread.isStarred
                      ? `Unstar ${thread.subject}`
                      : `Star ${thread.subject}`
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleStar(thread.id);
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.06] shrink-0"
                >
                  <Star
                    className={`w-[17px] h-[17px] ${
                      thread.isStarred
                        ? 'fill-[#f4b400] text-[#f4b400]'
                        : 'text-[#80868b]'
                    }`}
                    strokeWidth={1.75}
                  />
                </button>

                {/* Clickable Row Body */}
                <button
                  type="button"
                  onClick={() => onOpenThread(thread.id)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left py-1"
                >
                  {/* Sender Column */}
                  <span
                    className={`w-[190px] shrink-0 truncate text-[14px] ${
                      rowIsUnread
                        ? 'font-bold text-[#1f1f1f]'
                        : 'font-normal text-[#444746]'
                    }`}
                  >
                    {senderDisplay}
                    {thread.messages.length > 1 && (
                      <span className="ml-1.5 text-[12px] font-normal text-[#5e5e5e] tabular-nums">
                        {thread.messages.length}
                      </span>
                    )}
                  </span>

                  {/* Labels + Subject + Snippet */}
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 text-[14px]">
                    {visibleLabels.slice(0, 2).map((lbl) => {
                      const style = getLabelChipStyle(lbl);
                      return (
                        <span
                          key={lbl}
                          className="px-1.5 py-0.5 rounded-[4px] text-[11px] leading-none shrink-0"
                          style={{
                            backgroundColor: style.bg,
                            color: style.text,
                          }}
                        >
                          {lbl}
                        </span>
                      );
                    })}

                    <div className="flex-1 min-w-0 truncate">
                      <span
                        className={
                          rowIsUnread
                            ? 'font-bold text-[#1f1f1f]'
                            : 'font-normal text-[#1f1f1f]'
                        }
                      >
                        {thread.subject}
                      </span>
                      <span className="text-[#5e5e5e] font-normal">
                        {' '}— {thread.snippet}
                      </span>
                    </div>
                  </div>

                  {/* Attachment indicator */}
                  {thread.hasAttachments && (
                    <Paperclip
                      aria-label="Has attachment"
                      className="w-3.5 h-3.5 text-[#5e5e5e] shrink-0"
                    />
                  )}
                </button>

                {/* Date (hidden on hover when actions appear) */}
                <span
                  className={`w-[84px] text-right text-[12px] tabular-nums whitespace-nowrap truncate shrink-0 group-hover:hidden ${
                    rowIsUnread
                      ? 'font-bold text-[#1f1f1f]'
                      : 'font-normal text-[#5e5e5e]'
                  }`}
                >
                  {thread.dateLabel}
                </span>

                {/* Row Hover Quick Actions */}
                <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Archive ${thread.subject}`}
                    title="Archive"
                    onClick={(e) => {
                      e.stopPropagation();
                      onArchiveThread(thread.id);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
                  >
                    <Archive className="w-[16px] h-[16px]" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${thread.subject}`}
                    title="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
                  >
                    <Trash2 className="w-[16px] h-[16px]" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    aria-label={
                      rowIsUnread
                        ? `Mark ${thread.subject} as read`
                        : `Mark ${thread.subject} as unread`
                    }
                    title={rowIsUnread ? 'Mark as read' : 'Mark as unread'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleReadThread(thread.id, !rowIsUnread);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
                  >
                    {rowIsUnread ? (
                      <MailOpen className="w-[16px] h-[16px]" strokeWidth={1.75} />
                    ) : (
                      <Mail className="w-[16px] h-[16px]" strokeWidth={1.75} />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Snooze ${thread.subject}`}
                    title="Snooze"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSnoozeThread(thread.id);
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
                  >
                    <Clock className="w-[16px] h-[16px]" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
