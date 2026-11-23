import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly storageKey = 'f1-favorite-drivers';
  private readonly favoriteNumbersState = signal<number[]>([]);
  private readonly initializedState = signal(false);
  private initializationPromise: Promise<void> | null = null;

  readonly favoriteNumbers = this.favoriteNumbersState.asReadonly();
  readonly initialized = this.initializedState.asReadonly();

  initialize(): Promise<void> {
    this.initializationPromise ??= this.load();
    return this.initializationPromise;
  }

  isFavorite(driverNumber: number): boolean {
    return this.favoriteNumbersState().includes(driverNumber);
  }

  async toggle(driverNumber: number): Promise<boolean> {
    await this.initialize();

    const currentlyFavorite = this.isFavorite(driverNumber);
    this.favoriteNumbersState.update((numbers) =>
      currentlyFavorite
        ? numbers.filter((num) => num !== driverNumber)
        : [...numbers, driverNumber],
    );

    await this.persist();
    return !currentlyFavorite;
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: this.storageKey });

      if (value === null) {
        this.favoriteNumbersState.set([]);
        return;
      }

      const parsed: unknown = JSON.parse(value);

      if (!Array.isArray(parsed)) {
        throw new Error('Stored favorites do not have the expected array format.');
      }

      const validNumbers = parsed.filter(
        (item): item is number => typeof item === 'number' && Number.isFinite(item),
      );
      this.favoriteNumbersState.set(validNumbers);
    } catch (error) {
      console.error('Failed to load favorite drivers from Preferences.', error);
      this.favoriteNumbersState.set([]);
    } finally {
      this.initializedState.set(true);
    }
  }

  private async persist(): Promise<void> {
    await Preferences.set({
      key: this.storageKey,
      value: JSON.stringify(this.favoriteNumbersState()),
    });
  }
}
