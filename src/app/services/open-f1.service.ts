import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { F1Driver, deduplicateDrivers } from '../models/f1-driver';
import { F1Meeting, isOfficialGrandPrix } from '../models/f1-meeting';
import { F1TeamRadio, TeamRadioItem } from '../models/f1-team-radio';

export type F1DataSource = 'openf1' | 'jolpica';

export interface F1ApiResult<T> {
  items: T[];
  source: F1DataSource;
}

@Injectable({
  providedIn: 'root',
})
export class OpenF1Service {
  private readonly http = inject(HttpClient);
  private readonly openF1BaseUrl = 'https://api.openf1.org/v1';
  private readonly requestTimeoutMs = 10_000;

  /**
   * Loads official Grand Prix weekends for the given season from OpenF1.
   */
  async getMeetings(year: number = new Date().getFullYear()): Promise<F1ApiResult<F1Meeting>> {
    const meetings = await firstValueFrom(
      this.http
        .get<F1Meeting[]>(`${this.openF1BaseUrl}/meetings`, {
          params: { year: String(year) },
        })
        .pipe(timeout(this.requestTimeoutMs)),
    );

    const officialRaces = meetings
      .filter(isOfficialGrandPrix)
      .sort((a, b) => a.date_start.localeCompare(b.date_start));

    return { items: officialRaces, source: 'openf1' };
  }

  /**
   * Loads the latest F1 drivers list from OpenF1 and removes duplicates by driver_number.
   */
  async getDrivers(): Promise<F1ApiResult<F1Driver>> {
    const drivers = await firstValueFrom(
      this.http
        .get<F1Driver[]>(`${this.openF1BaseUrl}/drivers`, {
          params: { session_key: 'latest' },
        })
        .pipe(timeout(this.requestTimeoutMs)),
    );

    return { items: deduplicateDrivers(drivers), source: 'openf1' };
  }

  /**
   * Loads latest team radio recordings from OpenF1 and pairs each message with its driver.
   * Team radio audio is exclusive to OpenF1; throws a friendly error if OpenF1 is locked during a live session.
   */
  async getTeamRadio(): Promise<TeamRadioItem[]> {
    try {
      const [recordings, drivers] = await Promise.all([
        firstValueFrom(
          this.http
            .get<F1TeamRadio[]>(`${this.openF1BaseUrl}/team_radio`, {
              params: { session_key: 'latest' },
            })
            .pipe(timeout(this.requestTimeoutMs)),
        ),
        firstValueFrom(
          this.http
            .get<F1Driver[]>(`${this.openF1BaseUrl}/drivers`, {
              params: { session_key: 'latest' },
            })
            .pipe(timeout(this.requestTimeoutMs)),
        ),
      ]);

      const driverMap = new Map<number, F1Driver>(
        deduplicateDrivers(drivers).map((driver) => [driver.driver_number, driver]),
      );

      return recordings
        .filter((radio) => Boolean(radio.recording_url))
        .map((radio) => ({
          id: `${radio.session_key}-${radio.driver_number}-${radio.date}-${radio.recording_url}`,
          radio,
          driver: driverMap.get(radio.driver_number) ?? null,
        }))
        .sort((a, b) => b.radio.date.localeCompare(a.radio.date));
    } catch (error) {
      if (this.isLiveSessionRestricted(error)) {
        throw new Error(
          'OpenF1 restricts free access while a live F1 session is in progress. Please try again after the session ends.',
        );
      }

      throw new Error('Could not load team radio messages. Please try again.');
    }
  }

  private isLiveSessionRestricted(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse)) {
      return false;
    }

    if (error.status === 401 || error.status === 403) {
      return true;
    }

    const detail =
      typeof error.error === 'object' && error.error !== null && 'detail' in error.error
        ? String((error.error as { detail?: unknown }).detail ?? '')
        : '';

    return detail.toLowerCase().includes('live f1 session');
  }
}
