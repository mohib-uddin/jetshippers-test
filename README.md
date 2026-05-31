# JetShippers — Offline-First Barcode Scanner

A warehouse scanner built with **Expo / React Native** that captures every scan
**with or without internet** and guarantees every scan eventually reaches the
server. Built for the JetShippers pilot task (implemented in Expo per request,
not Flutter).

> Warehouses have flaky WiFi. A scan must never be lost just because the network
> dropped. This app saves locally first, then syncs in the background with a
> hand-written retry queue.

---

## Features

**Scanner screen**
- Live camera scanning with `expo-camera` (QR Code, Code 128, EAN-13, plus EAN-8 / UPC-A / Code 39).
- Bottom sheet on every successful scan showing barcode value, type, timestamp, a notes field, plus **Confirm** and **Rescan** buttons.
- **Haptic feedback** on each successful scan.
- **Duplicate prevention**: scanning the same barcode again within 5 seconds shows a warning toast instead of reopening the sheet.
- Live **Online / Offline** pill and an **unsynced-count badge** in the app bar.

**History screen**
- All confirmed scans in reverse chronological order.
- Per-record status: ⏱ Pending · ⟳ Syncing (spinner) · ✓ Synced (green) · ✗ Failed (red).
- **Pull to refresh** triggers a manual sync of all pending records.
- **Swipe left** on a failed scan to reveal a **Retry** button.
- **Summary bar**: scans today, pending count, failed count.

---

## Packages used

| Package | Why |
| --- | --- |
| `expo-camera` | First-party camera + barcode detection; the Expo equivalent of `mobile_scanner`, supports QR / Code 128 / EAN-13 out of the box. |
| `expo-sqlite` | A real on-device SQL database (the RN equivalent of Hive/Isar) — used so scans survive app restarts; **not** key-value storage. |
| `expo-network` | First-party connectivity detection with an event listener, so we can auto-sync the instant the network returns. |
| `expo-haptics` | Provides the tactile confirmation on every successful scan. |
| `zustand` | Tiny, predictable state container — a single store wires the DB, the sync engine, and the UI together (chosen as the RN counterpart to Provider/Bloc). |
| `react-native-gesture-handler` | Powers `ReanimatedSwipeable` for the swipe-to-retry gesture on failed items. |
| `react-native-reanimated` | Drives the bottom-sheet slide-in and toast animations at 60 fps. |
| `@expo/vector-icons` | Crisp, cross-platform status icons (clock / check / X / retry). |
| `expo-router` | File-based navigation with native bottom tabs. |

The **sync queue and retry logic are written from scratch** — no pre-built sync
package is used.

---

## How sync works (plain English)

1. **Every scan is saved locally first.** The moment you press *Confirm*, the
   scan is written to the SQLite database with a status of `pending`. Nothing is
   lost even if the app is killed or the phone is offline.

2. **If you're online, it uploads right away.** The scan is handed to our sync
   engine, which marks it `syncing` and calls the (simulated) upload endpoint.
   On success it becomes `synced`.

3. **If you're offline, it just waits.** The scan stays `pending` and the app
   bar shows how many scans are waiting. No upload is attempted while there's no
   connection.

4. **When the network comes back, syncing starts automatically.** The app listens
   for connectivity changes. The instant WiFi returns, the engine walks through
   every pending scan and uploads them — **no button press needed**.

5. **Failed uploads retry with exponential backoff.** The simulated endpoint
   fails ~20% of the time. When an upload fails, the engine waits and tries again:

   | Attempt | Wait before retry |
   | --- | --- |
   | 1st retry | 2 seconds |
   | 2nd retry | 4 seconds |
   | 3rd retry | 8 seconds |

   After the 3rd retry still fails, the scan is marked `failed` and the engine
   stops. You can then **swipe left → Retry** to give it a fresh set of attempts.

6. **The queue never double-processes a scan.** The engine tracks which scans are
   in flight, so pull-to-refresh, auto-sync on reconnect, and a fresh scan can
   all run together without uploading the same record twice.

The whole pipeline is:

```
scan → save (pending) → [online?] → syncing → success → synced
                                             ↘ fail → wait 2s/4s/8s → retry
                                                              ↘ give up → failed → (manual retry)
```

### Where the logic lives

```
src/features/scans/
  types.ts          ScanRecord model + sync status
  db.ts             SQLite connection + repository (insert / update / query)
  sync-api.ts       The simulated 1s, 80%-success upload endpoint
  sync-engine.ts    Hand-written queue + exponential-backoff retry loop
  connectivity.ts   Online detection + reconnect listener (expo-network)
  store.ts          Zustand store wiring DB + engine + connectivity together
  format.ts         Time / barcode-type formatting helpers
src/components/scanner/   Bottom sheet + scanner UI
src/components/history/   List item, status badge, summary bar
src/app/                  index.tsx (Scanner) + history.tsx (History) + tabs
```

---

## Running locally

This app uses native modules (camera, SQLite), so it needs a **development build**
— it does not run in the standard Expo Go sandbox.

```bash
npm install

# Build & run on a connected Android device / emulator
npx expo run:android

# Or create an installable APK with EAS
npx eas build -p android --profile preview
```

The camera permission prompt appears on first launch. To test offline behaviour:
turn off WiFi/data, scan and confirm several barcodes (the app-bar badge counts
up), then turn the network back on and watch them sync on their own.

---

## What I skipped (and would add with one more hour)

- **Unit tests for the sync engine.** It's deliberately written as a dependency-injected
  class (`SyncEngine` takes `syncScan`, `isOnline`, timers, etc.), so it's trivial
  to test the backoff timing with a fake clock — I just didn't have time to add the suite.
- **Bounded parallelism.** Pending scans currently sync concurrently; a real
  deployment would cap concurrency (e.g. 3 at a time) to avoid hammering the API.
- **Background sync.** Sync runs while the app is foregrounded. I'd wire up
  `expo-task-manager` / `expo-background-task` so the queue drains even when the
  app is backgrounded.
- **A polished bottom sheet library.** I built a lightweight sheet on top of the
  native `Modal` to keep the dependency surface small and crash-free on this
  bleeding-edge SDK; `@gorhom/bottom-sheet` would add snap points and nicer drag.
- **Editing / deleting scans** and richer error surfacing (e.g. tapping a failed
  item to see the exact error message).

---

Built for the APPIVEX × JetShippers pilot.
