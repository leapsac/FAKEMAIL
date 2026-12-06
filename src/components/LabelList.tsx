import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { MailLabel } from '../types/mail';

interface LabelListProps {
  labels: MailLabel[];
  activeLabel: string | null;
  isCollapsed: boolean;
  onSelectLabel: (labelName: string) => void;
  onAddLabel: (name: string) => void;
}

export const LabelList: React.FC<LabelListProps> = ({
  labels,
  activeLabel,
  isCollapsed,
  onSelectLabel,
  onAddLabel,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabelName.trim();
    if (trimmed) {
      onAddLabel(trimmed);
      setNewLabelName('');
      setIsAdding(false);
    }
  };

  if (isCollapsed) {
    return (
      <div className="pt-3 border-t border-white/10 mt-2 flex flex-col items-center gap-1">
        {labels.slice(0, 4).map((label) => {
          const isActive =
            activeLabel?.toLowerCase() === label.name.toLowerCase();
          return (
            <button
              key={label.id}
              type="button"
              title={label.name}
              aria-label={`Label: ${label.name}`}
              onClick={() => onSelectLabel(label.name)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                isActive ? 'bg-white/20' : 'hover:bg-white/10'
              }`}
            >
              <svg
                width="18"
                height="14"
                viewBox="0 0 20 14"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M13.5 0.5H2C1.17 0.5 0.5 1.17 0.5 2V12C0.5 12.83 1.17 13.5 2 13.5H13.5C14 13.5 14.47 13.25 14.75 12.84L19 7L14.75 1.16C14.47 0.75 14 0.5 13.5 0.5Z"
                  fill={label.color}
                />
              </svg>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mt-4 pt-2">
      <div className="flex items-center justify-between pl-6 pr-3 py-1.5">
        <span className="text-[14px] font-medium tracking-[0.01em] text-[#e3e3e3]">
          Labels
        </span>
        <button
          type="button"
          aria-label="Create new label"
          onClick={() => setIsAdding((v) => !v)}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#c4c7c5] hover:text-white hover:bg-white/[0.1] transition-colors"
        >
          {isAdding ? (
            <X className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <Plus className="w-4 h-4" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="px-4 py-1.5 flex items-center gap-1.5">
          <input
            type="text"
            value={newLabelName}
            onChange={(e) => setNewLabelName(e.target.value)}
            placeholder="New label name"
            aria-label="New label name"
            autoFocus
            className="flex-1 min-w-0 bg-[#2e2f33] text-[#e3e3e3] placeholder-[#9aa0a6] text-[13px] rounded px-2.5 py-1 outline-none border border-[#5f6368] focus:border-[#a8c7fa]"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded bg-[#a8c7fa] text-[#041e49] text-[12px] font-medium hover:bg-[#d3e3fd]"
          >
            Add
          </button>
        </form>
      )}

      <ul className="mt-0.5 space-y-0.5">
        {labels.map((label) => {
          const isActive =
            activeLabel?.toLowerCase() === label.name.toLowerCase();
          return (
            <li key={label.id}>
              <button
                type="button"
                onClick={() => onSelectLabel(label.name)}
                className={`w-[calc(100%-12px)] h-8 pl-6 pr-4 rounded-r-full flex items-center gap-4 text-[14px] transition-colors ${
                  isActive
                    ? 'bg-[#3c4043] text-white font-medium'
                    : 'text-[#e3e3e3] hover:bg-white/[0.08] font-normal'
                }`}
              >
                {/* Gmail Colored Label Arrow Icon */}
                <svg
                  width="18"
                  height="14"
                  viewBox="0 0 20 14"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <path
                    d="M13.5 0.5H2C1.17 0.5 0.5 1.17 0.5 2V12C0.5 12.83 1.17 13.5 2 13.5H13.5C14 13.5 14.47 13.25 14.75 12.84L19 7L14.75 1.16C14.47 0.75 14 0.5 13.5 0.5Z"
                    fill={label.color}
                  />
                </svg>
                <span className="truncate">{label.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
