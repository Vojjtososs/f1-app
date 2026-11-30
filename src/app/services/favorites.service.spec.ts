import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FavoritesService } from './favorites.service';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

describe('FavoritesService', () => {
  let service: FavoritesService;

  const getMock = vi.mocked(Preferences.get);
  const setMock = vi.mocked(Preferences.set);

  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue({ value: null });
    setMock.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [FavoritesService],
    });

    service = TestBed.inject(FavoritesService);
  });

  it('should initialize only once across concurrent calls', async () => {
    await Promise.all([service.initialize(), service.initialize()]);
    await service.initialize();

    expect(getMock).toHaveBeenCalledTimes(1);
    expect(service.initialized()).toBe(true);
    expect(service.favoriteNumbers()).toEqual([]);
  });

  it('should load saved favorite driver numbers', async () => {
    getMock.mockResolvedValue({ value: JSON.stringify([44, 16]) });

    await service.initialize();

    expect(service.favoriteNumbers()).toEqual([44, 16]);
    expect(service.isFavorite(44)).toBe(true);
    expect(service.isFavorite(1)).toBe(false);
  });

  it('should toggle a driver favorite and persist changes', async () => {
    const added = await service.toggle(16);
    expect(added).toBe(true);
    expect(service.favoriteNumbers()).toEqual([16]);
    expect(setMock).toHaveBeenLastCalledWith({
      key: 'f1-favorite-drivers',
      value: JSON.stringify([16]),
    });

    const removed = await service.toggle(16);
    expect(removed).toBe(false);
    expect(service.favoriteNumbers()).toEqual([]);
    expect(setMock).toHaveBeenLastCalledWith({
      key: 'f1-favorite-drivers',
      value: JSON.stringify([]),
    });
  });

  it('should recover gracefully from corrupted JSON data', async () => {
    getMock.mockResolvedValue({ value: 'not-valid-json' });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await service.initialize();

    expect(service.favoriteNumbers()).toEqual([]);
    expect(service.initialized()).toBe(true);
    expect(errorSpy).toHaveBeenCalled();

    errorSpy.mockRestore();
  });
});
