import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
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
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
  type SearchbarCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { pause, play, refreshOutline } from 'ionicons/icons';
import { formatTeamColor } from '../models/f1-driver';
import { TeamRadioItem } from '../models/f1-team-radio';
import { HapticsService } from '../services/haptics.service';
import { OpenF1Service } from '../services/open-f1.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [
    DatePipe,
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
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class Tab2Page {
  private readonly f1Api = inject(OpenF1Service);
  private readonly haptics = inject(HapticsService);
  private readonly destroyRef = inject(DestroyRef);

  private activeAudio: HTMLAudioElement | null = null;

  readonly radios = signal<TeamRadioItem[]>([]);
  readonly searchQuery = signal('');
  readonly playingUrl = signal<string | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly audioError = signal('');

  readonly filteredRadios = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.radios();

    if (!query) {
      return list;
    }

    return list.filter((item) => {
      const driverName = item.driver?.full_name.toLowerCase() ?? '';
      const acronym = item.driver?.name_acronym.toLowerCase() ?? '';
      const teamName = item.driver?.team_name.toLowerCase() ?? '';
      const numberStr = String(item.radio.driver_number);

      return (
        driverName.includes(query) ||
        acronym.includes(query) ||
        teamName.includes(query) ||
        numberStr.includes(query)
      );
    });
  });

  constructor() {
    addIcons({ pause, play, refreshOutline });
    this.destroyRef.onDestroy(() => this.stopAudio());
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.radios().length === 0) {
      await this.loadTeamRadio();
    }
  }

  ionViewWillLeave(): void {
    this.stopAudio();
  }

  async loadTeamRadio(): Promise<void> {
    if (this.loading()) {
      return;
    }

    this.stopAudio();
    this.loading.set(true);
    this.errorMessage.set('');
    this.audioError.set('');

    try {
      const items = await this.f1Api.getTeamRadio();
      this.radios.set(items);
    } catch (error) {
      console.error('Failed to load team radio.', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Could not load team radio messages. Please try again.';
      this.errorMessage.set(message);
    } finally {
      this.loading.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadTeamRadio();
    await event.target.complete();
  }

  onSearchInput(event: SearchbarCustomEvent): void {
    this.searchQuery.set(event.detail.value ?? '');
  }

  async togglePlayback(item: TeamRadioItem): Promise<void> {
    const url = item.radio.recording_url;
    this.audioError.set('');

    // Pressing pause on the currently active message stops playback.
    if (this.playingUrl() === url) {
      this.stopAudio();
      return;
    }

    this.stopAudio();
    await this.haptics.lightImpact();

    const audio = new Audio(url);
    this.activeAudio = audio;
    this.playingUrl.set(url);

    audio.addEventListener('ended', () => {
      if (this.playingUrl() === url) {
        this.playingUrl.set(null);
      }
    });

    audio.addEventListener('error', () => {
      if (this.playingUrl() === url) {
        this.playingUrl.set(null);
        this.audioError.set('Audio playback failed for this team radio clip.');
      }
    });

    try {
      await audio.play();
    } catch {
      this.stopAudio();
      this.audioError.set('Audio playback could not be started.');
    }
  }

  stopAudio(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    this.playingUrl.set(null);
  }

  teamColorFor(item: TeamRadioItem): string {
    return formatTeamColor(item.driver?.team_colour);
  }
}
