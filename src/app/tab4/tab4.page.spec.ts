import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConstructorStanding, DriverStanding } from '../models/f1-standing';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';
import { Tab4Page } from './tab4.page';

describe('Tab4Page', () => {
  let component: Tab4Page;
  let fixture: ComponentFixture<Tab4Page>;

  const sampleDrivers: DriverStanding[] = [
    {
      position: 1,
      points: 402,
      wins: 9,
      driverNumber: 12,
      fullName: 'Andrea Kimi Antonelli',
      code: 'ANT',
      teamName: 'Mercedes',
      teamColor: '#27F4D2',
    },
  ];

  const sampleConstructors: ConstructorStanding[] = [
    {
      position: 1,
      points: 666,
      wins: 12,
      constructorId: 'mercedes',
      name: 'Mercedes',
      nationality: 'German',
      teamColor: '#27F4D2',
    },
  ];

  const openF1Mock = {
    getDriverStandings: vi.fn(),
    getConstructorStandings: vi.fn(),
  };

  const hapticsMock = {
    lightImpact: vi.fn(),
    mediumImpact: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    openF1Mock.getDriverStandings.mockResolvedValue(sampleDrivers);
    openF1Mock.getConstructorStandings.mockResolvedValue(sampleConstructors);
    hapticsMock.lightImpact.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [Tab4Page],
      providers: [
        { provide: OpenF1Service, useValue: openF1Mock },
        { provide: HapticsService, useValue: hapticsMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab4Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load driver and constructor standings', async () => {
    await component.loadStandings();

    expect(component).toBeTruthy();
    expect(component.driverStandings().length).toBe(1);
    expect(component.constructorStandings().length).toBe(1);
    expect(component.activeSegment()).toBe('drivers');
  });
});
