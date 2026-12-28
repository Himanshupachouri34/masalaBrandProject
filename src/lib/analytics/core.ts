import type { AnalyticsIds } from "./config";
import { validateEvent, type EventName, type EventProps, type TrackedEvent } from "./events";

/**
 * The one place events go through (task 10.1), shared by browser and server.
 *
 * A provider sends events to one outside service. It only runs when its ID
 * is set. With no ID set, nothing is sent anywhere and every event prints
 * to the local debug log (the browser console, or the terminal running the
 * site). Tracking never throws: a broken event is dropped with a warning,
 * and a failing provider can't break the shop.
 */
export interface AnalyticsProvider {
  /** Which ID turns it on. */
  idKey: keyof AnalyticsIds;
  /** Short name for the debug log, e.g. "meta-pixel". */
  name: string;
  /** Which sides it runs on. Browser pixels are "client"; Conversions API style senders are "server". */
  runsOn: ReadonlyArray<"client" | "server">;
  send(event: TrackedEvent, ids: AnalyticsIds): void | Promise<void>;
}

export interface DebugLog {
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
}

export interface TrackerOptions {
  source: "client" | "server";
  ids: () => AnalyticsIds;
  /** Task 10.2 adds the Meta pixel and Google Analytics here. Empty for now. */
  providers: readonly AnalyticsProvider[];
  log?: DebugLog;
  now?: () => Date;
}

export const LOG_PREFIX = "[analytics]";

export type TrackOutcome =
  | { status: "dropped"; reason: string }
  | { status: "logged"; event: TrackedEvent }
  | { status: "sent"; event: TrackedEvent; providers: string[] };

export function createTracker(options: TrackerOptions) {
  const log = options.log ?? console;
  const now = options.now ?? (() => new Date());
  let warnedMissingProvider = false;

  return function track<N extends EventName>(name: N, props: EventProps<N>): TrackOutcome {
    const checked = validateEvent(name, props);
    if (!checked.ok) {
      log.warn(`${LOG_PREFIX} dropped ${String(name)}: ${checked.reason}`);
      return { status: "dropped", reason: checked.reason };
    }
    const event: TrackedEvent = { name, props: checked.props, source: options.source, at: now().toISOString() };

    const ids = options.ids();
    const active = options.providers.filter((p) => p.runsOn.includes(options.source) && ids[p.idKey] !== "");
    if (active.length === 0) {
      if (!warnedMissingProvider && Object.values(ids).some((id) => id !== "")) {
        warnedMissingProvider = true;
        log.warn(`${LOG_PREFIX} an analytics ID is set but no provider for it is built yet (task 10.2); nothing is sent`);
      }
      log.info(`${LOG_PREFIX} ${name}`, event);
      return { status: "logged", event };
    }

    for (const provider of active) {
      try {
        const pending = provider.send(event, ids);
        if (pending && typeof pending.then === "function") {
          pending.then(undefined, (error: unknown) =>
            log.warn(`${LOG_PREFIX} ${provider.name} failed to send ${name}`, error),
          );
        }
      } catch (error) {
        log.warn(`${LOG_PREFIX} ${provider.name} failed to send ${name}`, error);
      }
    }
    return { status: "sent", event, providers: active.map((p) => p.name) };
  };
}

/**
 * Keeps a view event from firing twice for one page view, for example when
 * React runs an effect twice in development. Same event and same fields
 * within the window counts as the same view.
 */
export function createViewDeduper(windowMs = 1000, now: () => number = () => Date.now()) {
  const seen = new Map<string, number>();
  return function isRepeat(key: string): boolean {
    const t = now();
    for (const [k, at] of seen) if (t - at > windowMs) seen.delete(k);
    if (seen.has(key)) return true;
    seen.set(key, t);
    return false;
  };
}
