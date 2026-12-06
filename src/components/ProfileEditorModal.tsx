import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Clock, Trash2, Upload, X } from 'lucide-react';
import {
  DateFormatOption,
  DateTimeSettings,
  ParticipantId,
  ParticipantProfile,
  TimeFormatOption,
} from '../types/mail';
import { getEffectiveMessageTimestamp } from '../utils/dateTimeUtils';

interface ProfileEditorModalProps {
  profiles: Record<ParticipantId, ParticipantProfile>;
  initialTab: ParticipantId;
  dateTimeSettings: DateTimeSettings;
  onSave: (
    nextProfiles: Record<ParticipantId, ParticipantProfile>,
    nextDateTime: DateTimeSettings
  ) => void;
  onClose: () => void;
}

const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
];
const ACCEPTED_EXT_REGEX = /\.(jpe?g|png|webp)$/i;

function isSupportedImageFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (ACCEPTED_TYPES.includes(mime)) return true;
  return ACCEPTED_EXT_REGEX.test(file.name || '');
}

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result); // Fallback to raw data URL if decode fails
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        // Center-crop square with neutral background for transparent PNG/WEBP
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileEditorModal: React.FC<ProfileEditorModalProps> = ({
  profiles,
  initialTab,
  dateTimeSettings,
  onSave,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<ParticipantId>(initialTab);
  const [draftProfiles, setDraftProfiles] =
    useState<Record<ParticipantId, ParticipantProfile>>(profiles);
  const [draftDateTime, setDraftDateTime] =
    useState<DateTimeSettings>(dateTimeSettings);
  const [errorMsg, setErrorMsg] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const sunnyFileInputRef = useRef<HTMLInputElement>(null);
  const johnFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftProfiles(profiles);
    setDraftDateTime(dateTimeSettings);
  }, [profiles, dateTimeSettings]);

  const currentProfile = draftProfiles[selectedId];
  const activeFileInputRef =
    selectedId === 'sunny' ? sunnyFileInputRef : johnFileInputRef;

  const updateProfileById = (
    targetId: ParticipantId,
    patch: Partial<ParticipantProfile>
  ) => {
    setDraftProfiles((prev) => ({
      ...prev,
      [targetId]: { ...prev[targetId], ...patch },
    }));
    if (errorMsg) setErrorMsg('');
  };

  const updateCurrentProfile = (patch: Partial<ParticipantProfile>) => {
    updateProfileById(selectedId, patch);
  };

  const handleFileChange = async (
    targetId: ParticipantId,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setErrorMsg('Please select a JPG, JPEG, PNG, or WEBP image.');
      inputEl.value = '';
      return;
    }
    setIsUploading(true);
    setErrorMsg('');
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      updateProfileById(targetId, { avatarUrl: dataUrl });
    } catch {
      setErrorMsg('Could not load the selected image.');
    } finally {
      setIsUploading(false);
      inputEl.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    for (const pid of ['sunny', 'john'] as ParticipantId[]) {
      const p = draftProfiles[pid];
      if (!p.name.trim()) {
        setSelectedId(pid);
        setErrorMsg('Display name cannot be empty.');
        return;
      }
      if (!p.email.trim() || !p.email.includes('@')) {
        setSelectedId(pid);
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }

    onSave(
      {
        sunny: {
          ...draftProfiles.sunny,
          name: draftProfiles.sunny.name.trim(),
          email: draftProfiles.sunny.email.trim(),
        },
        john: {
          ...draftProfiles.john,
          name: draftProfiles.john.name.trim(),
          email: draftProfiles.john.email.trim(),
        },
      },
      draftDateTime
    );
  };

  const previewTimestamp = getEffectiveMessageTimestamp(draftDateTime);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profile Editor"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] max-h-[90vh] bg-white text-[#1f1f1f] rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.35)] border border-[#dadce0] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="h-14 px-6 bg-[#f2f6fc] border-b border-[#e0e2e0] flex items-center justify-between shrink-0">
          <h2 className="text-[18px] font-medium text-[#1f1f1f]">
            Profile Editor
          </h2>
          <button
            type="button"
            aria-label="Close Profile Editor"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#444746] hover:bg-black/[0.08] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Selector Tabs */}
        <div
          role="tablist"
          aria-label="Select participant profile"
          className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-[#eceff1] shrink-0"
        >
          {(['sunny', 'john'] as ParticipantId[]).map((pid) => {
            const prof = draftProfiles[pid];
            const isActive = selectedId === pid;
            const tabLabel = pid === 'sunny' ? 'Sunny Profile' : 'John Profile';
            return (
              <button
                key={pid}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setSelectedId(pid);
                  setErrorMsg('');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0b57d0] text-white'
                    : 'bg-[#f1f3f4] text-[#444746] hover:bg-[#e8eaed]'
                }`}
              >
                <span>{tabLabel}</span>
                <span
                  className={`text-[11px] ${
                    isActive ? 'text-white/80' : 'text-[#5e5e5e]'
                  }`}
                >
                  ({prof.name.split(' ')[0]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto gmail-scroll px-6 py-5 space-y-6"
        >
          {/* Profile Photo Section */}
          <div>
            <p className="text-[12px] font-medium text-[#5e5e5e] uppercase tracking-wider mb-3">
              Profile Photo
            </p>
            <div className="flex items-center gap-4">
              {currentProfile.avatarUrl ? (
                <img
                  src={currentProfile.avatarUrl}
                  alt={currentProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border border-[#dadce0] shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-16 h-16 rounded-full flex items-center justify-center text-white text-[22px] font-medium shrink-0"
                  style={{ backgroundColor: currentProfile.accentColor }}
                >
                  {currentProfile.name.charAt(0).toUpperCase() || '?'}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    ref={sunnyFileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    aria-label={`Upload photo for ${draftProfiles.sunny.name}`}
                    onChange={(e) => handleFileChange('sunny', e)}
                    className="hidden"
                  />
                  <input
                    ref={johnFileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    aria-label={`Upload photo for ${draftProfiles.john.name}`}
                    onChange={(e) => handleFileChange('john', e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => activeFileInputRef.current?.click()}
                    className="h-8 px-3.5 rounded-full border border-[#747775] text-[13px] font-medium text-[#1f1f1f] hover:bg-[#f1f3f4] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploading
                        ? 'Processing...'
                        : currentProfile.avatarUrl
                        ? 'Replace photo'
                        : 'Upload photo'}
                    </span>
                  </button>

                  {currentProfile.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => updateCurrentProfile({ avatarUrl: undefined })}
                      className="h-8 px-3 rounded-full text-[12px] font-medium text-[#5e5e5e] hover:bg-[#f1f3f4] flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#5e5e5e]">
                  Accepts JPG, JPEG, PNG, WEBP. Stored locally in your browser.
                </p>
              </div>
            </div>
          </div>

          {/* Profile Info Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-[12px] font-medium text-[#444746] mb-1"
              >
                Display Name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={currentProfile.name}
                onChange={(e) => updateCurrentProfile({ name: e.target.value })}
                placeholder="Enter full name"
                className="w-full h-9 px-3 rounded-lg border border-[#dadce0] focus:border-[#0b57d0] outline-none text-[14px] text-[#1f1f1f]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email-address"
                className="block text-[12px] font-medium text-[#444746] mb-1"
              >
                Email Address
              </label>
              <input
                id="profile-email-address"
                type="email"
                value={currentProfile.email}
                onChange={(e) => updateCurrentProfile({ email: e.target.value })}
                placeholder="name@example.com"
                className="w-full h-9 px-3 rounded-lg border border-[#dadce0] focus:border-[#0b57d0] outline-none text-[14px] text-[#1f1f1f]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-role-title"
              className="block text-[12px] font-medium text-[#444746] mb-1"
            >
              Profile Note / Title (Optional)
            </label>
            <input
              id="profile-role-title"
              type="text"
              value={currentProfile.roleTitle ?? ''}
              onChange={(e) =>
                updateCurrentProfile({ roleTitle: e.target.value })
              }
              placeholder="e.g. Product Lead"
              className="w-full h-9 px-3 rounded-lg border border-[#dadce0] focus:border-[#0b57d0] outline-none text-[14px] text-[#1f1f1f]"
            />
          </div>

          {/* Date & Time Customization */}
          <div className="pt-4 border-t border-[#eceff1] space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-[#5e5e5e] uppercase tracking-wider">
                Custom Date and Time Settings
              </p>
              <span className="text-[12px] text-[#0b57d0] tabular-nums">
                Preview: {previewTimestamp.shortTime}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="dt-date-format"
                  className="block text-[12px] font-medium text-[#444746] mb-1"
                >
                  Date Format
                </label>
                <select
                  id="dt-date-format"
                  value={draftDateTime.dateFormat}
                  onChange={(e) =>
                    setDraftDateTime((prev) => ({
                      ...prev,
                      dateFormat: e.target.value as DateFormatOption,
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] focus:border-[#0b57d0] outline-none text-[13px] bg-white"
                >
                  <option value="MMM D, YYYY">Dec 5, 2026 (Gmail)</option>
                  <option value="DD/MM/YYYY">05/12/2026 (DD/MM/YYYY)</option>
                  <option value="MM/DD/YYYY">12/05/2026 (MM/DD/YYYY)</option>
                  <option value="YYYY-MM-DD">2026-12-05 (YYYY-MM-DD)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="dt-time-format"
                  className="block text-[12px] font-medium text-[#444746] mb-1"
                >
                  Time Format
                </label>
                <select
                  id="dt-time-format"
                  value={draftDateTime.timeFormat}
                  onChange={(e) =>
                    setDraftDateTime((prev) => ({
                      ...prev,
                      timeFormat: e.target.value as TimeFormatOption,
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] focus:border-[#0b57d0] outline-none text-[13px] bg-white"
                >
                  <option value="12h">12-hour (9:30 AM)</option>
                  <option value="24h">24-hour (09:30)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-[13px] text-[#1f1f1f] cursor-pointer">
              <input
                type="checkbox"
                checked={draftDateTime.useCustomTimestamp}
                onChange={(e) =>
                  setDraftDateTime((prev) => ({
                    ...prev,
                    useCustomTimestamp: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-[#0b57d0] rounded"
              />
              <span>
                Use custom date and time by default for newly sent messages
              </span>
            </label>

            {draftDateTime.useCustomTimestamp && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f8f9fa] p-3.5 rounded-xl border border-[#eceff1]">
                <div>
                  <label
                    htmlFor="dt-custom-date"
                    className="flex items-center gap-1.5 text-[12px] font-medium text-[#444746] mb-1"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Custom Date</span>
                  </label>
                  <input
                    id="dt-custom-date"
                    type="date"
                    value={draftDateTime.customDate}
                    onChange={(e) =>
                      setDraftDateTime((prev) => ({
                        ...prev,
                        customDate: e.target.value,
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] bg-white text-[13px] outline-none focus:border-[#0b57d0]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dt-custom-time"
                    className="flex items-center gap-1.5 text-[12px] font-medium text-[#444746] mb-1"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Custom Time</span>
                  </label>
                  <input
                    id="dt-custom-time"
                    type="time"
                    value={draftDateTime.customTime}
                    onChange={(e) =>
                      setDraftDateTime((prev) => ({
                        ...prev,
                        customTime: e.target.value,
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#dadce0] bg-white text-[13px] outline-none focus:border-[#0b57d0]"
                  />
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-[13px] text-[#c5221f] font-medium">{errorMsg}</p>
          )}

          {/* Footer Action Buttons */}
          <div className="pt-3 border-t border-[#eceff1] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-5 rounded-full text-[14px] font-medium text-[#444746] hover:bg-[#f1f3f4] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="h-9 px-6 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] disabled:opacity-60 text-white text-[14px] font-medium transition-colors cursor-pointer"
            >
              {isUploading ? 'Processing...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
