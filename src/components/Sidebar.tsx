import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Clock,
  File,
  FolderOpen,
  Inbox,
  Mail,
  OctagonAlert,
  Pencil,
  Send,
  ShoppingBag,
  Star,
  Trash2,
  UserCog,
} from 'lucide-react';
import {
  FolderId,
  MailLabel,
  ParticipantId,
  ParticipantProfile,
} from '../types/mail';
import { FolderCounts } from '../utils/mailLogic';
import { LabelList } from './LabelList';

interface SidebarProps {
  isCollapsed: boolean;
  activeFolder: FolderId;
  activeLabel: string | null;
  counts: FolderCounts;
  labels: MailLabel[];
  activeProfile: ParticipantProfile;
  otherProfile: ParticipantProfile;
  onSwitchProfile: (nextId: ParticipantId) => void;
  onOpenProfileEditor: () => void;
  onCompose: () => void;
  onSelectFolder: (folder: FolderId) => void;
  onSelectLabel: (labelName: string) => void;
  onAddLabel: (name: string) => void;
}

interface NavItemConfig {
  id: FolderId;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  count?: number;
  countBold?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  activeFolder,
  activeLabel,
  counts,
  labels,
  activeProfile,
  otherProfile,
  onSwitchProfile,
  onOpenProfileEditor,
  onCompose,
  onSelectFolder,
  onSelectLabel,
  onAddLabel,
}) => {
  const [showMore, setShowMore] = useState(false);

  const primaryItems: NavItemConfig[] = [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: Inbox,
      count: counts.inboxUnread > 0 ? counts.inboxUnread : undefined,
      countBold: true,
    },
    {
      id: 'starred',
      label: 'Starred',
      icon: Star,
      count: counts.starredCount > 0 ? counts.starredCount : undefined,
    },
    {
      id: 'snoozed',
      label: 'Snoozed',
      icon: Clock,
      count: counts.snoozedCount > 0 ? counts.snoozedCount : undefined,
    },
    {
      id: 'sent',
      label: 'Sent',
      icon: Send,
    },
    {
      id: 'drafts',
      label: 'Drafts',
      icon: File,
      count: counts.draftsCount > 0 ? counts.draftsCount : undefined,
      countBold: true,
    },
    {
      id: 'mycrm',
      label: 'MyCRM',
      icon: Briefcase,
      count: counts.mycrmCount > 0 ? counts.mycrmCount : undefined,
    },
    {
      id: 'all_files',
      label: 'All files',
      icon: FolderOpen,
    },
    {
      id: 'purchases',
      label: 'Purchases',
      icon: ShoppingBag,
      count: counts.purchasesCount > 0 ? counts.purchasesCount : undefined,
    },
  ];

  const moreItems: NavItemConfig[] = [
    { id: 'all_mail', label: 'All Mail', icon: Mail },
    {
      id: 'spam',
      label: 'Spam',
      icon: OctagonAlert,
      count: counts.spamCount > 0 ? counts.spamCount : undefined,
    },
    { id: 'trash', label: 'Trash', icon: Trash2 },
  ];

  const renderNavItem = (item: NavItemConfig) => {
    const Icon = item.icon;
    const isActive = !activeLabel && activeFolder === item.id;

    if (isCollapsed) {
      return (
        <li key={item.id} className="flex justify-center">
          <button
            type="button"
            title={item.label}
            aria-label={item.label}
            onClick={() => onSelectFolder(item.id)}
            className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              isActive
                ? 'bg-[#3c4043] text-white'
                : 'text-[#e3e3e3] hover:bg-white/[0.08]'
            }`}
          >
            <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2 : 1.75} />
            {item.count !== undefined && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#c5221f] text-white text-[10px] font-medium flex items-center justify-center tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        </li>
      );
    }

    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => onSelectFolder(item.id)}
          className={`w-[calc(100%-12px)] h-8 pl-6 pr-4 rounded-r-full flex items-center justify-between text-[14px] transition-colors ${
            isActive
              ? 'bg-[#3c4043] text-white font-medium'
              : 'text-[#e3e3e3] hover:bg-white/[0.08] font-normal'
          }`}
        >
          <span className="flex items-center gap-4 min-w-0">
            <Icon
              className={`w-[18px] h-[18px] shrink-0 ${
                isActive ? 'text-white' : 'text-[#c4c7c5]'
              }`}
              strokeWidth={isActive ? 2 : 1.75}
            />
            <span className="truncate">{item.label}</span>
          </span>
          {item.count !== undefined && (
            <span
              className={`text-[12px] tabular-nums ml-2 shrink-0 ${
                isActive || item.countBold
                  ? 'font-semibold text-white'
                  : 'text-[#c4c7c5]'
              }`}
            >
              {item.count}
            </span>
          )}
        </button>
      </li>
    );
  };

  const otherFirstName = otherProfile.name.split(' ')[0] || otherProfile.name;

  return (
    <aside
      aria-label="Mail navigation"
      className={`h-full bg-[#131314] text-[#e3e3e3] flex flex-col shrink-0 transition-[width] duration-150 ${
        isCollapsed ? 'w-[72px]' : 'w-[256px]'
      }`}
    >
      {/* Compose Button */}
      <div className={`pt-2 pb-4 ${isCollapsed ? 'px-2 flex justify-center' : 'px-2'}`}>
        <button
          type="button"
          onClick={onCompose}
          aria-label="Compose"
          className={`bg-white text-[#1f1f1f] shadow-[0_1px_3px_rgba(0,0,0,0.45),0_4px_10px_rgba(0,0,0,0.22)] hover:shadow-[0_3px_12px_rgba(0,0,0,0.5)] active:bg-[#f2f6fc] transition-shadow rounded-[16px] flex items-center justify-center gap-3 font-medium text-[14px] cursor-pointer ${
            isCollapsed ? 'w-14 h-14 p-0' : 'h-14 pl-4 pr-6 ml-1'
          }`}
        >
          <Pencil className="w-[19px] h-[19px] text-[#1f1f1f] shrink-0" strokeWidth={1.85} />
          {!isCollapsed && <span>Compose</span>}
        </button>
      </div>

      {/* Scrollable Navigation + Labels */}
      <nav className="flex-1 overflow-y-auto gmail-dark-scroll pb-4">
        <ul className="space-y-0.5">
          {primaryItems.map(renderNavItem)}

          {/* More Toggle */}
          <li className={isCollapsed ? 'flex justify-center' : ''}>
            <button
              type="button"
              aria-expanded={showMore}
              aria-label={showMore ? 'Show fewer folders' : 'More folders'}
              onClick={() => setShowMore((v) => !v)}
              className={
                isCollapsed
                  ? 'w-10 h-10 rounded-full flex items-center justify-center text-[#c4c7c5] hover:bg-white/[0.08] transition-colors'
                  : 'w-[calc(100%-12px)] h-8 pl-6 pr-4 rounded-r-full flex items-center gap-4 text-[14px] text-[#e3e3e3] hover:bg-white/[0.08] transition-colors'
              }
            >
              {showMore ? (
                <ChevronUp className="w-[18px] h-[18px] shrink-0 text-[#c4c7c5]" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="w-[18px] h-[18px] shrink-0 text-[#c4c7c5]" strokeWidth={1.75} />
              )}
              {!isCollapsed && <span>{showMore ? 'Less' : 'More'}</span>}
            </button>
          </li>

          {showMore && moreItems.map(renderNavItem)}
        </ul>

        <LabelList
          labels={labels}
          activeLabel={activeLabel}
          isCollapsed={isCollapsed}
          onSelectLabel={onSelectLabel}
          onAddLabel={onAddLabel}
        />
      </nav>

      {/* Dual Profile Switcher & Profile Editor Controls (Sidebar Only) */}
      <div className="border-t border-white/10 pt-2.5 pb-2 px-3 shrink-0">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              title={`Current Profile: ${activeProfile.name}. Click to switch to ${otherProfile.name}`}
              aria-label={`Switch to ${otherFirstName}`}
              onClick={() => onSwitchProfile(otherProfile.id)}
              className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/25 hover:ring-white/60 transition-all"
            >
              {activeProfile.avatarUrl ? (
                <img
                  src={activeProfile.avatarUrl}
                  alt={activeProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="w-full h-full flex items-center justify-center text-white text-[13px] font-medium"
                  style={{ backgroundColor: activeProfile.accentColor }}
                >
                  {activeProfile.name.charAt(0).toUpperCase()}
                </span>
              )}
            </button>
            <button
              type="button"
              title="Profile Editor"
              aria-label="Profile Editor"
              onClick={onOpenProfileEditor}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#c4c7c5] hover:bg-white/10 transition-colors"
            >
              <UserCog className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            aria-label="Active profile switcher"
            className="rounded-xl bg-[#202124] border border-white/[0.12] p-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {activeProfile.avatarUrl ? (
                <img
                  src={activeProfile.avatarUrl}
                  alt={activeProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/15"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-[13px] font-medium"
                  style={{ backgroundColor: activeProfile.accentColor }}
                >
                  {activeProfile.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#9aa0a6] leading-tight">
                  Current Profile
                </p>
                <p
                  data-testid="active-profile-name"
                  className="text-[13px] font-medium text-white truncate leading-tight mt-0.5"
                >
                  {activeProfile.name}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSwitchProfile(otherProfile.id)}
                className="flex-1 h-7 px-2.5 rounded-lg bg-[#303235] hover:bg-[#3c4043] text-[#e8eaed] text-[12px] font-medium flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">Switch to {otherFirstName}</span>
              </button>

              <button
                type="button"
                aria-label="Profile Editor"
                title="Profile Editor"
                onClick={onOpenProfileEditor}
                className="h-7 px-2.5 rounded-lg bg-transparent hover:bg-white/[0.1] border border-white/15 text-[#c4c7c5] hover:text-white text-[12px] font-medium flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>Editor</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
