import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderInput,
  Mail,
  MailOpen,
  MoreVertical,
  OctagonAlert,
  RotateCw,
  Tag,
  Trash2,
} from 'lucide-react';
import { EmailThread, MailLabel } from '../types/mail';

interface ToolbarProps {
  mode: 'list' | 'conversation';
  // List mode props
  totalCount: number;
  currentIndex: number;
  selectedIds: string[];
  allVisibleSelected: boolean;
  someVisibleSelected: boolean;
  onToggleSelectAll: () => void;
  onSelectByFilter: (filter: 'all' | 'none' | 'read' | 'unread' | 'starred') => void;
  onRefresh: () => void;
  // Conversation mode props
  activeThread?: EmailThread;
  labels: MailLabel[];
  onBack?: () => void;
  onArchive: () => void;
  onReportSpam: () => void;
  onDelete: () => void;
  onMarkUnread: () => void;
  onMarkRead?: () => void;
  onSnooze: () => void;
  onMoveTo: (folder: 'inbox' | 'spam' | 'trash' | 'snoozed') => void;
  onToggleLabel?: (labelName: string) => void;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  mode,
  totalCount,
  currentIndex,
  selectedIds,
  allVisibleSelected,
  someVisibleSelected,
  onToggleSelectAll,
  onSelectByFilter,
  onRefresh,
  activeThread,
  labels,
  onBack,
  onArchive,
  onReportSpam,
  onDelete,
  onMarkUnread,
  onMarkRead,
  onSnooze,
  onMoveTo,
  onToggleLabel,
  onPrev,
  onNext,
  canPrev,
  canNext,
}) => {
  const [openDropdown, setOpenDropdown] = useState<
    null | 'select' | 'move' | 'label' | 'more'
  >(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const hasListSelection = mode === 'list' && selectedIds.length > 0;

  return (
    <div
      ref={toolbarRef}
      className="h-12 px-4 flex items-center justify-between border-b border-[#e8eaed] bg-white rounded-t-2xl shrink-0 relative z-20"
    >
      {/* Left Action Group */}
      <div className="flex items-center gap-0.5">
        {mode === 'conversation' ? (
          <>
            <button
              type="button"
              aria-label="Back to inbox"
              title="Back"
              onClick={onBack}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors mr-2"
            >
              <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              aria-label="Archive"
              title="Archive"
              onClick={onArchive}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <Archive className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              aria-label="Report spam"
              title="Report spam"
              onClick={onReportSpam}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <OctagonAlert className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              aria-label="Delete"
              title="Delete"
              onClick={onDelete}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <Trash2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <span className="h-5 w-[1px] bg-[#dadce0] mx-1.5" aria-hidden="true" />

            <button
              type="button"
              aria-label="Mark as unread"
              title="Mark as unread"
              onClick={onMarkUnread}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <Mail className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              aria-label="Snooze or set reminder"
              title="Snooze / Reminder"
              onClick={onSnooze}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            {/* Move to dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Move to"
                title="Move to"
                aria-expanded={openDropdown === 'move'}
                onClick={() =>
                  setOpenDropdown((v) => (v === 'move' ? null : 'move'))
                }
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
              >
                <FolderInput className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>

              {openDropdown === 'move' && (
                <div className="absolute left-0 top-10 z-40 w-48 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                  <div className="px-3 py-1 text-[11px] font-medium text-[#5e5e5e] uppercase tracking-wider">
                    Move to
                  </div>
                  {(
                    [
                      { id: 'inbox', label: 'Inbox' },
                      { id: 'snoozed', label: 'Snoozed' },
                      { id: 'spam', label: 'Spam' },
                      { id: 'trash', label: 'Trash' },
                    ] as const
                  ).map((dest) => (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => {
                        onMoveTo(dest.id);
                        setOpenDropdown(null);
                      }}
                      className="w-full px-4 py-1.5 text-left hover:bg-[#f2f6fc] transition-colors"
                    >
                      {dest.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Labels dropdown */}
            {onToggleLabel && activeThread && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Labels"
                  title="Labels"
                  aria-expanded={openDropdown === 'label'}
                  onClick={() =>
                    setOpenDropdown((v) => (v === 'label' ? null : 'label'))
                  }
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
                >
                  <Tag className="w-[17px] h-[17px]" strokeWidth={1.75} />
                </button>

                {openDropdown === 'label' && (
                  <div className="absolute left-0 top-10 z-40 w-52 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                    <div className="px-3 py-1 text-[11px] font-medium text-[#5e5e5e] uppercase tracking-wider">
                      Label as
                    </div>
                    {labels.map((lbl) => {
                      const checked = activeThread.labels.some(
                        (l) => l.toLowerCase() === lbl.name.toLowerCase()
                      );
                      return (
                        <button
                          key={lbl.id}
                          type="button"
                          onClick={() => onToggleLabel(lbl.name)}
                          className="w-full px-3 py-1.5 flex items-center gap-2.5 text-left hover:bg-[#f2f6fc] transition-colors"
                        >
                          <input
                            type="checkbox"
                            readOnly
                            checked={checked}
                            className="w-3.5 h-3.5 accent-[#0b57d0] pointer-events-none"
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: lbl.color }}
                          />
                          <span className="truncate">{lbl.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* More options */}
            <div className="relative">
              <button
                type="button"
                aria-label="More conversation options"
                title="More"
                aria-expanded={openDropdown === 'more'}
                onClick={() =>
                  setOpenDropdown((v) => (v === 'more' ? null : 'more'))
                }
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
              >
                <MoreVertical className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>

              {openDropdown === 'more' && (
                <div className="absolute left-0 top-10 z-40 w-48 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkUnread();
                      setOpenDropdown(null);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#f2f6fc]"
                  >
                    Mark as unread
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSnooze();
                      setOpenDropdown(null);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#f2f6fc]"
                  >
                    Snooze until Monday
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onArchive();
                      setOpenDropdown(null);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#f2f6fc]"
                  >
                    Archive conversation
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Select all checkbox + dropdown */}
            <div className="relative flex items-center mr-1">
              <label className="w-8 h-9 rounded flex items-center justify-center hover:bg-[#1f1f1f]/[0.08] cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Select all conversations"
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) {
                      el.indeterminate = !allVisibleSelected && someVisibleSelected;
                    }
                  }}
                  onChange={onToggleSelectAll}
                  className="w-4 h-4 accent-[#0b57d0] rounded cursor-pointer"
                />
              </label>
              <button
                type="button"
                aria-label="Selection filter options"
                onClick={() =>
                  setOpenDropdown((v) => (v === 'select' ? null : 'select'))
                }
                className="w-5 h-9 rounded flex items-center justify-center text-[#444746] hover:bg-[#1f1f1f]/[0.08]"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {openDropdown === 'select' && (
                <div className="absolute left-0 top-10 z-40 w-36 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                  {(['all', 'none', 'read', 'unread', 'starred'] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          onSelectByFilter(f);
                          setOpenDropdown(null);
                        }}
                        className="w-full px-4 py-1.5 text-left capitalize hover:bg-[#f2f6fc]"
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {hasListSelection ? (
              <>
                <button
                  type="button"
                  aria-label="Archive selected"
                  title="Archive"
                  onClick={onArchive}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08]"
                >
                  <Archive className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label="Report spam selected"
                  title="Report spam"
                  onClick={onReportSpam}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08]"
                >
                  <OctagonAlert className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label="Delete selected"
                  title="Delete"
                  onClick={onDelete}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08]"
                >
                  <Trash2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label="Mark selected as read"
                  title="Mark as read"
                  onClick={onMarkRead}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08]"
                >
                  <MailOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label="Mark selected as unread"
                  title="Mark as unread"
                  onClick={onMarkUnread}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08]"
                >
                  <Mail className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-label="Refresh"
                  title="Refresh"
                  onClick={onRefresh}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
                >
                  <RotateCw className="w-[17px] h-[17px]" strokeWidth={1.75} />
                </button>
                <div className="relative">
                  <button
                    type="button"
                    aria-label="More list options"
                    title="More"
                    onClick={() =>
                      setOpenDropdown((v) => (v === 'more' ? null : 'more'))
                    }
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#444746]/[0.08] transition-colors"
                  >
                    <MoreVertical className="w-[17px] h-[17px]" strokeWidth={1.75} />
                  </button>
                  {openDropdown === 'more' && (
                    <div className="absolute left-0 top-10 z-40 w-48 bg-white rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#e0e2e0] py-1.5 text-[13px] text-[#1f1f1f]">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectByFilter('all');
                          setOpenDropdown(null);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-[#f2f6fc]"
                      >
                        Select all conversations
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRefresh();
                          setOpenDropdown(null);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-[#f2f6fc]"
                      >
                        Sync inbox now
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Right Pagination & Prev/Next */}
      <div className="flex items-center gap-1 text-[12px] text-[#5e5e5e] tabular-nums">
        <span className="px-2 py-1 rounded hover:bg-[#1f1f1f]/[0.06] cursor-default select-none">
          {mode === 'conversation'
            ? totalCount > 0
              ? `${currentIndex + 1} of ${totalCount}`
              : '0 of 0'
            : totalCount > 0
            ? `1–${totalCount} of ${totalCount}`
            : '0 of 0'}
        </span>

        <button
          type="button"
          aria-label={mode === 'conversation' ? 'Newer conversation' : 'Previous page'}
          disabled={!canPrev}
          onClick={onPrev}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            canPrev
              ? 'text-[#444746] hover:bg-[#1f1f1f]/[0.08]'
              : 'text-[#bdbdbd] cursor-default'
          }`}
        >
          <ChevronLeft className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          aria-label={mode === 'conversation' ? 'Older conversation' : 'Next page'}
          disabled={!canNext}
          onClick={onNext}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            canNext
              ? 'text-[#444746] hover:bg-[#1f1f1f]/[0.08]'
              : 'text-[#bdbdbd] cursor-default'
          }`}
        >
          <ChevronRight className="w-[18px] h-[18px]" />
        </button>
      </div>
    </div>
  );
};
