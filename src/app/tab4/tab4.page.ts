import { ChangeDetectorRef, Component, inject } from '@angular/core';
import {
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
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
  type SegmentCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { refreshOutline } from 'ionicons/icons';
import { ConstructorStanding, DriverStanding } from '../models/f1-standing';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';

@Component({
  selector: 'app-tab4',
  templateUrl: 'tab4.page.html',
  styleUrls: ['tab4.page.scss'],
  imports: [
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
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class Tab4Page {
  private f1Api = inject(OpenF1Service);
  private haptics = inject(HapticsService);
  private cdr = inject(ChangeDetectorRef);

  seasonYear = new Date().getFullYear();
  activeSegment: 'drivers' | 'constructors' = 'drivers';
  driverStandings: DriverStanding[] = [];
  constructorStandings: ConstructorStanding[] = [];
  loading = false;
  errorMessage = '';

  constructor() {
    addIcons({ refreshOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.driverStandings.length === 0 && this.constructorStandings.length === 0) {
      await this.loadStandings();
    }
  }

  async loadStandings(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    try {
      const [drivers, constructors] = await Promise.all([
        this.f1Api.getDriverStandings(this.seasonYear),
        this.f1Api.getConstructorStandings(this.seasonYear),
      ]);
      this.driverStandings = drivers;
      this.constructorStandings = constructors;
    } catch {
      this.errorMessage = 'Could not load championship standings. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadStandings();
    await event.target.complete();
  }

  async onSegmentChange(event: SegmentCustomEvent): Promise<void> {
    const value = event.detail.value;
    if (value === 'drivers' || value === 'constructors') {
      this.activeSegment = value;
      await this.haptics.lightImpact();
    }
  }
}
