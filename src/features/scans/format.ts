/** Pure presentation helpers shared across the scanner and history screens. */

const BARCODE_TYPE_LABELS: Record<string, string> = {
  qr: 'QR Code',
  code128: 'Code 128',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  upc_a: 'UPC-A',
  upc_e: 'UPC-E',
  code39: 'Code 39',
  code93: 'Code 93',
  pdf417: 'PDF417',
  aztec: 'Aztec',
  datamatrix: 'Data Matrix',
  itf14: 'ITF-14',
  codabar: 'Codabar',
};

/** Maps a raw scanner type to a friendly label shown in the UI. */
export function barcodeTypeLabel(rawType: string): string {
  return BARCODE_TYPE_LABELS[rawType] ?? rawType.toUpperCase();
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Formats an epoch timestamp as e.g. "Today 14:32" / "Yesterday 09:10". */
export function formatScanTime(epochMs: number, now: Date = new Date()): string {
  const date = new Date(epochMs);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return `Today ${time}`;
  if (isSameDay(date, yesterday)) return `Yesterday ${time}`;

  const month = date.toLocaleString('en-US', { month: 'short' });
  return `${month} ${date.getDate()} ${time}`;
}

/** Returns the start-of-today epoch, used for the "scans today" summary. */
export function startOfToday(now: Date = new Date()): number {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
}
