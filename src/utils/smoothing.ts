export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Interpolate shortest angular distance on a 360-degree hue wheel.
 */
export function lerpAngle(fromDeg: number, toDeg: number, t: number): number {
  const diff = ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  return (((fromDeg + diff * t) % 360) + 360) % 360;
}

/**
 * Attack / release envelope follower for responsive yet natural audio decay.
 */
export class AttackReleaseFilter {
  private value = 0;

  constructor(
    private attackCoeff = 0.35,
    private releaseCoeff = 0.08
  ) {}

  public setCoefficients(attack: number, release: number): void {
    this.attackCoeff = clamp(attack, 0.01, 1);
    this.releaseCoeff = clamp(release, 0.005, 1);
  }

  public update(target: number, dtScale = 1): number {
    const coeff = target > this.value ? this.attackCoeff : this.releaseCoeff;
    const adjusted = 1 - Math.pow(1 - coeff, clamp(dtScale, 0.25, 3));
    this.value += (target - this.value) * adjusted;
    return this.value;
  }

  public get current(): number {
    return this.value;
  }

  public reset(initial = 0): void {
    this.value = initial;
  }
}
