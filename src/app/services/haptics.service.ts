import { Injectable } from '@angular/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

@Injectable({
  providedIn: 'root',
})
export class HapticsService {
  /** Subtle vibration for light UI interactions (race selection, radio play). */
  async lightImpact(): Promise<void> {
    await this.triggerImpact(ImpactStyle.Light);
  }

  /** Slightly stronger vibration for toggling favorite drivers. */
  async mediumImpact(): Promise<void> {
    await this.triggerImpact(ImpactStyle.Medium);
  }

  private async triggerImpact(style: ImpactStyle): Promise<void> {
    try {
      await Haptics.impact({ style });
    } catch {
      // Haptics is not available in all desktop browsers or unit tests; ignore silently.
    }
  }
}
