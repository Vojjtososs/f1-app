import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private storageKey = 'f1-favorite-drivers';
  favoriteNumbers: number[] = [];
  initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      const { value } = await Preferences.get({ key: this.storageKey });
      if (value) {
        const parsed = JSON.parse(value);
        this.favoriteNumbers = Array.isArray(parsed) ? parsed : [];
      } else {
        this.favoriteNumbers = [];
      }
    } catch {
      this.favoriteNumbers = [];
    }

    this.initialized = true;
  }

  isFavorite(driverNumber: number): boolean {
    return this.favoriteNumbers.includes(driverNumber);
  }

  async toggle(driverNumber: number): Promise<boolean> {
    await this.initialize();

    const exists = this.isFavorite(driverNumber);
    if (exists) {
      this.favoriteNumbers = this.favoriteNumbers.filter((n) => n !== driverNumber);
    } else {
      this.favoriteNumbers = [...this.favoriteNumbers, driverNumber];
    }

    await Preferences.set({
      key: this.storageKey,
      value: JSON.stringify(this.favoriteNumbers),
    });

    return !exists;
  }
}
