import { F1Driver } from './f1-driver';

export interface F1TeamRadio {
  date: string;
  driver_number: number;
  meeting_key: number;
  recording_url: string;
  session_key: number;
}

export interface TeamRadioItem {
  id: string;
  radio: F1TeamRadio;
  driver: F1Driver | null;
}
