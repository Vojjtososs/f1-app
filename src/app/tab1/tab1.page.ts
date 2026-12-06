import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, inject } from '@angular/core';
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
  RaceCountdown,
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
export class Tab1Page implements OnDestroy {
  private f1Api = inject(OpenF1Service);
  private haptics = inject(HapticsService);
  private cdr = inject(ChangeDetectorRef);

  private demoStartMs = Date.parse('2026-10-15T12:00:00Z');
  private demoActivatedAtMs = Date.now();
  private timerId: ReturnType<typeof setInterval>;

  seasonYear = new Date().getFullYear();
  meetings: F1Meeting[] = [];
  selectedMeetingKey: number | null = null;
  useDemoDate = false;
  now = new Date();
  loading = false;
  errorMessage = '';
  dataSource: F1DataSource = 'openf1';

  constructor() {
    addIcons({ refreshOutline });
    this.timerId = setInterval(() => {
      this.now = this.getCurrentTime();
      this.cdr.markForCheck();
    }, 30000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timerId);
  }

  get selectedMeeting(): F1Meeting | null {
    return this.meetings.find((m) => m.meeting_key === this.selectedMeetingKey) ?? null;
  }

  get countdown(): RaceCountdown | null {
    const meeting = this.selectedMeeting;
    if (!meeting) {
      return null;
    }

    return calculateCountdown(meeting.date_start, this.now);
  }

  async ionViewWillEnter(): Promise<void> {
    this.now = this.getCurrentTime();
    if (this.meetings.length === 0) {
      await this.loadMeetings();
    }
  }

  async loadMeetings(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.now = this.getCurrentTime();
    this.cdr.markForCheck();

    try {
      const result = await this.f1Api.getMeetings(this.seasonYear);
      this.meetings = result.items;
      this.dataSource = result.source;

      const exists = result.items.some((m) => m.meeting_key === this.selectedMeetingKey);
      if (!exists) {
        const nextRace = findNextMeeting(result.items, this.now);
        this.selectedMeetingKey = nextRace ? nextRace.meeting_key : null;
      }
    } catch {
      this.errorMessage = 'Could not load the F1 race calendar. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadMeetings();
    await event.target.complete();
  }

  async toggleDemoDate(event: ToggleCustomEvent): Promise<void> {
    this.useDemoDate = event.detail.checked;
    if (this.useDemoDate) {
      this.demoActivatedAtMs = Date.now();
    }

    this.now = this.getCurrentTime();
    const nextRace = findNextMeeting(this.meetings, this.now);
    if (nextRace) {
      this.selectedMeetingKey = nextRace.meeting_key;
    }

    this.cdr.markForCheck();
    await this.haptics.lightImpact();
  }

  async selectMeeting(meeting: F1Meeting): Promise<void> {
    this.selectedMeetingKey = meeting.meeting_key;
    this.now = this.getCurrentTime();
    this.cdr.markForCheck();
    await this.haptics.lightImpact();
  }

  flagFor(meeting: F1Meeting): string {
    return getCountryFlag(meeting.country_code, meeting.country_name);
  }

  private getCurrentTime(): Date {
    if (!this.useDemoDate) {
      return new Date();
    }

    const elapsed = Date.now() - this.demoActivatedAtMs;
    return new Date(this.demoStartMs + elapsed);
  }
}
