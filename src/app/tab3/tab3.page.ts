import { Component, computed, inject, signal } from '@angular/core';
import {
  IonAvatar,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
  type SearchbarCustomEvent,
  type SegmentCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { refreshOutline, star, starOutline } from 'ionicons/icons';
import {
  F1Driver,
  formatTeamColor,
  getDriverInitials,
} from '../models/f1-driver';
import { FavoritesService } from '../services/favorites.service';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';

type DriverFilterTab = 'all' | 'favorites';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [
    IonAvatar,
    IonBadge,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class Tab3Page {
  private readonly f1Api = inject(OpenF1Service);
  private readonly haptics = inject(HapticsService);
  readonly favorites = inject(FavoritesService);

  readonly drivers = signal<F1Driver[]>([]);
  readonly activeSegment = signal<DriverFilterTab>('all');
  readonly searchQuery = signal('');
  readonly failedImages = signal<ReadonlySet<number>>(new Set());
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  private loadedFromFallback = false;

  readonly favoriteCount = computed(() => {
    const favSet = new Set(this.favorites.favoriteNumbers());
    return this.drivers().filter((driver) => favSet.has(driver.driver_number)).length;
  });

  readonly filteredDrivers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const favoritesOnly = this.activeSegment() === 'favorites';
    const favoriteNumbers = this.favorites.favoriteNumbers();

    return this.drivers().filter((driver) => {
      if (favoritesOnly && !favoriteNumbers.includes(driver.driver_number)) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        driver.full_name.toLowerCase().includes(query) ||
        driver.name_acronym.toLowerCase().includes(query) ||
        driver.team_name.toLowerCase().includes(query) ||
        String(driver.driver_number).includes(query)
      );
    });
  });

  constructor() {
    addIcons({ refreshOutline, star, starOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.favorites.initialize();
    // Retry OpenF1 automatically if nothing is loaded yet or previous load fell back without photos.
    if (this.drivers().length === 0 || this.loadedFromFallback) {
      await this.loadDrivers();
    }
  }

  async loadDrivers(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.failedImages.set(new Set());

    try {
      const result = await this.f1Api.getDrivers();
      this.drivers.set(result.items);
      this.loadedFromFallback = result.source !== 'openf1';
    } catch (error) {
      console.error('Failed to load F1 drivers.', error);
      this.errorMessage.set('Could not load F1 drivers. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadDrivers();
    await event.target.complete();
  }

  onSegmentChange(event: SegmentCustomEvent): void {
    const value = event.detail.value;
    if (value === 'all' || value === 'favorites') {
      this.activeSegment.set(value);
    }
  }

  onSearchInput(event: SearchbarCustomEvent): void {
    this.searchQuery.set(event.detail.value ?? '');
  }

  async toggleFavorite(driverNumber: number): Promise<void> {
    await this.favorites.toggle(driverNumber);
    await this.haptics.mediumImpact();
  }

  hasHeadshot(driver: F1Driver): boolean {
    return Boolean(driver.headshot_url) && !this.failedImages().has(driver.driver_number);
  }

  onImageError(driverNumber: number): void {
    this.failedImages.update((current) => {
      const next = new Set(current);
      next.add(driverNumber);
      return next;
    });
  }

  teamColorFor(driver: F1Driver): string {
    return formatTeamColor(driver.team_colour);
  }

  initialsFor(driver: F1Driver): string {
    return getDriverInitials(driver);
  }
}
