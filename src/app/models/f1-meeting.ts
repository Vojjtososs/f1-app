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

export function isOfficialGrandPrix(meeting: F1Meeting): boolean {
  const name = (meeting.meeting_name + ' ' + meeting.meeting_official_name).toLowerCase();
  return !name.includes('testing') && !name.includes('pre-season');
}

export function getCountryFlag(countryCode: string, countryName: string): string {
  const flagByCode = COUNTRY_FLAGS[countryCode.toUpperCase()];
  if (flagByCode) {
    return flagByCode;
  }

  const flagByName = COUNTRY_FLAGS[countryName.toUpperCase()];
  if (flagByName) {
    return flagByName;
  }

  return '🏁';
}

export function calculateCountdown(dateStart: string, now: Date = new Date()): RaceCountdown {
  const diff = new Date(dateStart).getTime() - now.getTime();

  if (isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, isPast: true };
  }

  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return { days, hours, minutes, isPast: false };
}

export function findNextMeeting(meetings: F1Meeting[], now: Date = new Date()): F1Meeting | undefined {
  const next = meetings.find((m) => new Date(m.date_start).getTime() > now.getTime());
  if (next) {
    return next;
  }

  return meetings[meetings.length - 1];
}
