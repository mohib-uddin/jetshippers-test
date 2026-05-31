import type { ScanRecord } from './types';

/**
 * Simulated upload endpoint. Mirrors the reference implementation from the task:
 * a 1 second round trip with an ~80% success rate. In the real JetShippers app
 * this would be an authenticated POST to the warehouse ingest API.
 */
export async function syncScan(_record: ScanRecord): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const success = Math.random() > 0.2; // 80% success — 20% failure
  return success;
}
