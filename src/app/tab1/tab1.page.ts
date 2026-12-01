import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
  type RefresherCustomEvent,
  type ToggleCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { refreshOutline } from 'ionicons/icons';
import {
  F1Meeting,
  calculateCountdown,
  findNextMeeting,
  getCountryFlag,
} from '../models/f1-meeting';
import { HapticsService } from '../services/haptics.service';
import { F1DataSource, OpenF1Service } from '../services/open-f1.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    DatePipe,
    IonBadge,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonRefresher,
    IonRefresherContent,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
})
export class Tab1Page {
  private readonly f1Api = inject(OpenF1Service);
  private readonly haptics = inject(HapticsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly demoStartMs = Date.parse('2026-10-15T12:00:00Z');
  private demoActivatedAtMs = Date.now();

  readonly seasonYear = new Date().getFullYear();
  readonly meetings = signal<F1Meeting[]>([]);
  readonly selectedMeetingKey = signal<number | null>(null);
  readonly useDemoDate = signal(false);
  readonly now = signal(new Date());
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly dataSource = signal<F1DataSource>('openf1');

  readonly selectedMeeting = computed(() =>
    this.meetings().find((m) => m.meeting_key === this.selectedMeetingKey()) ?? null,
  );

  readonly countdown = computed(() => {
    const meeting = this.selectedMeeting();
    if (!meeting) {
      return null;
    }

    return calculateCountdown(meeting.date_start, this.now());
  });

  constructor() {
    addIcons({ refreshOutline });

    // Refresh countdown once every 30 seconds while the page is alive.
    const timerId = setInterval(() => this.now.set(this.getCurrentTime()), 30_000);
    this.destroyRef.onDestroy(() => clearInterval(timerId));
  }

  async ionViewWillEnter(): Promise<void> {
    this.now.set(this.getCurrentTime());
    if (this.meetings().length === 0) {
      await this.loadMeetings();
    }
  }

  async loadMeetings(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.now.set(this.getCurrentTime());

    try {
      const result = await this.f1Api.getMeetings(this.seasonYear);
      this.meetings.set(result.items);
      this.dataSource.set(result.source);

      // Keep user's current selection if still present, otherwise pick the next upcoming race.
      const currentKey = this.selectedMeetingKey();
      const stillExists = result.items.some((m) => m.meeting_key === currentKey);
      if (!stillExists) {
        const nextRace = findNextMeeting(result.items, this.now());
        this.selectedMeetingKey.set(nextRace?.meeting_key ?? null);
      }
    } catch (error) {
      console.error('Failed to load F1 calendar.', error);
      this.errorMessage.set('Could not load the F1 race calendar. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadMeetings();
    await event.target.complete();
  }

  async toggleDemoDate(event: ToggleCustomEvent): Promise<void> {
    const enabled = event.detail.checked;
    this.useDemoDate.set(enabled);
    if (enabled) {
      this.demoActivatedAtMs = Date.now();
    }

    const currentNow = this.getCurrentTime();
    this.now.set(currentNow);

    const nextRace = findNextMeeting(this.meetings(), currentNow);
    if (nextRace) {
      this.selectedMeetingKey.set(nextRace.meeting_key);
    }

    await this.haptics.lightImpact();
  }

  async selectMeeting(meeting: F1Meeting): Promise<void> {
    this.selectedMeetingKey.set(meeting.meeting_key);
    this.now.set(this.getCurrentTime());
    await this.haptics.lightImpact();
  }

  flagFor(meeting: F1Meeting): string {
    return getCountryFlag(meeting.country_code, meeting.country_name);
  }

  private getCurrentTime(): Date {
    if (!this.useDemoDate()) {
      return new Date();
    }

    const elapsedMs = Date.now() - this.demoActivatedAtMs;
    return new Date(this.demoStartMs + elapsedMs);
  }
}
