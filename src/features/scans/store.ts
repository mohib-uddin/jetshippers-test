import { create } from 'zustand';

import { getIsOnline, subscribeToConnectivity } from './connectivity';
import { scanRepository } from './db';
import { createId } from './id';
import { startOfToday } from './format';
import { SyncEngine } from './sync-engine';
import { syncScan } from './sync-api';
import type { DetectedScan, ScanRecord } from './types';

interface ScanState {
  records: ScanRecord[];
  isOnline: boolean;
  isInitialized: boolean;
  /** True while a manual "sync all" / pull-to-refresh pass is running. */
  isManualSyncing: boolean;

  initialize: () => Promise<void>;
  addScan: (scan: DetectedScan, notes: string) => Promise<void>;
  retryScan: (id: string) => Promise<void>;
  syncPending: () => Promise<void>;
}

/** Derived counters for the history summary bar. */
export interface ScanSummary {
  today: number;
  pending: number;
  failed: number;
}

export function selectSummary(records: ScanRecord[]): ScanSummary {
  const todayStart = startOfToday();
  let today = 0;
  let pending = 0;
  let failed = 0;

  for (const record of records) {
    if (record.scannedAt >= todayStart) today += 1;
    if (record.syncStatus === 'pending' || record.syncStatus === 'syncing') pending += 1;
    if (record.syncStatus === 'failed') failed += 1;
  }
  return { today, pending, failed };
}

/** Count of scans that have not yet reached the server (drives the app-bar badge). */
export function selectUnsyncedCount(records: ScanRecord[]): number {
  return records.filter(
    (record) => record.syncStatus === 'pending' || record.syncStatus === 'syncing'
  ).length;
}

let unsubscribeConnectivity: (() => void) | null = null;

export const useScanStore = create<ScanState>((set, get) => {
  /**
   * Persist a record change to SQLite and mirror it into in-memory state so the
   * UI updates instantly. This is the single funnel the sync engine writes
   * through.
   */
  const patchRecord = async (
    id: string,
    patch: Partial<Pick<ScanRecord, 'syncStatus' | 'retryCount' | 'errorMessage'>>
  ): Promise<void> => {
    await scanRepository.update(id, patch);
    set((state) => ({
      records: state.records.map((record) =>
        record.id === id ? { ...record, ...patch } : record
      ),
    }));
  };

  const engine = new SyncEngine({
    syncScan,
    patchRecord,
    getRecord: (id) => get().records.find((record) => record.id === id),
    isOnline: () => get().isOnline,
  });

  return {
    records: [],
    isOnline: true,
    isInitialized: false,
    isManualSyncing: false,

    async initialize() {
      if (get().isInitialized) return;

      await scanRepository.init();
      // Any record left "syncing" from a previous app session is orphaned —
      // bring it back to pending so it gets retried.
      await scanRepository.resetStatus('syncing', 'pending');

      const [records, online] = await Promise.all([scanRepository.getAll(), getIsOnline()]);
      set({ records, isOnline: online, isInitialized: true });

      // React to connectivity changes: when the network returns, drain the queue.
      unsubscribeConnectivity?.();
      unsubscribeConnectivity = subscribeToConnectivity((nextOnline) => {
        const wasOnline = get().isOnline;
        set({ isOnline: nextOnline });
        if (nextOnline && !wasOnline) {
          void engine.enqueue(get().records);
        }
      });

      // Attempt an initial drain in case we launched online with a backlog.
      if (online) {
        void engine.enqueue(records);
      }
    },

    async addScan(scan, notes) {
      const record: ScanRecord = {
        id: createId(),
        barcodeValue: scan.barcodeValue,
        barcodeType: scan.barcodeType,
        scannedAt: scan.scannedAt,
        notes: notes.trim(),
        syncStatus: 'pending',
        retryCount: 0,
        errorMessage: null,
      };

      await scanRepository.insert(record);
      set((state) => ({ records: [record, ...state.records] }));

      // Fire-and-forget: if we are online it starts uploading immediately,
      // otherwise it stays pending until connectivity returns.
      void engine.enqueue([record]);
    },

    async retryScan(id) {
      // Reset the failed record back to a clean pending state before re-queuing.
      await patchRecord(id, { syncStatus: 'pending', retryCount: 0, errorMessage: null });
      const record = get().records.find((item) => item.id === id);
      if (record) {
        void engine.enqueue([{ ...record, syncStatus: 'pending', retryCount: 0 }]);
      }
    },

    async syncPending() {
      set({ isManualSyncing: true });
      try {
        // Refresh online status on demand (covers the manual pull-to-refresh).
        const online = await getIsOnline();
        set({ isOnline: online });
        await engine.enqueue(get().records);
      } finally {
        set({ isManualSyncing: false });
      }
    },
  };
});
