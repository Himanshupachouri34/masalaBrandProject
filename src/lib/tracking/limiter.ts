/**
 * Slows down repeated wrong guesses on the tracking page (task 5.3), so
 * nobody can try order numbers and phones until one matches.
 *
 * Each failed lookup counts against the visitor's address and against the
 * order number tried. Every failure adds a short wait before the answer,
 * and after `maxFailures` in `windowMs` that key is refused until the
 * window passes. Kept in memory, which is enough for the local build; a
 * live site with more than one server needs a shared store.
 */
export interface LimiterOptions {
  maxFailures?: number;
  windowMs?: number;
  /** Extra wait per recent failure, capped at maxDelayMs. */
  delayPerFailureMs?: number;
  maxDelayMs?: number;
  now?: () => number;
}

export interface LimitCheck {
  allowed: boolean;
  /** How long to wait before answering. */
  delayMs: number;
  /** When refused, how long until the visitor can try again. */
  retryAfterMs: number;
}

export class AttemptLimiter {
  private readonly failures = new Map<string, number[]>();
  private readonly maxFailures: number;
  private readonly windowMs: number;
  private readonly delayPerFailureMs: number;
  private readonly maxDelayMs: number;
  private readonly now: () => number;

  constructor(options: LimiterOptions = {}) {
    this.maxFailures = options.maxFailures ?? 5;
    this.windowMs = options.windowMs ?? 15 * 60_000;
    this.delayPerFailureMs = options.delayPerFailureMs ?? 400;
    this.maxDelayMs = options.maxDelayMs ?? 2_000;
    this.now = options.now ?? Date.now;
  }

  private recent(key: string): number[] {
    const cutoff = this.now() - this.windowMs;
    const kept = (this.failures.get(key) ?? []).filter((at) => at > cutoff);
    if (kept.length) this.failures.set(key, kept);
    else this.failures.delete(key);
    return kept;
  }

  check(keys: string[]): LimitCheck {
    let worst = 0;
    let retryAfterMs = 0;
    for (const key of keys) {
      const recent = this.recent(key);
      worst = Math.max(worst, recent.length);
      if (recent.length >= this.maxFailures) {
        const oldestThatCounts = recent[recent.length - this.maxFailures];
        retryAfterMs = Math.max(retryAfterMs, oldestThatCounts + this.windowMs - this.now());
      }
    }
    return {
      allowed: worst < this.maxFailures,
      delayMs: Math.min(worst * this.delayPerFailureMs, this.maxDelayMs),
      retryAfterMs,
    };
  }

  fail(keys: string[]): void {
    const at = this.now();
    for (const key of keys) {
      this.failures.set(key, [...this.recent(key), at]);
    }
  }
}
