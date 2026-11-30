import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { F1Driver } from '../models/f1-driver';
import { F1Meeting } from '../models/f1-meeting';
import { F1TeamRadio } from '../models/f1-team-radio';
import { OpenF1Service } from './open-f1.service';

describe('OpenF1Service', () => {
  let service: OpenF1Service;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [OpenF1Service, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(OpenF1Service);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should filter out pre-season testing meetings from OpenF1', async () => {
    const mockMeetings: F1Meeting[] = [
      {
        meeting_key: 100,
        meeting_name: 'Pre-Season Testing',
        meeting_official_name: 'FORMULA 1 ARAMCO PRE-SEASON TESTING 2026',
        location: 'Sakhir',
        country_code: 'BRN',
        country_name: 'Bahrain',
        circuit_short_name: 'Sakhir',
        date_start: '2026-02-20T07:00:00Z',
        year: 2026,
      },
      {
        meeting_key: 101,
        meeting_name: 'Australian Grand Prix',
        meeting_official_name: 'FORMULA 1 AUSTRALIAN GRAND PRIX 2026',
        location: 'Melbourne',
        country_code: 'AUS',
        country_name: 'Australia',
        circuit_short_name: 'Melbourne',
        date_start: '2026-03-08T04:00:00Z',
        year: 2026,
      },
    ];

    const promise = service.getMeetings(2026);
    const req = httpMock.expectOne('https://api.openf1.org/v1/meetings?year=2026');
    req.flush(mockMeetings);

    const result = await promise;
    expect(result.source).toBe('openf1');
    expect(result.items.length).toBe(1);
    expect(result.items[0].meeting_name).toBe('Australian Grand Prix');
  });

  it('should fall back to Jolpica API when OpenF1 meetings are restricted', async () => {
    const promise = service.getMeetings(2026);

    const openF1Req = httpMock.expectOne('https://api.openf1.org/v1/meetings?year=2026');
    openF1Req.flush(
      { detail: 'Live F1 session in progress.' },
      { status: 401, statusText: 'Unauthorized' },
    );

    // Wait a microtask so the catch block triggers the fallback HTTP request.
    await Promise.resolve();

    const jolpicaReq = httpMock.expectOne('https://api.jolpi.ca/ergast/f1/2026.json');
    jolpicaReq.flush({
      MRData: {
        RaceTable: {
          Races: [
            {
              season: '2026',
              round: '1',
              raceName: 'Australian Grand Prix',
              date: '2026-03-08',
              time: '04:00:00Z',
              Circuit: {
                circuitName: 'Albert Park Grand Prix Circuit',
                Location: { locality: 'Melbourne', country: 'Australia' },
              },
            },
          ],
        },
      },
    });

    const result = await promise;
    expect(result.source).toBe('jolpica');
    expect(result.items.length).toBe(1);
    expect(result.items[0].country_name).toBe('Australia');
  });

  it('should deduplicate drivers by driver_number', async () => {
    const mockDrivers: F1Driver[] = [
      {
        driver_number: 44,
        full_name: 'Lewis HAMILTON',
        name_acronym: 'HAM',
        team_name: 'Ferrari',
        team_colour: 'E80020',
        headshot_url: null,
      },
      {
        driver_number: 44,
        full_name: 'Lewis HAMILTON',
        name_acronym: 'HAM',
        team_name: 'Ferrari',
        team_colour: 'E80020',
        headshot_url: 'https://example.com/ham.png',
      },
      {
        driver_number: 16,
        full_name: 'Charles LECLERC',
        name_acronym: 'LEC',
        team_name: 'Ferrari',
        team_colour: 'E80020',
        headshot_url: 'https://example.com/lec.png',
      },
    ];

    const promise = service.getDrivers(2026);
    const req = httpMock.expectOne('https://api.openf1.org/v1/drivers?session_key=latest');
    req.flush(mockDrivers);

    const result = await promise;
    expect(result.source).toBe('openf1');
    expect(result.items.map((d) => d.driver_number)).toEqual([16, 44]);
    expect(result.items[1].headshot_url).toBe('https://example.com/ham.png');
  });

  it('should pair team radio recordings with drivers and sort newest first', async () => {
    const mockRadios: F1TeamRadio[] = [
      {
        date: '2026-05-03T20:10:00Z',
        driver_number: 16,
        meeting_key: 100,
        recording_url: 'https://example.com/clip1.mp3',
        session_key: 999,
      },
      {
        date: '2026-05-03T20:15:00Z',
        driver_number: 44,
        meeting_key: 100,
        recording_url: 'https://example.com/clip2.mp3',
        session_key: 999,
      },
    ];

    const mockDrivers: F1Driver[] = [
      {
        driver_number: 44,
        full_name: 'Lewis HAMILTON',
        name_acronym: 'HAM',
        team_name: 'Ferrari',
        team_colour: 'E80020',
        headshot_url: null,
      },
    ];

    const promise = service.getTeamRadio();
    httpMock
      .expectOne('https://api.openf1.org/v1/team_radio?session_key=latest')
      .flush(mockRadios);
    httpMock
      .expectOne('https://api.openf1.org/v1/drivers?session_key=latest')
      .flush(mockDrivers);

    const items = await promise;
    expect(items.length).toBe(2);
    expect(items[0].driver?.name_acronym).toBe('HAM');
    expect(items[1].driver).toBeNull();
  });

  it('should load driver and constructor standings from Jolpica', async () => {
    const driversPromise = service.getDriverStandings(2026);
    const constructorsPromise = service.getConstructorStandings(2026);

    httpMock
      .expectOne('https://api.jolpi.ca/ergast/f1/2026/driverStandings.json')
      .flush({
        MRData: {
          StandingsTable: {
            StandingsLists: [
              {
                DriverStandings: [
                  {
                    position: '1',
                    points: '402',
                    wins: '9',
                    Driver: {
                      permanentNumber: '12',
                      code: 'ANT',
                      givenName: 'Andrea Kimi',
                      familyName: 'Antonelli',
                    },
                    Constructors: [{ constructorId: 'mercedes', name: 'Mercedes' }],
                  },
                ],
              },
            ],
          },
        },
      });

    httpMock
      .expectOne('https://api.jolpi.ca/ergast/f1/2026/constructorStandings.json')
      .flush({
        MRData: {
          StandingsTable: {
            StandingsLists: [
              {
                ConstructorStandings: [
                  {
                    position: '1',
                    points: '666',
                    wins: '12',
                    Constructor: {
                      constructorId: 'mercedes',
                      name: 'Mercedes',
                      nationality: 'German',
                    },
                  },
                ],
              },
            ],
          },
        },
      });

    const [drivers, constructors] = await Promise.all([
      driversPromise,
      constructorsPromise,
    ]);
    expect(drivers[0].fullName).toBe('Andrea Kimi Antonelli');
    expect(drivers[0].points).toBe(402);
    expect(constructors[0].name).toBe('Mercedes');
    expect(constructors[0].points).toBe(666);
  });
});
