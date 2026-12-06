import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { F1Driver } from '../models/f1-driver';
import { FavoritesService } from '../services/favorites.service';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';
import { Tab3Page } from './tab3.page';

describe('Tab3Page', () => {
  let component: Tab3Page;
  let fixture: ComponentFixture<Tab3Page>;

  const sampleDrivers: F1Driver[] = [
    {
      driver_number: 16,
      full_name: 'Charles Leclerc',
      name_acronym: 'LEC',
      team_name: 'Ferrari',
      team_colour: 'E80020',
      headshot_url: 'https://example.com/lec.png',
    },
    {
      driver_number: 44,
      full_name: 'Lewis Hamilton',
      name_acronym: 'HAM',
      team_name: 'Ferrari',
      team_colour: 'E80020',
      headshot_url: null,
    },
    {
      driver_number: 1,
      full_name: 'Lando Norris',
      name_acronym: 'NOR',
      team_name: 'McLaren',
      team_colour: 'FF8000',
      headshot_url: null,
    },
  ];

  const favoritesMock = {
    favoriteNumbers: [] as number[],
    initialize: vi.fn(),
    isFavorite(driverNumber: number) {
      return this.favoriteNumbers.includes(driverNumber);
    },
    toggle: vi.fn(async (driverNumber: number) => {
      const exists = favoritesMock.favoriteNumbers.includes(driverNumber);
      if (exists) {
        favoritesMock.favoriteNumbers = favoritesMock.favoriteNumbers.filter(
          (n) => n !== driverNumber,
        );
      } else {
        favoritesMock.favoriteNumbers = [...favoritesMock.favoriteNumbers, driverNumber];
      }
      return !exists;
    }),
  };

  const openF1Mock = {
    getDrivers: vi.fn(),
  };

  const hapticsMock = {
    lightImpact: vi.fn(),
    mediumImpact: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    favoritesMock.favoriteNumbers = [];
    favoritesMock.initialize.mockResolvedValue(undefined);
    openF1Mock.getDrivers.mockResolvedValue({
      items: sampleDrivers,
      source: 'openf1',
    });
    hapticsMock.mediumImpact.mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [Tab3Page],
      providers: [
        { provide: OpenF1Service, useValue: openF1Mock },
        { provide: FavoritesService, useValue: favoritesMock },
        { provide: HapticsService, useValue: hapticsMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load drivers and filter by favorites segment and search query', async () => {
    await component.loadDrivers();
    expect(component.filteredDrivers.length).toBe(3);

    await component.toggleFavorite(44);
    expect(hapticsMock.mediumImpact).toHaveBeenCalledTimes(1);
    expect(component.favoriteCount).toBe(1);

    component.activeSegment = 'favorites';
    expect(component.filteredDrivers.map((d) => d.driver_number)).toEqual([44]);

    component.activeSegment = 'all';
    component.searchQuery = 'mclaren';
    expect(component.filteredDrivers.map((d) => d.name_acronym)).toEqual(['NOR']);
  });
});
