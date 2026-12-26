export interface ShakeSample {
  x: number;
  y: number;
  z: number;
  time: number;
}

export interface ShakeOptions {
  threshold?: number;
  cooldownMs?: number;
  windowMs?: number;
  lowPass?: number;
}

export interface ShakeDetector {
  push(sample: ShakeSample): boolean;
  reset(): void;
}

/**
 * A small high-pass style detector for `devicemotion.accelerationIncludingGravity`.
 * A single jolt is not enough: two spikes inside a short window are required, then a
 * cooldown prevents one hand motion from triggering several re-rolls.
 */
export function createShakeDetector(
  onShake: () => void,
  options: ShakeOptions = {},
): ShakeDetector {
  const threshold = options.threshold ?? 17;
  const cooldownMs = options.cooldownMs ?? 1100;
  const windowMs = options.windowMs ?? 480;
  const lowPass = options.lowPass ?? 0.18;
  let gravity: { x: number; y: number; z: number } | null = null;
  let spikes: number[] = [];
  let lastShake = -Infinity;

  return {
    push(sample) {
      if (![sample.x, sample.y, sample.z, sample.time].every(Number.isFinite)) return false;
      if (!gravity) {
        gravity = { x: sample.x, y: sample.y, z: sample.z };
        return false;
      }
      const prev = gravity;
      const delta =
        Math.abs(sample.x - prev.x) + Math.abs(sample.y - prev.y) + Math.abs(sample.z - prev.z);
      gravity = {
        x: prev.x + (sample.x - prev.x) * lowPass,
        y: prev.y + (sample.y - prev.y) * lowPass,
        z: prev.z + (sample.z - prev.z) * lowPass,
      };
      if (delta < threshold) return false;
      if (sample.time - lastShake < cooldownMs) return false;
      spikes = spikes.filter((t) => sample.time - t <= windowMs);
      spikes.push(sample.time);
      if (spikes.length < 2) return false;
      spikes = [];
      lastShake = sample.time;
      onShake();
      return true;
    },
    reset() {
      gravity = null;
      spikes = [];
      lastShake = -Infinity;
    },
  };
}
