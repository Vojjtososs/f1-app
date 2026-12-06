import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { F1Driver, deduplicateDrivers, formatTeamColor } from '../models/f1-driver';
import { F1Meeting, isOfficialGrandPrix } from '../models/f1-meeting';
import { ConstructorStanding, DriverStanding } from '../models/f1-standing';
import { F1TeamRadio, TeamRadioItem } from '../models/f1-team-radio';

export type F1DataSource = 'openf1' | 'jolpica';

export interface F1ApiResult<T> {
  items: T[];
  source: F1DataSource;
}

const TEAM_COLORS: Record<string, string> = {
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

@Injectable({
  providedIn: 'root',
})
export class OpenF1Service {
  private http = inject(HttpClient);
  private openF1Url = 'https://api.openf1.org/v1';
  private jolpicaUrl = 'https://api.jolpi.ca/ergast/f1';

  async getMeetings(year = new Date().getFullYear()): Promise<F1ApiResult<F1Meeting>> {
    try {
      const meetings = await firstValueFrom(
        this.http.get<F1Meeting[]>(`${this.openF1Url}/meetings`, {
          params: { year: String(year) },
        }),
      );

      const races = meetings
        .filter(isOfficialGrandPrix)
        .sort((a, b) => a.date_start.localeCompare(b.date_start));

      return { items: races, source: 'openf1' };
    } catch {
      const fallback = await this.getMeetingsFromJolpica(year);
      return { items: fallback, source: 'jolpica' };
    }
  }

  async getDrivers(year = new Date().getFullYear()): Promise<F1ApiResult<F1Driver>> {
    try {
      const drivers = await firstValueFrom(
        this.http.get<F1Driver[]>(`${this.openF1Url}/drivers`, {
          params: { session_key: 'latest' },
        }),
      );

      return { items: deduplicateDrivers(drivers), source: 'openf1' };
    } catch {
      const fallback = await this.getDriversFromJolpica(year);
      return { items: fallback, source: 'jolpica' };
    }
  }

  async getTeamRadio(): Promise<TeamRadioItem[]> {
    try {
      const [recordings, drivers] = await Promise.all([
        firstValueFrom(
          this.http.get<F1TeamRadio[]>(`${this.openF1Url}/team_radio`, {
            params: { session_key: 'latest' },
          }),
        ),
        firstValueFrom(
          this.http.get<F1Driver[]>(`${this.openF1Url}/drivers`, {
            params: { session_key: 'latest' },
          }),
        ),
      ]);

      const uniqueDrivers = deduplicateDrivers(drivers);

      return recordings
        .filter((r) => r.recording_url)
        .map((radio) => ({
          id: `${radio.session_key}-${radio.driver_number}-${radio.date}`,
          radio,
          driver: uniqueDrivers.find((d) => d.driver_number === radio.driver_number) ?? null,
        }))
        .sort((a, b) => b.radio.date.localeCompare(a.radio.date));
    } catch (error) {
      if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) {
        throw new Error(
          'OpenF1 restricts free access while a live F1 session is in progress. Please try again after the session ends.',
        );
      }

      throw new Error('Could not load team radio messages. Please try again.');
    }
  }

  async getDriverStandings(year = new Date().getFullYear()): Promise<DriverStanding[]> {
    const res = await firstValueFrom(
      this.http.get<any>(`${this.jolpicaUrl}/${year}/driverStandings.json`),
    );

    const list = res.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];

    return list.map((entry: any, index: number) => {
      const driver = entry.Driver;
      const team = entry.Constructors?.[0];
      const color = team ? TEAM_COLORS[team.constructorId] : null;

      return {
        position: Number(entry.position) || index + 1,
        points: Number(entry.points) || 0,
        wins: Number(entry.wins) || 0,
        driverNumber: Number(driver.permanentNumber) || index + 1,
        fullName: `${driver.givenName} ${driver.familyName}`,
        code: driver.code || driver.familyName.slice(0, 3).toUpperCase(),
        teamName: team?.name ?? 'Formula 1',
        teamColor: formatTeamColor(color),
      };
    });
  }

  async getConstructorStandings(year = new Date().getFullYear()): Promise<ConstructorStanding[]> {
    const res = await firstValueFrom(
      this.http.get<any>(`${this.jolpicaUrl}/${year}/constructorStandings.json`),
    );

    const list = res.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [];

    return list.map((entry: any, index: number) => {
      const team = entry.Constructor;
      const color = TEAM_COLORS[team.constructorId] ?? null;

      return {
        position: Number(entry.position) || index + 1,
        points: Number(entry.points) || 0,
        wins: Number(entry.wins) || 0,
        constructorId: team.constructorId,
        name: team.name,
        nationality: team.nationality,
        teamColor: formatTeamColor(color),
      };
    });
  }

  private async getMeetingsFromJolpica(year: number): Promise<F1Meeting[]> {
    const res = await firstValueFrom(this.http.get<any>(`${this.jolpicaUrl}/${year}.json`));
    const races = res.MRData?.RaceTable?.Races ?? [];

    return races
      .map((race: any) => ({
        meeting_key: Number(`${year}${race.round.padStart(2, '0')}`),
        meeting_name: race.raceName,
        meeting_official_name: race.raceName,
        location: race.Circuit.Location.locality,
        country_code: '',
        country_name: race.Circuit.Location.country,
        circuit_short_name: race.Circuit.circuitName,
        date_start: race.time ? `${race.date}T${race.time}` : `${race.date}T12:00:00Z`,
        year: Number(race.season) || year,
      }))
      .sort((a: F1Meeting, b: F1Meeting) => a.date_start.localeCompare(b.date_start));
  }

  private async getDriversFromJolpica(year: number): Promise<F1Driver[]> {
    const res = await firstValueFrom(
      this.http.get<any>(`${this.jolpicaUrl}/${year}/driverStandings.json`),
    );

    const list = res.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];

    const drivers: F1Driver[] = list.map((entry: any, index: number) => {
      const driver = entry.Driver;
      const team = entry.Constructors?.[0];

      return {
        driver_number: Number(driver.permanentNumber) || index + 1,
        full_name: `${driver.givenName} ${driver.familyName}`,
        name_acronym: driver.code || driver.familyName.slice(0, 3).toUpperCase(),
        team_name: team?.name ?? 'Formula 1',
        team_colour: team ? (TEAM_COLORS[team.constructorId] ?? null) : null,
        headshot_url: null,
      };
    });

    return deduplicateDrivers(drivers);
  }
}
