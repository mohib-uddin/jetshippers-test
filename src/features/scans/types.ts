/**
 * Domain model for a single barcode scan and its journey through the offline
 * sync queue. Every field listed in the task spec is persisted to SQLite.
 */

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface ScanRecord {
  /** Locally generated unique id (also the SQLite primary key). */
  id: string;
  /** Raw decoded string from the barcode. */
  barcodeValue: string;
  /** Raw scanner type, e.g. "qr", "code128", "ean13". */
  barcodeType: string;
  /** Epoch milliseconds the scan was confirmed by the user. */
  scannedAt: number;
  /** Optional warehouse note attached at confirm time. */
  notes: string;
  /** Where this record currently sits in the sync lifecycle. */
  syncStatus: SyncStatus;
  /** Number of retries already attempted (0 means only the first try happened). */
  retryCount: number;
  /** Human readable reason for the last failure, if any. */
  errorMessage: string | null;
}

/** Shape used by the scanner UI before a record is persisted. */
export interface DetectedScan {
  barcodeValue: string;
  barcodeType: string;
  scannedAt: number;
}
