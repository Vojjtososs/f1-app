import { ChangeDetectorRef, Component, inject } from '@angular/core';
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
import { F1Driver, formatTeamColor, getDriverInitials } from '../models/f1-driver';
import { FavoritesService } from '../services/favorites.service';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';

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
  private f1Api = inject(OpenF1Service);
  private haptics = inject(HapticsService);
  private cdr = inject(ChangeDetectorRef);
  favorites = inject(FavoritesService);

  drivers: F1Driver[] = [];
  activeSegment: 'all' | 'favorites' = 'all';
  searchQuery = '';
  failedImages: number[] = [];
  loading = false;
  errorMessage = '';
  private loadedFromFallback = false;

  constructor() {
    addIcons({ refreshOutline, star, starOutline });
  }

  get favoriteCount(): number {
    return this.drivers.filter((d) => this.favorites.isFavorite(d.driver_number)).length;
  }

  get filteredDrivers(): F1Driver[] {
    const query = this.searchQuery.trim().toLowerCase();

    return this.drivers.filter((driver) => {
      if (this.activeSegment === 'favorites' && !this.favorites.isFavorite(driver.driver_number)) {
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
  }

  async ionViewWillEnter(): Promise<void> {
    await this.favorites.initialize();
    this.cdr.markForCheck();
    if (this.drivers.length === 0 || this.loadedFromFallback) {
      await this.loadDrivers();
    }
  }

  async loadDrivers(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.failedImages = [];
    this.cdr.markForCheck();

    try {
      const result = await this.f1Api.getDrivers();
      this.drivers = result.items;
      this.loadedFromFallback = result.source !== 'openf1';
    } catch {
      this.errorMessage = 'Could not load F1 drivers. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadDrivers();
    await event.target.complete();
  }

  onSegmentChange(event: SegmentCustomEvent): void {
    const value = event.detail.value;
    if (value === 'all' || value === 'favorites') {
      this.activeSegment = value;
    }
  }

  onSearchInput(event: SearchbarCustomEvent): void {
    this.searchQuery = event.detail.value ?? '';
  }

  async toggleFavorite(driverNumber: number): Promise<void> {
    await this.favorites.toggle(driverNumber);
    this.cdr.markForCheck();
    await this.haptics.mediumImpact();
  }

  hasHeadshot(driver: F1Driver): boolean {
    return Boolean(driver.headshot_url) && !this.failedImages.includes(driver.driver_number);
  }

  onImageError(driverNumber: number): void {
    if (!this.failedImages.includes(driverNumber)) {
      this.failedImages.push(driverNumber);
    }
  }

  teamColorFor(driver: F1Driver): string {
    return formatTeamColor(driver.team_colour);
  }

  initialsFor(driver: F1Driver): string {
    return getDriverInitials(driver);
  }
}
