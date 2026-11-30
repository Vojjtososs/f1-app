import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeamRadioItem } from '../models/f1-team-radio';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';
import { Tab2Page } from './tab2.page';

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;

  const sampleRadios: TeamRadioItem[] = [
    {
      id: 'r1',
      radio: {
        date: '2026-06-07T14:00:00Z',
        driver_number: 16,
        meeting_key: 1,
        recording_url: 'https://example.com/lec.mp3',
        session_key: 10,
      },
      driver: {
        driver_number: 16,
        full_name: 'Charles Leclerc',
        name_acronym: 'LEC',
        team_name: 'Ferrari',
        team_colour: 'E80020',
        headshot_url: null,
      },
    },
    {
      id: 'r2',
      radio: {
        date: '2026-06-07T13:55:00Z',
        driver_number: 1,
        meeting_key: 1,
        recording_url: 'https://example.com/nor.mp3',
        session_key: 10,
      },
      driver: {
        driver_number: 1,
        full_name: 'Lando Norris',
        name_acronym: 'NOR',
        team_name: 'McLaren',
        team_colour: 'FF8000',
        headshot_url: null,
      },
    },
  ];

  const openF1Mock = {
    getTeamRadio: vi.fn(),
  };

  const hapticsMock = {
    lightImpact: vi.fn(),
    mediumImpact: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    openF1Mock.getTeamRadio.mockResolvedValue(sampleRadios);
    hapticsMock.lightImpact.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [Tab2Page],
      providers: [
        { provide: OpenF1Service, useValue: openF1Mock },
        { provide: HapticsService, useValue: hapticsMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and filter team radio messages by driver, code, or team', async () => {
    await component.loadTeamRadio();
    expect(component.filteredRadios().length).toBe(2);

    component.searchQuery.set('ferrari');
    expect(component.filteredRadios().length).toBe(1);
    expect(component.filteredRadios()[0].driver?.name_acronym).toBe('LEC');

    component.searchQuery.set('NOR');
    expect(component.filteredRadios().length).toBe(1);
    expect(component.filteredRadios()[0].driver?.full_name).toBe('Lando Norris');
  });
});
