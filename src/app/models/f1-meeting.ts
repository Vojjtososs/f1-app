export interface F1Meeting {
  meeting_key: number;
  meeting_name: string;
  meeting_official_name: string;
  location: string;
  country_code: string;
  country_name: string;
  circuit_short_name: string;
  date_start: string;
  year: number;
}

export interface RaceCountdown {
  days: number;
  hours: number;
  minutes: number;
  isPast: boolean;
}

const COUNTRY_FLAGS: Record<string, string> = {
  // OpenF1 3-letter country codes
  AUS: '🇦🇺',
  AUT: '🇦🇹',
  AZE: '🇦🇿',
  BEL: '🇧🇪',
  BHR: '🇧🇭',
  BRA: '🇧🇷',
  BRN: '🇧🇭',
  CAN: '🇨🇦',
  CHN: '🇨🇳',
  ESP: '🇪🇸',
  FRA: '🇫🇷',
  GBR: '🇬🇧',
  GER: '🇩🇪',
  HUN: '🇭🇺',
  ITA: '🇮🇹',
  JPN: '🇯🇵',
  KSA: '🇸🇦',
  MAS: '🇲🇾',
  MCO: '🇲🇨',
  MEX: '🇲🇽',
  MON: '🇲🇨',
  MYS: '🇲🇾',
  NED: '🇳🇱',
  NLD: '🇳🇱',
  QAT: '🇶🇦',
  SAU: '🇸🇦',
  SGP: '🇸🇬',
  UAE: '🇦🇪',
  ARE: '🇦🇪',
  USA: '🇺🇸',

  // Country names (used by Jolpica fallback or display names)
  AUSTRALIA: '🇦🇺',
  AUSTRIA: '🇦🇹',
  AZERBAIJAN: '🇦🇿',
  BAHRAIN: '🇧🇭',
  BELGIUM: '🇧🇪',
  BRAZIL: '🇧🇷',
  CANADA: '🇨🇦',
  CHINA: '🇨🇳',
  FRANCE: '🇫🇷',
  GERMANY: '🇩🇪',
  'GREAT BRITAIN': '🇬🇧',
  HUNGARY: '🇭🇺',
  ITALY: '🇮🇹',
  JAPAN: '🇯🇵',
  MALAYSIA: '🇲🇾',
  MEXICO: '🇲🇽',
  MONACO: '🇲🇨',
  NETHERLANDS: '🇳🇱',
  QATAR: '🇶🇦',
  'SAUDI ARABIA': '🇸🇦',
  SINGAPORE: '🇸🇬',
  SPAIN: '🇪🇸',
  UK: '🇬🇧',
  'UNITED ARAB EMIRATES': '🇦🇪',
  'UNITED KINGDOM': '🇬🇧',
  'UNITED STATES': '🇺🇸',
};

/** Filters out pre-season testing events so only official Grand Prix weekends remain. */
export function isOfficialGrandPrix(meeting: F1Meeting): boolean {
  const combined = `${meeting.meeting_name} ${meeting.meeting_official_name}`.toLowerCase();
  return !combined.includes('testing') && !combined.includes('pre-season');
}

/** Returns a flag emoji for the given country code or name, with a checkered flag fallback. */
export function getCountryFlag(countryCode: string, countryName: string): string {
  const byCode = COUNTRY_FLAGS[countryCode.trim().toUpperCase()];
  if (byCode) {
    return byCode;
  }

  const byName = COUNTRY_FLAGS[countryName.trim().toUpperCase()];
  return byName ?? '🏁';
}

/** Computes remaining days, hours, and minutes until a race weekend starts. */
export function calculateCountdown(dateStart: string, now: Date = new Date()): RaceCountdown {
  const targetMs = new Date(dateStart).getTime();
  const diffMs = targetMs - now.getTime();

  if (Number.isNaN(targetMs) || diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, isPast: true };
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return { days, hours, minutes, isPast: false };
}

/** Picks the nearest upcoming race, or falls back to the last race of the season. */
export function findNextMeeting(
  meetings: F1Meeting[],
  now: Date = new Date(),
): F1Meeting | undefined {
  const nowMs = now.getTime();
  return (
    meetings.find((meeting) => new Date(meeting.date_start).getTime() > nowMs) ??
    meetings[meetings.length - 1]
  );
}
