import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { F1Driver, deduplicateDrivers } from '../models/f1-driver';
import { F1Meeting, isOfficialGrandPrix } from '../models/f1-meeting';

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
}
