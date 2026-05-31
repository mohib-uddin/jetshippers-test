import * as SQLite from 'expo-sqlite';

import type { ScanRecord, SyncStatus } from './types';

const DATABASE_NAME = 'jetshippers.db';

/**
 * Single shared connection. We open the database lazily and cache the promise
 * so every caller (UI, sync engine, connectivity listener) shares one handle.
 */
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  // WAL mode keeps reads fast while a write (sync status update) is in flight.
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY NOT NULL,
      barcodeValue TEXT NOT NULL,
      barcodeType TEXT NOT NULL,
      scannedAt INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      syncStatus TEXT NOT NULL DEFAULT 'pending',
      retryCount INTEGER NOT NULL DEFAULT 0,
      errorMessage TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_scans_scannedAt ON scans (scannedAt DESC);
  `);
  return db;
}

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openDatabase();
  }
  return dbPromise;
}

/** Row shape coming back from SQLite (errorMessage may be null). */
type ScanRow = ScanRecord;

export const scanRepository = {
  /** Ensures the table exists. Safe to call multiple times. */
  async init(): Promise<void> {
    await getDb();
  },

  async insert(record: ScanRecord): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO scans
        (id, barcodeValue, barcodeType, scannedAt, notes, syncStatus, retryCount, errorMessage)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.barcodeValue,
        record.barcodeType,
        record.scannedAt,
        record.notes,
        record.syncStatus,
        record.retryCount,
        record.errorMessage,
      ]
    );
  },

  async getAll(): Promise<ScanRecord[]> {
    const db = await getDb();
    return db.getAllAsync<ScanRow>('SELECT * FROM scans ORDER BY scannedAt DESC');
  },

  /** Applies a partial update and persists it immediately. */
  async update(
    id: string,
    patch: Partial<Pick<ScanRecord, 'syncStatus' | 'retryCount' | 'errorMessage' | 'notes'>>
  ): Promise<void> {
    const db = await getDb();
    const fields = Object.keys(patch) as (keyof typeof patch)[];
    if (fields.length === 0) return;

    const assignments = fields.map((field) => `${field} = ?`).join(', ');
    const values = fields.map((field) => patch[field] ?? null);
    await db.runAsync(`UPDATE scans SET ${assignments} WHERE id = ?`, [...values, id]);
  },

  /** Resets the given status across many rows (used when re-queuing on reconnect). */
  async resetStatus(from: SyncStatus, to: SyncStatus): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE scans SET syncStatus = ? WHERE syncStatus = ?', [to, from]);
  },
};
