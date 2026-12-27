/**
 * Countdown timer for timed modules.
 *
 * Ticks off wall-clock timestamps rather than accumulating interval callbacks,
 * so a backgrounded tab (where browsers throttle timers to once a minute) still
 * reports the correct remaining time when it comes back to the foreground.
 */

export class Timer {
  /**
   * @param {number} durationMs
   * @param {{onTick?:(remaining:number)=>void, onExpire?:()=>void}} handlers
   */
  constructor(durationMs, { onTick, onExpire } = {}) {
    this.durationMs = durationMs;
    this.onTick = onTick;
    this.onExpire = onExpire;

    this.startedAt = null;
    this.pausedAt = null;
    this.pausedTotal = 0;
    this.expired = false;
    this.handle = null;
  }

  start(alreadyElapsedMs = 0) {
    this.startedAt = Date.now() - alreadyElapsedMs;
    this.pausedTotal = 0;
    this.pausedAt = null;
    this.expired = false;
    this.tick();
    this.handle = setInterval(() => this.tick(), 250);
    return this;
  }

  get elapsedMs() {
    if (this.startedAt === null) return 0;
    const now = this.pausedAt ?? Date.now();
    return Math.max(0, now - this.startedAt - this.pausedTotal);
  }

  get remainingMs() {
    return Math.max(0, this.durationMs - this.elapsedMs);
  }

  get isRunning() {
    return this.handle !== null && this.pausedAt === null;
  }

  pause() {
    if (this.pausedAt !== null || this.startedAt === null) return;
    this.pausedAt = Date.now();
  }

  resume() {
    if (this.pausedAt === null) return;
    this.pausedTotal += Date.now() - this.pausedAt;
    this.pausedAt = null;
    this.tick();
  }

  /** Grants extra time (used by the "add time" affordance on practice runs). */
  extend(ms) {
    this.durationMs += ms;
    this.expired = false;
    this.tick();
  }

  tick() {
    const remaining = this.remainingMs;
    if (this.onTick) this.onTick(remaining, this.durationMs);
    if (remaining <= 0 && !this.expired) {
      this.expired = true;
      this.stop();
      if (this.onExpire) this.onExpire();
    }
  }

  stop() {
    if (this.handle !== null) {
      clearInterval(this.handle);
      this.handle = null;
    }
  }
}

/**
 * The timer widget in the top bar. Mirrors the real testing app: a clock that
 * can be hidden, a progress bar, and colour shifts at the 5-minute and
 * 1-minute marks.
 */
export function createTimerDisplay() {
  const time = document.createElement('div');
  time.className = 'timer__time';
  time.textContent = '--:--';

  const fill = document.createElement('div');
  fill.className = 'timer__fill';
  fill.style.width = '100%';

  const bar = document.createElement('div');
  bar.className = 'timer__bar';
  bar.appendChild(fill);

  const root = document.createElement('div');
  root.className = 'timer';
  root.setAttribute('role', 'timer');
  root.setAttribute('aria-live', 'off');
  root.append(time, bar);

  let hidden = false;
  return {
    root,
    update(remainingMs, durationMs) {
      const total = Math.max(0, Math.round(remainingMs / 1000));
      const m = Math.floor(total / 60);
      const s = total % 60;
      time.textContent = `${m}:${String(s).padStart(2, '0')}`;
      fill.style.width = `${durationMs ? Math.max(0, (remainingMs / durationMs) * 100) : 0}%`;
      root.classList.toggle('is-crit', remainingMs <= 60_000);
      root.classList.toggle('is-warn', remainingMs > 60_000 && remainingMs <= 300_000);
      // As on the real test, the clock cannot stay hidden for the last 5 minutes.
      root.classList.toggle('is-hidden', hidden && remainingMs > 300_000);
    },
    setHidden(value) {
      hidden = value;
      root.classList.toggle('is-hidden', hidden && !root.matches('.is-warn, .is-crit'));
    },
  };
}
