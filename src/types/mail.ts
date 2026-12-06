export type FolderId =
  | 'inbox'
  | 'starred'
  | 'snoozed'
  | 'sent'
  | 'drafts'
  | 'mycrm'
  | 'all_files'
  | 'purchases'
  | 'all_mail'
  | 'spam'
  | 'trash';

export type InboxCategory = 'primary' | 'promotions' | 'social';

export type DensityMode = 'default' | 'comfortable' | 'compact';

export type ParticipantId = 'sunny' | 'john';

export type DateFormatOption =
  | 'MMM D, YYYY'
  | 'DD/MM/YYYY'
  | 'MM/DD/YYYY'
  | 'YYYY-MM-DD';

export type TimeFormatOption = '12h' | '24h';

export interface ParticipantProfile {
  id: ParticipantId;
  name: string;
  email: string;
  avatarUrl?: string;
  accentColor: string;
  roleTitle?: string;
}

export interface DateTimeSettings {
  dateFormat: DateFormatOption;
  timeFormat: TimeFormatOption;
  useCustomTimestamp: boolean;
  customDate: string; // YYYY-MM-DD
  customTime: string; // HH:mm
}

export interface MailLabel {
  id: string;
  name: string;
  color: string;
  chipBg: string;
  chipText: string;
}

export interface EmailAttachment {
  id: string;
  name: string;
  size: string;
  type: 'pdf' | 'xlsx' | 'doc' | 'img';
}

export interface MailMessage {
  id: string;
  senderProfileId?: ParticipantId;
  recipientProfileId?: ParticipantId;
  senderName: string;
  senderEmail: string;
  senderAvatar?: string;
  senderColor?: string;
  recipientSummary: string;
  toEmails: string[];
  ccEmails?: string[];
  timestamp: string;
  shortTime: string;
  customIso?: string;
  manualTimestampOverride?: string;
  bodyParagraphs: string[];
  isTracked?: boolean;
  trackingText?: string;
  trackingStatus?: 'opened' | 'sent' | 'unopened';
  trackingDetails?: string;
  reaction?: string;
  attachments?: EmailAttachment[];
}

export interface EmailThread {
  id: string;
  subject: string;
  snippet: string;
  folder: Exclude<FolderId, 'starred' | 'all_mail'>;
  category?: InboxCategory;
  labels: string[]; // label IDs or 'Inbox'
  isUnread: boolean;
  isStarred: boolean;
  isSnoozed?: boolean;
  snoozeUntil?: string;
  isInMyCRM?: boolean;
  hasAttachments?: boolean;
  isPurchase?: boolean;
  isSharedDualThread?: boolean;
  inboxFor?: ParticipantId[];
  sentFor?: ParticipantId[];
  unreadFor?: ParticipantId[];
  dateLabel: string;
  sortOrder: number;
  messages: MailMessage[];
}

export interface ComposeDraft {
  id: string;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  showCc: boolean;
  showBcc: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  useCustomTimestamp?: boolean;
  customDate?: string;
  customTime?: string;
  manualTimestampText?: string;
  updatedAt: number;
}

export interface AdvancedSearchFilters {
  from: string;
  to: string;
  subject: string;
  hasWords: string;
  hasAttachment: boolean;
  dateWithin: 'any' | '1d' | '1w' | '1m';
}

export interface UserSettings {
  density: DensityMode;
  readingPane: 'no-split' | 'right-split';
  conversationView: boolean;
  trackingBadgeVisible: boolean;
}

export interface DemoAccount {
  name: string;
  email: string;
  avatarUrl: string;
  planName: string;
}
