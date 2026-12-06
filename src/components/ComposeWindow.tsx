import React, { useRef, useState } from 'react';
import {
  Bold,
  Clock,
  Italic,
  Link2,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Paperclip,
  Smile,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import { ComposeDraft, ParticipantProfile } from '../types/mail';
import { getTodayInputValues } from '../utils/dateTimeUtils';

interface ComposeWindowProps {
  draft: ComposeDraft;
  activeProfile: ParticipantProfile;
  isSettingsOpen?: boolean;
  onChange: (updated: ComposeDraft) => void;
  onSend: (draft: ComposeDraft) => void;
  onDiscard: () => void;
  onClose: () => void;
}

const COMPOSE_EMOJIS = ['👋', '👍', '🚀', '✅', '📅', '💡'];

export const ComposeWindow: React.FC<ComposeWindowProps> = ({
  draft,
  activeProfile,
  isSettingsOpen = false,
  onChange,
  onSend,
  onDiscard,
  onClose,
}) => {
  const [showFormatting, setShowFormatting] = useState(true);
  const [showEmojiMenu, setShowEmojiMenu] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [showCustomTime, setShowCustomTime] = useState(
    Boolean(draft.useCustomTimestamp)
  );
  const [linkUrl, setLinkUrl] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<ComposeDraft>) => {
    onChange({ ...draft, ...patch, updatedAt: Date.now() });
  };

  const applyWrapFormat = (prefix: string, suffix: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draft.body.slice(start, end) || 'text';
    const nextBody =
      draft.body.slice(0, start) +
      prefix +
      selected +
      suffix +
      draft.body.slice(end);
    update({ body: nextBody });
    requestAnimationFrame(() => {
      el.focus();
    });
  };

  const insertTextAtCursor = (snippet: string) => {
    const el = bodyRef.current;
    const pos = el ? el.selectionStart : draft.body.length;
    const nextBody =
      draft.body.slice(0, pos) + snippet + draft.body.slice(pos);
    update({ body: nextBody });
  };

  const handleToggleCustomTime = () => {
    const next = !showCustomTime;
    setShowCustomTime(next);
    const today = getTodayInputValues();
    update({
      useCustomTimestamp: next,
      customDate: draft.customDate || today.date,
      customTime: draft.customTime || today.time,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.to.trim()) {
      setErrorMsg('Please specify at least one recipient.');
      return;
    }
    if (!draft.subject.trim() && !draft.body.trim()) {
      setErrorMsg('Please enter a subject or message body.');
      return;
    }
    setErrorMsg('');
    onSend(draft);
  };

  const rightOffsetClass = isSettingsOpen ? 'right-[328px]' : 'right-14';

  const containerClass = draft.isMinimized
    ? `fixed bottom-0 ${rightOffsetClass} z-50 w-[270px] rounded-t-xl shadow-[0_6px_20px_rgba(0,0,0,0.3)] bg-white border border-[#dadce0]`
    : draft.isMaximized
    ? 'fixed inset-8 z-50 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.38)] bg-white border border-[#dadce0] flex flex-col'
    : `fixed bottom-0 ${rightOffsetClass} z-50 w-[520px] max-w-[calc(100vw-24px)] h-[490px] rounded-t-xl shadow-[0_8px_28px_rgba(0,0,0,0.32)] bg-white border border-[#dadce0] flex flex-col`;

  return (
    <div
      role="dialog"
      aria-label="Compose new message"
      data-sender-profile={activeProfile.id}
      data-sender-email={activeProfile.email}
      className={containerClass}
    >
      {/* Header Bar */}
      <div className="h-10 px-4 bg-[#f2f6fc] text-[#1f1f1f] rounded-t-xl flex items-center justify-between shrink-0 border-b border-[#e0e2e0]">
        <button
          type="button"
          onClick={() => update({ isMinimized: !draft.isMinimized })}
          className="text-[14px] font-medium truncate text-left flex-1"
        >
          {draft.subject.trim() || 'New Message'}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Minimize compose window"
            onClick={() =>
              update({ isMinimized: !draft.isMinimized, isMaximized: false })
            }
            className="w-6 h-6 rounded hover:bg-black/[0.08] flex items-center justify-center text-[#444746]"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label={draft.isMaximized ? 'Exit full screen' : 'Expand compose window'}
            onClick={() =>
              update({ isMaximized: !draft.isMaximized, isMinimized: false })
            }
            className="w-6 h-6 rounded hover:bg-black/[0.08] flex items-center justify-center text-[#444746]"
          >
            {draft.isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            aria-label="Save and close compose window"
            onClick={onClose}
            className="w-6 h-6 rounded hover:bg-black/[0.08] flex items-center justify-center text-[#444746]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!draft.isMinimized && (
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          {/* To / Cc / Bcc / Subject Fields */}
          <div className="px-4 text-[14px] text-[#1f1f1f] shrink-0">
            <div className="flex items-center border-b border-[#eceff1] py-2 gap-2">
              <label htmlFor="compose-to" className="text-[#5e5e5e] text-[13px] shrink-0">
                To
              </label>
              <input
                id="compose-to"
                type="text"
                value={draft.to}
                onChange={(e) => {
                  update({ to: e.target.value });
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Recipients"
                className="flex-1 outline-none text-[14px] min-w-0"
              />
              <div className="flex items-center gap-2 text-[13px] text-[#5e5e5e] shrink-0">
                {!draft.showCc && (
                  <button
                    type="button"
                    onClick={() => update({ showCc: true })}
                    className="hover:underline"
                  >
                    Cc
                  </button>
                )}
                {!draft.showBcc && (
                  <button
                    type="button"
                    onClick={() => update({ showBcc: true })}
                    className="hover:underline"
                  >
                    Bcc
                  </button>
                )}
              </div>
            </div>

            {draft.showCc && (
              <div className="flex items-center border-b border-[#eceff1] py-2 gap-2">
                <label htmlFor="compose-cc" className="text-[#5e5e5e] text-[13px] shrink-0">
                  Cc
                </label>
                <input
                  id="compose-cc"
                  type="text"
                  value={draft.cc}
                  onChange={(e) => update({ cc: e.target.value })}
                  className="flex-1 outline-none text-[14px] min-w-0"
                />
              </div>
            )}

            {draft.showBcc && (
              <div className="flex items-center border-b border-[#eceff1] py-2 gap-2">
                <label htmlFor="compose-bcc" className="text-[#5e5e5e] text-[13px] shrink-0">
                  Bcc
                </label>
                <input
                  id="compose-bcc"
                  type="text"
                  value={draft.bcc}
                  onChange={(e) => update({ bcc: e.target.value })}
                  className="flex-1 outline-none text-[14px] min-w-0"
                />
              </div>
            )}

            <div className="flex items-center border-b border-[#eceff1] py-2">
              <input
                id="compose-subject"
                type="text"
                aria-label="Subject"
                value={draft.subject}
                onChange={(e) => update({ subject: e.target.value })}
                placeholder="Subject"
                className="w-full outline-none text-[14px]"
              />
            </div>
          </div>

          {/* Body Editor */}
          <div className="flex-1 flex flex-col min-h-0 px-4 py-3">
            <textarea
              ref={bodyRef}
              aria-label="Message Body"
              value={draft.body}
              onChange={(e) => {
                update({ body: e.target.value });
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Write your email..."
              className="flex-1 w-full outline-none resize-none text-[14px] leading-[1.55] text-[#222222]"
            />

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {attachments.map((file, idx) => (
                  <span
                    key={`${file}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#f1f3f4] text-[12px] text-[#1f1f1f]"
                  >
                    <Paperclip className="w-3 h-3 text-[#5e5e5e]" />
                    <span>{file}</span>
                    <button
                      type="button"
                      aria-label={`Remove attachment ${file}`}
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#5e5e5e] hover:text-[#1f1f1f]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {errorMsg && (
              <p className="text-[12px] text-[#c5221f] pt-1">{errorMsg}</p>
            )}
          </div>

          {/* Optional Custom Timestamp Picker */}
          {showCustomTime && (
            <div className="mx-4 mb-1.5 px-3 py-2 rounded-lg bg-[#f2f6fc] border border-[#dadce0] flex flex-wrap items-center gap-2 text-[12px]">
              <input
                type="date"
                aria-label="Compose custom date"
                value={draft.customDate ?? ''}
                onChange={(e) =>
                  update({ customDate: e.target.value, manualTimestampText: '' })
                }
                className="h-7 px-2 rounded border border-[#dadce0] bg-white outline-none"
              />
              <input
                type="time"
                aria-label="Compose custom time"
                value={draft.customTime ?? ''}
                onChange={(e) =>
                  update({ customTime: e.target.value, manualTimestampText: '' })
                }
                className="h-7 px-2 rounded border border-[#dadce0] bg-white outline-none"
              />
              <input
                type="text"
                aria-label="Compose manual timestamp"
                value={draft.manualTimestampText ?? ''}
                onChange={(e) => update({ manualTimestampText: e.target.value })}
                placeholder="Or manual label"
                className="flex-1 min-w-[110px] h-7 px-2 rounded border border-[#dadce0] bg-white outline-none"
              />
            </div>
          )}

          {/* Formatting Toolbar */}
          {showFormatting && (
            <div className="mx-4 mb-1 px-2 py-1 rounded-lg bg-[#f8f9fa] border border-[#eceff1] flex items-center gap-1 text-[#444746]">
              <button
                type="button"
                aria-label="Bold"
                title="Bold"
                onClick={() => applyWrapFormat('**', '**')}
                className="w-7 h-7 rounded hover:bg-black/[0.08] flex items-center justify-center"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Italic"
                title="Italic"
                onClick={() => applyWrapFormat('_', '_')}
                className="w-7 h-7 rounded hover:bg-black/[0.08] flex items-center justify-center"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Underline"
                title="Underline"
                onClick={() => applyWrapFormat('<u>', '</u>')}
                className="w-7 h-7 rounded hover:bg-black/[0.08] flex items-center justify-center"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Bulleted list"
                title="Bulleted list"
                onClick={() => insertTextAtCursor('\n• ')}
                className="w-7 h-7 rounded hover:bg-black/[0.08] flex items-center justify-center"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <span className="ml-auto text-[11px] text-[#5e5e5e]">
                Draft saved locally
              </span>
            </div>
          )}

          {/* Inline Link Input */}
          {showLinkInput && (
            <div className="mx-4 mb-2 px-3 py-1.5 rounded-lg bg-[#f2f6fc] border border-[#dadce0] flex items-center gap-2 text-[12px]">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="flex-1 bg-white border border-[#dadce0] rounded px-2 py-1 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (linkUrl.trim()) {
                    insertTextAtCursor(` ${linkUrl.trim()} `);
                    setLinkUrl('');
                    setShowLinkInput(false);
                  }
                }}
                className="px-2.5 py-1 rounded bg-[#0b57d0] text-white font-medium"
              >
                Insert
              </button>
            </div>
          )}

          {/* Bottom Send & Tool Bar */}
          <div className="px-4 py-3 flex items-center justify-between relative shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                className="h-9 px-6 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] text-white text-[14px] font-medium transition-colors mr-1 cursor-pointer"
              >
                Send
              </button>

              <button
                type="button"
                aria-label="Formatting options"
                title="Formatting options"
                onClick={() => setShowFormatting((v) => !v)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-serif font-bold transition-colors ${
                  showFormatting
                    ? 'bg-[#e8eaed] text-[#1f1f1f]'
                    : 'text-[#444746] hover:bg-black/[0.08]'
                }`}
              >
                A
              </button>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setAttachments((prev) => [...prev, file.name]);
                  }
                }}
              />
              <button
                type="button"
                aria-label="Attach files"
                title="Attach files"
                onClick={() => fileInputRef.current?.click()}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label="Insert link"
                title="Insert link"
                onClick={() => setShowLinkInput((v) => !v)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
              >
                <Link2 className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Insert emoji"
                  title="Insert emoji"
                  onClick={() => setShowEmojiMenu((v) => !v)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
                >
                  <Smile className="w-4 h-4" />
                </button>
                {showEmojiMenu && (
                  <div className="absolute bottom-10 left-0 bg-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-[#dadce0] px-2 py-1 flex items-center gap-1">
                    {COMPOSE_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          insertTextAtCursor(em);
                          setShowEmojiMenu(false);
                        }}
                        className="w-7 h-7 rounded-full hover:bg-[#f1f3f4] flex items-center justify-center text-[15px]"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Custom timestamp"
                title="Custom timestamp"
                onClick={handleToggleCustomTime}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  showCustomTime
                    ? 'bg-[#d3e3fd] text-[#041e49]'
                    : 'text-[#444746] hover:bg-black/[0.08]'
                }`}
              >
                <Clock className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              aria-label="Discard draft"
              title="Discard draft"
              onClick={onDiscard}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
