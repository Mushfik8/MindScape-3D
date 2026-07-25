import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * Vibration feedback. On an actual Android/iOS build (via Capacitor) this
 * calls the native Haptics plugin — proper Taptic Engine support on iOS,
 * real vibration-motor patterns on Android. Running as a browser PWA falls
 * back to the standard Web Vibration API where available, and silently
 * no-ops everywhere else (iOS Safari, desktop) rather than throwing.
 */
class HapticsManager {
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private get isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  private vibrateWeb(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Some browsers throw if called outside a user gesture — safe to ignore.
      }
    }
  }

  async light(): Promise<void> {
    if (!this.enabled) return;
    if (this.isNative) {
      await Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    } else {
      this.vibrateWeb(10);
    }
  }

  async medium(): Promise<void> {
    if (!this.enabled) return;
    if (this.isNative) {
      await Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    } else {
      this.vibrateWeb(20);
    }
  }

  async success(): Promise<void> {
    if (!this.enabled) return;
    if (this.isNative) {
      await Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    } else {
      this.vibrateWeb([15, 40, 15]);
    }
  }

  async error(): Promise<void> {
    if (!this.enabled) return;
    if (this.isNative) {
      await Haptics.notification({ type: NotificationType.Error }).catch(() => undefined);
    } else {
      this.vibrateWeb([30, 30, 30]);
    }
  }
}

export const hapticsManager = new HapticsManager();
