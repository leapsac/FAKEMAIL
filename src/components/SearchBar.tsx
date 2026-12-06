import React, { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { AdvancedSearchFilters } from '../types/mail';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  advancedFilters: AdvancedSearchFilters;
  onApplyAdvancedFilters: (filters: AdvancedSearchFilters) => void;
  onClearAll: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  advancedFilters,
  onApplyAdvancedFilters,
  onClearAll,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState<AdvancedSearchFilters>(advancedFilters);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftFilters(advancedFilters);
  }, [advancedFilters]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowFilters(false);
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const hasActiveAdvanced = Boolean(
    advancedFilters.from ||
      advancedFilters.to ||
      advancedFilters.subject ||
      advancedFilters.hasWords ||
      advancedFilters.hasAttachment
  );

  const isLightSurface = isFocused || showFilters || Boolean(query);

  const handleSubmitFilters = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyAdvancedFilters(draftFilters);
    setShowFilters(false);
  };

  const handleResetFilters = () => {
    const empty: AdvancedSearchFilters = {
      from: '',
      to: '',
      subject: '',
      hasWords: '',
      hasAttachment: false,
      dateWithin: 'any',
    };
    setDraftFilters(empty);
    onApplyAdvancedFilters(empty);
  };

  return (
    <div ref={containerRef} className="relative flex-1 max-w-[720px] min-w-[240px]">
      <div
        className={`flex items-center h-12 rounded-full transition-colors duration-150 px-2 ${
          isLightSurface
            ? 'bg-white text-[#1f1f1f] shadow-[0_1px_3px_0_rgba(0,0,0,0.3)]'
            : 'bg-[#282a2c] text-[#e3e3e3] hover:bg-[#333537]'
        }`}
      >
        <button
          type="button"
          aria-label="Search mail"
          onClick={() => setIsFocused(true)}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            isLightSurface
              ? 'text-[#444746] hover:bg-[#1f1f1f]/[0.08]'
              : 'text-[#c4c7c5] hover:bg-white/[0.1]'
          }`}
        >
          <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        <input
          type="text"
          value={query}
          aria-label="Search mail input"
          onFocus={() => setIsFocused(true)}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search mail"
          className={`flex-1 bg-transparent border-0 outline-none text-[16px] leading-6 px-1.5 min-w-0 ${
            isLightSurface
              ? 'text-[#1f1f1f] placeholder-[#5e5e5e]'
              : 'text-[#e3e3e3] placeholder-[#c4c7c5]'
          }`}
        />

        {(query || hasActiveAdvanced) && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onClearAll();
              handleResetFilters();
            }}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              isLightSurface
                ? 'text-[#444746] hover:bg-[#1f1f1f]/[0.08]'
                : 'text-[#c4c7c5] hover:bg-white/[0.1]'
            }`}
          >
            <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
        )}

        <button
          type="button"
          aria-label="Show search options"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((v) => !v)}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            hasActiveAdvanced
              ? 'text-[#0b57d0] bg-[#d3e3fd]'
              : isLightSurface
              ? 'text-[#444746] hover:bg-[#1f1f1f]/[0.08]'
              : 'text-[#c4c7c5] hover:bg-white/[0.1]'
          }`}
        >
          <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>
      </div>

      {showFilters && (
        <form
          onSubmit={handleSubmitFilters}
          aria-label="Advanced search filters"
          className="absolute left-0 right-0 top-[52px] z-50 bg-white text-[#1f1f1f] rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.28)] border border-[#e0e2e0] p-5"
        >
          <div className="space-y-3 text-[13px]">
            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="adv-from" className="text-[#5e5e5e]">
                From
              </label>
              <input
                id="adv-from"
                type="text"
                value={draftFilters.from}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, from: e.target.value }))
                }
                placeholder="e.g. Raj Roy or elena@..."
                className="border-b border-[#dadce0] focus:border-[#0b57d0] outline-none py-1 text-[#1f1f1f]"
              />
            </div>

            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="adv-to" className="text-[#5e5e5e]">
                To
              </label>
              <input
                id="adv-to"
                type="text"
                value={draftFilters.to}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, to: e.target.value }))
                }
                className="border-b border-[#dadce0] focus:border-[#0b57d0] outline-none py-1 text-[#1f1f1f]"
              />
            </div>

            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="adv-subject" className="text-[#5e5e5e]">
                Subject
              </label>
              <input
                id="adv-subject"
                type="text"
                value={draftFilters.subject}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, subject: e.target.value }))
                }
                className="border-b border-[#dadce0] focus:border-[#0b57d0] outline-none py-1 text-[#1f1f1f]"
              />
            </div>

            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="adv-words" className="text-[#5e5e5e]">
                Has the words
              </label>
              <input
                id="adv-words"
                type="text"
                value={draftFilters.hasWords}
                onChange={(e) =>
                  setDraftFilters((prev) => ({ ...prev, hasWords: e.target.value }))
                }
                className="border-b border-[#dadce0] focus:border-[#0b57d0] outline-none py-1 text-[#1f1f1f]"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                id="adv-attachment"
                type="checkbox"
                checked={draftFilters.hasAttachment}
                onChange={(e) =>
                  setDraftFilters((prev) => ({
                    ...prev,
                    hasAttachment: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-[#0b57d0] rounded"
              />
              <label htmlFor="adv-attachment" className="text-[#1f1f1f] cursor-pointer">
                Has attachment
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[#eceff1]">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-1.5 text-[13px] font-medium text-[#444746] hover:bg-[#f1f3f4] rounded-full transition-colors"
            >
              Clear
            </button>
            <button
              type="submit"
              className="px-5 py-1.5 text-[13px] font-medium text-white bg-[#0b57d0] hover:bg-[#0842a0] rounded-full transition-colors"
            >
              Search
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
