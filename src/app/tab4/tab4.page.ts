import { Component, inject, signal } from '@angular/core';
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

type StandingsTab = 'drivers' | 'constructors';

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
  private readonly f1Api = inject(OpenF1Service);
  private readonly haptics = inject(HapticsService);

  readonly seasonYear = new Date().getFullYear();
  readonly activeSegment = signal<StandingsTab>('drivers');
  readonly driverStandings = signal<DriverStanding[]>([]);
  readonly constructorStandings = signal<ConstructorStanding[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  constructor() {
    addIcons({ refreshOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.driverStandings().length === 0 && this.constructorStandings().length === 0) {
      await this.loadStandings();
    }
  }

  async loadStandings(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const [drivers, constructors] = await Promise.all([
        this.f1Api.getDriverStandings(this.seasonYear),
        this.f1Api.getConstructorStandings(this.seasonYear),
      ]);
      this.driverStandings.set(drivers);
      this.constructorStandings.set(constructors);
    } catch (error) {
      console.error('Failed to load F1 standings.', error);
      this.errorMessage.set('Could not load championship standings. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadStandings();
    await event.target.complete();
  }

  async onSegmentChange(event: SegmentCustomEvent): Promise<void> {
    const value = event.detail.value;
    if (value === 'drivers' || value === 'constructors') {
      this.activeSegment.set(value);
      await this.haptics.lightImpact();
    }
  }
}
