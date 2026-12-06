import {
  DateFormatOption,
  DateTimeSettings,
  MailMessage,
  ParticipantId,
  ParticipantProfile,
  TimeFormatOption,
} from '../types/mail';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDatePart(
  year: number,
  monthIndex: number,
  day: number,
  format: DateFormatOption
): string {
  switch (format) {
    case 'DD/MM/YYYY':
      return `${pad2(day)}/${pad2(monthIndex + 1)}/${year}`;
    case 'MM/DD/YYYY':
      return `${pad2(monthIndex + 1)}/${pad2(day)}/${year}`;
    case 'YYYY-MM-DD':
      return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
    case 'MMM D, YYYY':
    default:
      return `${MONTHS_SHORT[monthIndex]} ${day}, ${year}`;
  }
}

export function formatTimePart(
  hours24: number,
  minutes: number,
  format: TimeFormatOption
): string {
  if (format === '24h') {
    return `${pad2(hours24)}:${pad2(minutes)}`;
  }
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad2(minutes)} ${period}`;
}

export interface FormattedTimestamp {
  fullTimestamp: string;
  shortTime: string;
  dateLabel: string;
  isoLocal: string;
}

export function formatTimestampFromParts(
  params: {
    year: number;
    monthIndex: number;
    day: number;
    hours: number;
    minutes: number;
  },
  dateFormat: DateFormatOption,
  timeFormat: TimeFormatOption
): FormattedTimestamp {
  const dateObj = new Date(
    params.year,
    params.monthIndex,
    params.day,
    params.hours,
    params.minutes
  );
  const weekday = WEEKDAYS_SHORT[dateObj.getDay()];
  const dateStr = formatDatePart(
    params.year,
    params.monthIndex,
    params.day,
    dateFormat
  );
  const timeStr = formatTimePart(params.hours, params.minutes, timeFormat);
  const shortDate = `${MONTHS_SHORT[params.monthIndex]} ${params.day}`;

  return {
    fullTimestamp: `${weekday}, ${dateStr}, ${timeStr}`,
    shortTime: `${dateStr}, ${timeStr}`,
    dateLabel: shortDate,
    isoLocal: `${params.year}-${pad2(params.monthIndex + 1)}-${pad2(
      params.day
    )}T${pad2(params.hours)}:${pad2(params.minutes)}`,
  };
}

export function parseIsoLocal(
  dateStr: string,
  timeStr: string
): {
  year: number;
  monthIndex: number;
  day: number;
  hours: number;
  minutes: number;
} | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const monthIndex = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  if (
    monthIndex < 0 ||
    monthIndex > 11 ||
    day < 1 ||
    day > 31 ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return { year, monthIndex, day, hours, minutes };
}

export function getEffectiveMessageTimestamp(
  settings: DateTimeSettings,
  override?: {
    useCustom?: boolean;
    date?: string;
    time?: string;
    manualText?: string;
  },
  now: Date = new Date()
): FormattedTimestamp {
  if (override?.manualText && override.manualText.trim()) {
    const manual = override.manualText.trim();
    const shortMonthMatch = /^([A-Za-z]{3}\s+\d{1,2})\b/.exec(manual);
    const derivedLabel = shortMonthMatch
      ? shortMonthMatch[1]
      : manual.split(',')[0].trim().slice(0, 10);
    return {
      fullTimestamp: manual,
      shortTime: manual,
      dateLabel: derivedLabel || manual.slice(0, 10),
      isoLocal: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
        now.getDate()
      )}T${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
    };
  }

  if (override?.useCustom && override.date && override.time) {
    const parsed = parseIsoLocal(override.date, override.time);
    if (parsed) {
      return formatTimestampFromParts(
        parsed,
        settings.dateFormat,
        settings.timeFormat
      );
    }
  }

  if (settings.useCustomTimestamp && settings.customDate && settings.customTime) {
    const parsed = parseIsoLocal(settings.customDate, settings.customTime);
    if (parsed) {
      return formatTimestampFromParts(
        parsed,
        settings.dateFormat,
        settings.timeFormat
      );
    }
  }

  return formatTimestampFromParts(
    {
      year: now.getFullYear(),
      monthIndex: now.getMonth(),
      day: now.getDate(),
      hours: now.getHours(),
      minutes: now.getMinutes(),
    },
    settings.dateFormat,
    settings.timeFormat
  );
}

export function getTodayInputValues(now: Date = new Date()): {
  date: string;
  time: string;
} {
  return {
    date: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
      now.getDate()
    )}`,
    time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
  };
}

export interface ResolvedSenderInfo {
  senderName: string;
  senderEmail: string;
  senderAvatar?: string;
  senderColor?: string;
  recipientSummary: string;
  toEmails: string[];
}

export function resolveMessageParticipants(
  message: MailMessage,
  profiles: Record<ParticipantId, ParticipantProfile>,
  activeProfileId?: ParticipantId
): ResolvedSenderInfo {
  const senderProfile = message.senderProfileId
    ? profiles[message.senderProfileId]
    : undefined;
  const recipientProfile = message.recipientProfileId
    ? profiles[message.recipientProfileId]
    : undefined;

  const senderName = senderProfile ? senderProfile.name : message.senderName;
  const senderEmail = senderProfile ? senderProfile.email : message.senderEmail;
  const senderAvatar = senderProfile
    ? senderProfile.avatarUrl
    : message.senderAvatar;
  const senderColor = senderProfile
    ? senderProfile.accentColor
    : message.senderColor;

  const toEmails = recipientProfile
    ? [recipientProfile.email]
    : message.toEmails;

  const activeProfile = activeProfileId ? profiles[activeProfileId] : undefined;
  const isReceivedByActiveProfile = Boolean(
    activeProfile &&
      message.senderProfileId !== activeProfile.id &&
      (message.recipientProfileId === activeProfile.id ||
        toEmails.some(
          (email) =>
            email.trim().toLowerCase() ===
            activeProfile.email.trim().toLowerCase()
        ))
  );

  const recipientSummary = isReceivedByActiveProfile
    ? 'to me'
    : recipientProfile
    ? `to ${recipientProfile.name.split(' ')[0]}`
    : message.recipientSummary;

  return {
    senderName,
    senderEmail,
    senderAvatar,
    senderColor,
    recipientSummary,
    toEmails,
  };
}
