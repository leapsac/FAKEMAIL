import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { DensityMode, UserSettings } from '../types/mail';

interface SettingsPanelProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onResetDemoData: () => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  onResetDemoData,
  onClose,
}) => {
  const densities: { id: DensityMode; label: string; desc: string }[] = [
    { id: 'default', label: 'Default', desc: 'Standard Gmail spacing' },
    { id: 'comfortable', label: 'Comfortable', desc: 'Extra breathing room' },
    { id: 'compact', label: 'Compact', desc: 'High-density row view' },
  ];

  return (
    <aside
      aria-label="Quick settings"
      className="w-[300px] h-full bg-white text-[#1f1f1f] rounded-2xl ml-3 shrink-0 flex flex-col overflow-hidden border border-[#dadce0]"
    >
      <div className="h-14 px-5 flex items-center justify-between border-b border-[#eceff1] shrink-0">
        <h2 className="text-[16px] font-normal text-[#1f1f1f]">Quick settings</h2>
        <button
          type="button"
          aria-label="Close settings"
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-[#1f1f1f]/[0.08]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto gmail-scroll p-5 space-y-6 text-[13px]">
        {/* Density */}
        <div>
          <p className="text-[12px] font-medium text-[#5e5e5e] uppercase tracking-wider mb-3">
            Density
          </p>
          <div className="space-y-2">
            {densities.map((d) => {
              const active = settings.density === d.id;
              return (
                <label
                  key={d.id}
                  className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0b57d0] bg-[#f2f6fc]'
                      : 'border-[#eceff1] hover:bg-[#f8f9fa]'
                  }`}
                >
                  <input
                    type="radio"
                    name="density"
                    checked={active}
                    onChange={() =>
                      onUpdateSettings({ ...settings, density: d.id })
                    }
                    className="mt-0.5 accent-[#0b57d0]"
                  />
                  <div>
                    <div className="font-medium text-[#1f1f1f]">{d.label}</div>
                    <div className="text-[12px] text-[#5e5e5e]">{d.desc}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Tracking Indicator Toggle */}
        <div className="pt-4 border-t border-[#eceff1]">
          <p className="text-[12px] font-medium text-[#5e5e5e] uppercase tracking-wider mb-3">
            Extensions (Demo)
          </p>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="font-medium text-[#1f1f1f]">
                Mailsuite tracking badges
              </div>
              <div className="text-[12px] text-[#5e5e5e]">
                Show read-receipt indicators
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.trackingBadgeVisible}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  trackingBadgeVisible: e.target.checked,
                })
              }
              className="w-4 h-4 accent-[#0b57d0]"
            />
          </label>
        </div>

        {/* Reset Demo State */}
        <div className="pt-4 border-t border-[#eceff1]">
          <p className="text-[12px] font-medium text-[#5e5e5e] uppercase tracking-wider mb-3">
            Local Storage Demo
          </p>
          <button
            type="button"
            onClick={onResetDemoData}
            className="w-full h-9 px-4 rounded-full border border-[#747775] text-[#1f1f1f] font-medium hover:bg-[#f1f3f4] flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset demo messages</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
