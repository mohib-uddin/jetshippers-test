import type { ScanRecord } from './types';

/** Maximum number of retries after the initial attempt before giving up. */
export const MAX_RETRIES = 3;

/**
 * Exponential backoff before retry N: 2^N seconds.
 *   retry 1 -> 2s, retry 2 -> 4s, retry 3 -> 8s.
 */
export function backoffDelayMs(retryNumber: number): number {
  return 2 ** retryNumber * 1000;
}

export interface SyncEngineDeps {
  /** Uploads one record. Resolves true on success, false on failure. */
  syncScan: (record: ScanRecord) => Promise<boolean>;
  /** Persists a status/retry change and notifies the UI. */
  patchRecord: (
    id: string,
    patch: Partial<Pick<ScanRecord, 'syncStatus' | 'retryCount' | 'errorMessage'>>
  ) => Promise<void>;
  /** Returns the latest snapshot of a record (so we read fresh notes etc.). */
  getRecord: (id: string) => ScanRecord | undefined;
  /** Whether the device currently has a usable connection. */
  isOnline: () => boolean;
  /** Optional pluggable timer (handy for tests). */
  delay?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Hand-rolled offline sync queue.
 *
 * Responsibilities:
 *  - Track which records are already being processed so we never sync the same
 *    record twice concurrently.
 *  - Drive each record through: syncing -> (retry with backoff)* -> synced|failed.
 *  - Pause gracefully (leave the record pending) the instant we detect we are
 *    offline, so the next reconnect can pick it back up.
 *
 * No third-party sync/queue library is used — this is the pattern under test.
 */
export class SyncEngine {
  private readonly inFlight = new Set<string>();

  constructor(private readonly deps: SyncEngineDeps) {}

  /** True while at least one record is actively syncing. */
  get isBusy(): boolean {
    return this.inFlight.size > 0;
  }

  /**
   * Kicks off syncing for every supplied record that is eligible (pending or a
   * manually retried failure) and not already in flight. Returns once all of
   * the started uploads have settled.
   */
  async enqueue(records: ScanRecord[]): Promise<void> {
    if (!this.deps.isOnline()) return;

    const eligible = records.filter(
      (record) => record.syncStatus === 'pending' && !this.inFlight.has(record.id)
    );

    await Promise.all(eligible.map((record) => this.process(record.id)));
  }

  private sleep(ms: number): Promise<void> {
    return (this.deps.delay ?? wait)(ms);
  }

  /** Runs the full attempt + retry-with-backoff lifecycle for one record. */
  private async process(id: string): Promise<void> {
    if (this.inFlight.has(id)) return;
    this.inFlight.add(id);

    try {
      // retryCount tracks retries already performed for this record.
      let retryCount = this.deps.getRecord(id)?.retryCount ?? 0;

      // eslint-disable-next-line no-constant-condition
      while (true) {
        // Bail out cleanly if connectivity dropped mid-flight.
        if (!this.deps.isOnline()) {
          await this.deps.patchRecord(id, { syncStatus: 'pending' });
          return;
        }

        await this.deps.patchRecord(id, { syncStatus: 'syncing' });

        const record = this.deps.getRecord(id);
        if (!record) return; // deleted out from under us

        const success = await this.deps.syncScan(record);
        if (success) {
          await this.deps.patchRecord(id, { syncStatus: 'synced', errorMessage: null });
          return;
        }

        // The attempt failed. Decide whether we can still retry.
        if (retryCount >= MAX_RETRIES) {
          await this.deps.patchRecord(id, {
            syncStatus: 'failed',
            retryCount,
            errorMessage: `Sync failed after ${MAX_RETRIES} retries`,
          });
          return;
        }

        retryCount += 1;
        await this.deps.patchRecord(id, {
          syncStatus: 'pending',
          retryCount,
          errorMessage: `Attempt failed — retry ${retryCount}/${MAX_RETRIES}`,
        });

        await this.sleep(backoffDelayMs(retryCount));
      }
    } finally {
      this.inFlight.delete(id);
    }
  }
}
