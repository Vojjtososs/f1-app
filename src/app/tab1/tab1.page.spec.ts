import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { F1Meeting } from '../models/f1-meeting';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';
import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;

  const sampleMeetings: F1Meeting[] = [
    {
      meeting_key: 1,
      meeting_name: 'Monaco Grand Prix',
      meeting_official_name: 'Monaco Grand Prix',
      location: 'Monaco',
      country_code: 'MON',
      country_name: 'Monaco',
      circuit_short_name: 'Monte Carlo',
      date_start: '2099-06-07T13:00:00Z',
      year: 2026,
    },
    {
      meeting_key: 2,
      meeting_name: 'Italian Grand Prix',
      meeting_official_name: 'Italian Grand Prix',
      location: 'Monza',
      country_code: 'ITA',
      country_name: 'Italy',
      circuit_short_name: 'Monza',
      date_start: '2099-09-06T13:00:00Z',
      year: 2026,
    },
  ];

  const openF1Mock = {
    getMeetings: vi.fn(),
  };

  const hapticsMock = {
    lightImpact: vi.fn(),
    mediumImpact: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    openF1Mock.getMeetings.mockResolvedValue({
      items: sampleMeetings,
      source: 'openf1',
    });
    hapticsMock.lightImpact.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [Tab1Page],
      providers: [
        { provide: OpenF1Service, useValue: openF1Mock },
        { provide: HapticsService, useValue: hapticsMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load the race calendar', async () => {
    await component.loadMeetings();

    expect(component).toBeTruthy();
    expect(component.meetings().length).toBe(2);
    expect(component.selectedMeetingKey()).toBe(1);
    expect(component.countdown()?.isPast).toBe(false);
  });

  it('should switch countdown target and trigger haptics when selecting a race', async () => {
    await component.loadMeetings();
    await component.selectMeeting(sampleMeetings[1]);

    expect(component.selectedMeeting()?.meeting_key).toBe(2);
    expect(hapticsMock.lightImpact).toHaveBeenCalledTimes(1);
  });
});
