import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, inject } from '@angular/core';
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
export class Tab2Page implements OnDestroy {
  private f1Api = inject(OpenF1Service);
  private haptics = inject(HapticsService);
  private cdr = inject(ChangeDetectorRef);

  private activeAudio: HTMLAudioElement | null = null;

  radios: TeamRadioItem[] = [];
  searchQuery = '';
  playingUrl: string | null = null;
  loading = false;
  errorMessage = '';
  audioError = '';

  constructor() {
    addIcons({ pause, play, refreshOutline });
  }

  ngOnDestroy(): void {
    this.stopAudio();
  }

  get filteredRadios(): TeamRadioItem[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!query) {
      return this.radios;
    }

    return this.radios.filter((item) => {
      const name = item.driver?.full_name.toLowerCase() ?? '';
      const code = item.driver?.name_acronym.toLowerCase() ?? '';
      const team = item.driver?.team_name.toLowerCase() ?? '';
      const num = String(item.radio.driver_number);

      return name.includes(query) || code.includes(query) || team.includes(query) || num.includes(query);
    });
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.radios.length === 0) {
      await this.loadTeamRadio();
    }
  }

  ionViewWillLeave(): void {
    this.stopAudio();
  }

  async loadTeamRadio(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.stopAudio();
    this.loading = true;
    this.errorMessage = '';
    this.audioError = '';
    this.cdr.markForCheck();

    try {
      this.radios = await this.f1Api.getTeamRadio();
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Could not load team radio messages. Please try again.';
    } finally {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await this.loadTeamRadio();
    await event.target.complete();
  }

  onSearchInput(event: SearchbarCustomEvent): void {
    this.searchQuery = event.detail.value ?? '';
  }

  async togglePlayback(item: TeamRadioItem): Promise<void> {
    const url = item.radio.recording_url;
    this.audioError = '';

    if (this.playingUrl === url) {
      this.stopAudio();
      return;
    }

    this.stopAudio();
    await this.haptics.lightImpact();

    const audio = new Audio(url);
    this.activeAudio = audio;
    this.playingUrl = url;
    this.cdr.markForCheck();

    audio.addEventListener('ended', () => {
      if (this.playingUrl === url) {
        this.playingUrl = null;
        this.cdr.markForCheck();
      }
    });

    audio.addEventListener('error', () => {
      if (this.playingUrl === url) {
        this.playingUrl = null;
        this.audioError = 'Audio playback failed for this team radio clip.';
        this.cdr.markForCheck();
      }
    });

    try {
      await audio.play();
    } catch {
      this.stopAudio();
      this.audioError = 'Audio playback could not be started.';
      this.cdr.markForCheck();
    }
  }

  stopAudio(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }
    this.playingUrl = null;
    this.cdr.markForCheck();
  }

  teamColorFor(item: TeamRadioItem): string {
    return formatTeamColor(item.driver?.team_colour);
  }
}
