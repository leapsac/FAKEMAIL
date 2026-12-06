import React from 'react';
import { RotateCcw, ShieldCheck, UserCheck, X } from 'lucide-react';
import { DemoAccount } from '../types/mail';

interface ProfileMenuProps {
  account: DemoAccount;
  onClose: () => void;
  onResetDemoData: () => void;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  account,
  onClose,
  onResetDemoData,
}) => {
  return (
    <div
      role="dialog"
      aria-label="Demo Account Profile Menu"
      className="absolute right-3 top-[58px] z-50 w-[340px] rounded-[24px] bg-[#e9eef6] text-[#1f1f1f] shadow-[0_8px_28px_rgba(0,0,0,0.32)] border border-[#d3dbe5] p-4"
    >
      <div className="relative flex items-center justify-center mb-3">
        <span className="text-[13px] font-medium text-[#444746] truncate max-w-[240px]">
          {account.email}
        </span>
        <button
          type="button"
          aria-label="Close profile menu"
          onClick={onClose}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.06]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <img
            src={account.avatarUrl}
            alt={account.name}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm"
          />
        </div>
        <h2 className="mt-2.5 text-[20px] font-normal text-[#1f1f1f]">
          Hi, {account.name.split(' ')[0]}!
        </h2>
        <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#5e5e5e]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#188038]" />
          <span>Standalone UI Demo · Local Storage Only</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 px-5 py-2 rounded-full border border-[#747775] text-[13px] font-medium text-[#0b57d0] hover:bg-[#0b57d0]/[0.08] transition-colors"
        >
          {account.planName}
        </button>
      </div>

      <div className="mt-4 bg-white rounded-2xl overflow-hidden border border-[#e0e2e0]">
        <div className="px-4 py-3 flex items-center gap-3 border-b border-[#f1f3f4]">
          <UserCheck className="w-4 h-4 text-[#444746] shrink-0" />
          <div className="text-left min-w-0">
            <p className="text-[13px] font-medium text-[#1f1f1f] truncate">
              {account.name} (Demo Workspace)
            </p>
            <p className="text-[11px] text-[#5e5e5e] truncate">
              No external account connected
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetDemoData();
            onClose();
          }}
          className="w-full px-4 py-3 flex items-center gap-3 text-left text-[13px] font-medium text-[#1f1f1f] hover:bg-[#f2f6fc] transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-[#444746] shrink-0" />
          <span>Reset demo inbox & drafts</span>
        </button>
      </div>

      <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-[#5e5e5e]">
        <span>Local Demo Mode</span>
        <span aria-hidden="true">·</span>
        <span>No real emails sent</span>
      </div>
    </div>
  );
};
