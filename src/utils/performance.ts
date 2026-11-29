import { clamp } from './smoothing';

export interface DeviceProfile {
  isMobile: boolean;
  hardwareConcurrency: number;
  maxDpr: number;
  baseQuality: number;
}

export function detectDeviceProfile(): DeviceProfile {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;

  let baseQuality = 1.0;
  if (isMobile) {
    baseQuality = cores >= 6 ? 0.75 : 0.55;
  } else if (cores <= 2) {
    baseQuality = 0.65;
  } else if (cores <= 4) {
    baseQuality = 0.85;
  }

  return {
    isMobile,
    hardwareConcurrency: cores,
    maxDpr: isMobile ? 1.75 : 2,
    baseQuality,
  };
}

/**
 * Tracks frame times and gently scales quality down if FPS drops below target,
 * and recovers when headroom returns.
 */
export class PerformanceMonitor {
  private frameCount = 0;
  private accumMs = 0;
  private currentFps = 60;
  private dynamicScale = 1.0;

  constructor(private readonly baseQuality: number) {
    this.dynamicScale = baseQuality;
  }

  public recordFrame(deltaMs: number): number {
    this.frameCount++;
    this.accumMs += deltaMs;

    if (this.accumMs >= 1000) {
      this.currentFps = (this.frameCount * 1000) / this.accumMs;
      this.frameCount = 0;
      this.accumMs = 0;

      if (this.currentFps < 38) {
        this.dynamicScale = clamp(this.dynamicScale - 0.1, 0.4, this.baseQuality);
      } else if (this.currentFps > 54 && this.dynamicScale < this.baseQuality) {
        this.dynamicScale = clamp(this.dynamicScale + 0.05, 0.4, this.baseQuality);
      }
    }

    return this.dynamicScale;
  }

  public get fps(): number {
    return Math.round(this.currentFps);
  }

  public get qualityScale(): number {
    return this.dynamicScale;
  }
}
