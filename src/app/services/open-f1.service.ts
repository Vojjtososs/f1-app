import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { F1Driver, deduplicateDrivers, formatTeamColor } from '../models/f1-driver';
import { F1Meeting, isOfficialGrandPrix } from '../models/f1-meeting';
import { ConstructorStanding, DriverStanding } from '../models/f1-standing';
import { F1TeamRadio, TeamRadioItem } from '../models/f1-team-radio';

export type F1DataSource = 'openf1' | 'jolpica';

export interface F1ApiResult<T> {
  items: T[];
  source: F1DataSource;
}

// Fallback constructor colors for Jolpica API (which does not return team_colour).
const FALLBACK_TEAM_COLORS: Record<string, string> = {
  alpine: '0093CC',
  aston_martin: '229971',
  audi: 'F50537',
  cadillac: '4A5568',
  ferrari: 'E80020',
  haas: 'B6BABD',
  mclaren: 'FF8000',
  mercedes: '27F4D2',
  rb: '6692FF',
  red_bull: '3671C6',
  williams: '64C4FF',
};

interface JolpicaRacesResponse {
  MRData: {
    RaceTable: {
      Races: Array<{
        season: string;
        round: string;
        raceName: string;
        date: string;
        time?: string;
        Circuit: {
          circuitName: string;
          Location: {
            locality: string;
            country: string;
          };
        };
      }>;
    };
  };
}

interface JolpicaStandingsResponse {
  MRData: {
    StandingsTable: {
      StandingsLists: Array<{
        DriverStandings: Array<{
          position: string;
          points: string;
          wins: string;
          Driver: {
            permanentNumber?: string;
            code?: string;
            givenName: string;
            familyName: string;
          };
          Constructors: Array<{
            constructorId: string;
            name: string;
          }>;
        }>;
      }>;
    };
  };
}

interface JolpicaConstructorStandingsResponse {
  MRData: {
    StandingsTable: {
      StandingsLists: Array<{
        ConstructorStandings: Array<{
          position: string;
          points: string;
          wins: string;
          Constructor: {
            constructorId: string;
            name: string;
            nationality: string;
          };
        }>;
      }>;
    };
  };
}

@Injectable({
  providedIn: 'root',
})
export class OpenF1Service {
  private readonly http = inject(HttpClient);
  private readonly openF1BaseUrl = 'https://api.openf1.org/v1';
  private readonly jolpicaBaseUrl = 'https://api.jolpi.ca/ergast/f1';
  private readonly requestTimeoutMs = 10_000;

  /**
   * Loads official Grand Prix weekends for the given season from OpenF1.
   * Automatically falls back to Jolpica F1 API if OpenF1 is temporarily locked during a live session.
   */
  async getMeetings(year: number = new Date().getFullYear()): Promise<F1ApiResult<F1Meeting>> {
    try {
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
    } catch {
      const fallbackMeetings = await this.getMeetingsFromJolpica(year);
      return { items: fallbackMeetings, source: 'jolpica' };
    }
  }

  /**
   * Loads the latest F1 drivers list from OpenF1 and removes duplicates by driver_number.
   * Automatically falls back to Jolpica F1 API if OpenF1 is unavailable.
   */
  async getDrivers(year: number = new Date().getFullYear()): Promise<F1ApiResult<F1Driver>> {
    try {
      const drivers = await firstValueFrom(
        this.http
          .get<F1Driver[]>(`${this.openF1BaseUrl}/drivers`, {
            params: { session_key: 'latest' },
          })
          .pipe(timeout(this.requestTimeoutMs)),
      );

      return { items: deduplicateDrivers(drivers), source: 'openf1' };
    } catch {
      const fallbackDrivers = await this.getDriversFromJolpica(year);
      return { items: fallbackDrivers, source: 'jolpica' };
    }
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

  /** Loads current-season driver championship standings from Jolpica F1 API. */
  async getDriverStandings(year: number = new Date().getFullYear()): Promise<DriverStanding[]> {
    const response = await firstValueFrom(
      this.http
        .get<JolpicaStandingsResponse>(
          `${this.jolpicaBaseUrl}/${year}/driverStandings.json`,
        )
        .pipe(timeout(this.requestTimeoutMs)),
    );

    const standings =
      response.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];

    return standings.map((entry, index) => {
      const driver = entry.Driver;
      const constructor = entry.Constructors?.[0];
      const hex = constructor ? FALLBACK_TEAM_COLORS[constructor.constructorId] : null;

      return {
        position: Number(entry.position) || index + 1,
        points: Number(entry.points) || 0,
        wins: Number(entry.wins) || 0,
        driverNumber: Number(driver.permanentNumber) || index + 1,
        fullName: `${driver.givenName} ${driver.familyName}`.trim(),
        code:
          driver.code?.trim().toUpperCase() ||
          driver.familyName.slice(0, 3).toUpperCase(),
        teamName: constructor?.name ?? 'Formula 1',
        teamColor: formatTeamColor(hex),
      };
    });
  }

