import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle, Menu, Settings, Sparkles } from 'lucide-react';
import { AdvancedSearchFilters, DemoAccount } from '../types/mail';
import { ProfileMenu } from './ProfileMenu';
import { SearchBar } from './SearchBar';

interface HeaderProps {
  account: DemoAccount;
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  advancedFilters: AdvancedSearchFilters;
  onApplyAdvancedFilters: (filters: AdvancedSearchFilters) => void;
  onClearSearch: () => void;
  onToggleSettings: () => void;
  isSettingsOpen: boolean;
  onResetDemoData: () => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  account,
  isSidebarCollapsed,
  onToggleSidebar,
  searchQuery,
  onSearchQueryChange,
  advancedFilters,
  onApplyAdvancedFilters,
  onClearSearch,
  onToggleSettings,
  isSettingsOpen,
  onResetDemoData,
  onGoHome,
}) => {
  const [openMenu, setOpenMenu] = useState<
    null | 'support' | 'gemini' | 'upgrade' | 'profile'
  >(null);
  const rightAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rightAreaRef.current && !rightAreaRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-16 w-full bg-[#131314] text-[#e3e3e3] flex items-center px-3 shrink-0 relative z-30">
      {/* Left: Hamburger + Gmail Multicolor Logo + Wordmark + Demo Tag */}
      <div className="flex items-center w-[244px] shrink-0 gap-1">
        <button
          type="button"
          aria-label={isSidebarCollapsed ? 'Expand main menu' : 'Collapse main menu'}
          onClick={onToggleSidebar}
          className="w-12 h-12 rounded-full flex items-center justify-center text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-white/[0.1] transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          aria-label="Gmail Home"
          className="flex items-center gap-2.5 px-1.5 py-1 rounded-lg hover:bg-white/[0.06] transition-colors shrink-0"
        >
          {/* Authentic Gmail Multicolor M Envelope SVG */}
          <svg
            width="28"
            height="21"
            viewBox="0 0 28 21"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M1.9 20.5H6.2V10.1L0 5.4V18.6C0 19.65 0.85 20.5 1.9 20.5Z"
              fill="#4285F4"
            />
            <path
              d="M21.8 20.5H26.1C27.15 20.5 28 19.65 28 18.6V5.4L21.8 10.1V20.5Z"
              fill="#34A853"
            />
            <path
              d="M21.8 2.1V10.1L28 5.4V2.9C28 0.55 25.3 -0.8 23.4 0.65L21.8 2.1Z"
              fill="#FBBC04"
            />
            <path
              d="M6.2 10.1V2.1L14 8L21.8 2.1V10.1L14 16L6.2 10.1Z"
              fill="#EA4335"
            />
            <path
              d="M0 2.9V5.4L6.2 10.1V2.1L4.6 0.65C2.7 -0.8 0 0.55 0 2.9Z"
              fill="#C5221F"
            />
          </svg>
          <span className="text-[22px] font-normal tracking-[-0.015em] text-[#e3e3e3] leading-none">
            Gmail
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-[#c4c7c5] border border-[#5f6368]/80 bg-white/[0.04] rounded px-1.5 py-0.5 leading-none">
            DEMO
          </span>
        </button>
      </div>

      {/* Center: Rounded Search Bar */}
      <div className="flex-1 flex items-center pl-1 pr-4 min-w-0">
        <SearchBar
          query={searchQuery}
          onQueryChange={onSearchQueryChange}
          advancedFilters={advancedFilters}
          onApplyAdvancedFilters={onApplyAdvancedFilters}
          onClearAll={onClearSearch}
        />
      </div>

      {/* Right: Support, Settings, Gemini Sparkle, Upgrade, Profile Avatar */}
      <div
        ref={rightAreaRef}
        className="flex items-center gap-0.5 shrink-0 relative"
      >
        <button
          type="button"
          aria-label="Support and help"
          aria-expanded={openMenu === 'support'}
          onClick={() =>
            setOpenMenu((prev) => (prev === 'support' ? null : 'support'))
          }
          className="w-10 h-10 rounded-full flex items-center justify-center text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-white/[0.1] transition-colors"
        >
          <HelpCircle className="w-[20px] h-[20px]" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          aria-label="Settings"
          aria-expanded={isSettingsOpen}
          onClick={() => {
            setOpenMenu(null);
            onToggleSettings();
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            isSettingsOpen
              ? 'bg-white/20 text-white'
              : 'text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-white/[0.1]'
          }`}
        >
          <Settings className="w-[20px] h-[20px]" strokeWidth={1.75} />
        </button>

        {/* Google-style Gemini-inspired decorative four-point star icon */}
        <button
          type="button"
          aria-label="Smart workspace tools"
          aria-expanded={openMenu === 'gemini'}
          onClick={() =>
            setOpenMenu((prev) => (prev === 'gemini' ? null : 'gemini'))
          }
          className="w-10 h-10 rounded-full flex items-center justify-center text-[#c4c7c5] hover:text-[#e3e3e3] hover:bg-white/[0.1] transition-colors"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M12 2C12.3 7.1 16.9 11.7 22 12C16.9 12.3 12.3 16.9 12 22C11.7 16.9 7.1 12.3 2 12C7.1 11.7 11.7 7.1 12 2Z"
              fill="currentColor"
            />
          </svg>
        </button>

        {/* Upgrade Button */}
        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === 'upgrade' ? null : 'upgrade'))
          }
          className="ml-1.5 mr-1.5 h-9 px-3.5 rounded-full bg-[#282a2c] hover:bg-[#333537] border border-[#5f6368]/70 text-[13px] font-medium text-[#e3e3e3] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#a8c7fa]" strokeWidth={1.85} />
          <span>Upgrade</span>
        </button>

        {/* Profile Avatar */}
        <button
          type="button"
          aria-label={`Account: ${account.name} (${account.email})`}
          aria-expanded={openMenu === 'profile'}
          onClick={() =>
            setOpenMenu((prev) => (prev === 'profile' ? null : 'profile'))
          }
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/[0.1] transition-colors p-1"
        >
          <img
            src={account.avatarUrl}
            alt={account.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover ring-1 ring-white/25"
          />
        </button>

        {/* Support Popover */}
        {openMenu === 'support' && (
          <div
            role="dialog"
            aria-label="Support and keyboard shortcuts"
            className="absolute right-24 top-[54px] z-50 w-64 rounded-xl bg-white text-[#1f1f1f] shadow-[0_6px_20px_rgba(0,0,0,0.28)] border border-[#e0e2e0] py-2 text-[13px]"
          >
            <div className="px-4 py-2 font-medium border-b border-[#f1f3f4]">
              Help & Demo Guide
            </div>
            <div className="px-4 py-2.5 text-[#444746] space-y-1.5">
              <p>Click any row to open the thread.</p>
              <p>Use Compose to create local drafts or demo replies.</p>
              <p>All changes persist locally in your browser.</p>
            </div>
          </div>
        )}

        {/* Gemini Decorative Tool Popover */}
        {openMenu === 'gemini' && (
          <div
            role="dialog"
            aria-label="Workspace Side Panel Info"
            className="absolute right-16 top-[54px] z-50 w-72 rounded-xl bg-white text-[#1f1f1f] shadow-[0_6px_20px_rgba(0,0,0,0.28)] border border-[#e0e2e0] p-4 text-[13px]"
          >
            <p className="font-medium text-[#1f1f1f] mb-1">
              Workspace Assistant (Visual Demo)
            </p>
            <p className="text-[#5e5e5e] leading-relaxed">
              Visual recreation of the Gmail header assistant entry point. No
              external AI calls or account connections are active in this
              standalone demo.
            </p>
          </div>
        )}

        {/* Upgrade Popover */}
        {openMenu === 'upgrade' && (
          <div
            role="dialog"
            aria-label="Upgrade plan information"
            className="absolute right-8 top-[54px] z-50 w-72 rounded-xl bg-white text-[#1f1f1f] shadow-[0_6px_20px_rgba(0,0,0,0.28)] border border-[#e0e2e0] p-4 text-[13px]"
          >
            <p className="font-medium text-[#1f1f1f] mb-1">
              Workspace Storage & Tracking
            </p>
            <p className="text-[#5e5e5e] leading-relaxed mb-3">
              Demo preview of the Gmail storage and tracking upgrade prompt.
              Local Mailsuite-style visual indicators are enabled by default.
            </p>
            <button
              type="button"
              onClick={() => setOpenMenu(null)}
              className="px-4 py-1.5 rounded-full bg-[#0b57d0] text-white text-[12px] font-medium hover:bg-[#0842a0] transition-colors"
            >
              Got it
            </button>
          </div>
        )}

        {/* Profile Menu */}
        {openMenu === 'profile' && (
          <ProfileMenu
            account={account}
            onClose={() => setOpenMenu(null)}
            onResetDemoData={onResetDemoData}
          />
        )}
      </div>
    </header>
  );
};
