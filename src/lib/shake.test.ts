import { describe, expect, it, vi } from 'vitest';
import { createShakeDetector } from './shake';

const at = (time: number, x = 0, y = 0, z = 0) => ({ x, y, z, time });

function primeWithStillFrames(
  detector: ReturnType<typeof createShakeDetector>,
  start = 0,
): number {
  detector.push(at(start));
  detector.push(at(start + 20));
  return start + 40;
}

describe('createShakeDetector', () => {
  it('ignores calm movement and a single jolt', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake);
    let t = primeWithStillFrames(detector);
    for (let i = 0; i < 20; i += 1) {
      detector.push(at((t += 25), Math.sin(i) * 0.7, 0, 9.8));
    }
    detector.push(at((t += 30), 19, 0, 0));
    expect(onShake).not.toHaveBeenCalled();
  });

  it('fires once when two strong spikes happen inside the short window', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake);
    let t = primeWithStillFrames(detector);
    detector.push(at((t += 60), 20, 0, 0));
    expect(onShake).not.toHaveBeenCalled();
    detector.push(at((t += 120), 34, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);
    detector.push(at((t += 120), 50, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it('requires the spikes to be close together in time', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake);
    let t = primeWithStillFrames(detector);
    detector.push(at((t += 60), 22, 0, 0));
    detector.push(at((t += 700), 40, 0, 0));
    expect(onShake).not.toHaveBeenCalled();
    detector.push(at((t += 100), 62, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it('enforces cooldown, then allows a later shake', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake);
    let t = primeWithStillFrames(detector);
    detector.push(at((t += 60), 20, 0, 0));
    detector.push(at((t += 120), 34, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);

    // Inside the cooldown: even two more spikes are ignored.
    detector.push(at((t += 200), 55, 0, 0));
    detector.push(at((t += 100), 76, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);

    // After the cooldown, a fresh pair triggers again.
    detector.push(at((t += 900), 96, 0, 0));
    detector.push(at((t += 110), 118, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(2);
  });

  it('relearns gravity after reset and ignores invalid samples', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake);
    let t = primeWithStillFrames(detector);
    detector.push(at((t += 60), Number.NaN, 0, 0));
    detector.push(at((t += 30), 20, 0, 0));
    detector.push(at((t += 100), 34, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);

    detector.reset();
    detector.push(at(5000, 0, 20, 0));
    detector.push(at(5020, 0, 20, 0));
    detector.push(at(5080, 0, 42, 0));
    expect(onShake).toHaveBeenCalledTimes(1);
    detector.push(at(5200, 0, 64, 0));
    expect(onShake).toHaveBeenCalledTimes(2);
  });

  it('supports custom thresholds', () => {
    const onShake = vi.fn();
    const detector = createShakeDetector(onShake, { threshold: 5, windowMs: 200 });
    detector.push(at(0));
    detector.push(at(20, 4, 0, 0));
    detector.push(at(80, 10, 0, 0));
    detector.push(at(140, 18, 0, 0));
    expect(onShake).toHaveBeenCalledTimes(1);
  });
});