  /** Loads current-season constructor championship standings from Jolpica F1 API. */
  async getConstructorStandings(
    year: number = new Date().getFullYear(),
  ): Promise<ConstructorStanding[]> {
    const response = await firstValueFrom(
      this.http
        .get<JolpicaConstructorStandingsResponse>(
          `${this.jolpicaBaseUrl}/${year}/constructorStandings.json`,
        )
        .pipe(timeout(this.requestTimeoutMs)),
    );

    const standings =
      response.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [];

    return standings.map((entry, index) => {
      const constructor = entry.Constructor;
      const hex = FALLBACK_TEAM_COLORS[constructor.constructorId] ?? null;

      return {
        position: Number(entry.position) || index + 1,
        points: Number(entry.points) || 0,
        wins: Number(entry.wins) || 0,
        constructorId: constructor.constructorId,
        name: constructor.name,
        nationality: constructor.nationality,
        teamColor: formatTeamColor(hex),
      };
    });
  }

  private async getMeetingsFromJolpica(year: number): Promise<F1Meeting[]> {
    const response = await firstValueFrom(
      this.http
        .get<JolpicaRacesResponse>(`${this.jolpicaBaseUrl}/${year}.json`)
        .pipe(timeout(this.requestTimeoutMs)),
    );

    const races = response.MRData?.RaceTable?.Races ?? [];

    return races
      .map((race) => {
        const round = Number(race.round);
        const dateStart = race.time
          ? `${race.date}T${race.time}`
          : `${race.date}T12:00:00Z`;

        return {
          meeting_key: Number(`${year}${String(round).padStart(2, '0')}`),
          meeting_name: race.raceName,
          meeting_official_name: race.raceName,
          location: race.Circuit.Location.locality,
          country_code: '',
          country_name: race.Circuit.Location.country,
          circuit_short_name: race.Circuit.circuitName,
          date_start: dateStart,
          year: Number(race.season) || year,
        };
      })
      .sort((a, b) => a.date_start.localeCompare(b.date_start));
  }

  private async getDriversFromJolpica(year: number): Promise<F1Driver[]> {
    const response = await firstValueFrom(
      this.http
        .get<JolpicaStandingsResponse>(
          `${this.jolpicaBaseUrl}/${year}/driverStandings.json`,
        )
        .pipe(timeout(this.requestTimeoutMs)),
    );

    const standings =
      response.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];

    const mapped: F1Driver[] = standings.map((entry, index) => {
      const driver = entry.Driver;
      const constructor = entry.Constructors?.[0];
      const fullName = `${driver.givenName} ${driver.familyName}`.trim();
      const acronym =
        driver.code?.trim().toUpperCase() ||
        driver.familyName.slice(0, 3).toUpperCase();

      return {
        driver_number: Number(driver.permanentNumber) || index + 1,
        full_name: fullName,
        name_acronym: acronym,
        team_name: constructor?.name ?? 'Formula 1',
        team_colour: constructor
          ? (FALLBACK_TEAM_COLORS[constructor.constructorId] ?? null)
          : null,
        headshot_url: null,
      };
    });

    return deduplicateDrivers(mapped);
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
