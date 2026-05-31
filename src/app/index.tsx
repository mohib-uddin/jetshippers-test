import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScanResultSheet } from '@/components/scanner/scan-result-sheet';
import { ThemedText } from '@/components/themed-text';
import { showToast } from '@/components/ui/toast';
import { Spacing } from '@/constants/theme';
import { selectUnsyncedCount, useScanStore } from '@/features/scans/store';
import type { DetectedScan } from '@/features/scans/types';

/** Formats supported per the task spec, plus a few common warehouse extras. */
const BARCODE_TYPES = ['qr', 'code128', 'ean13', 'ean8', 'upc_a', 'code39'] as const;

/** Window in which an identical barcode is treated as a duplicate. */
const DUPLICATE_WINDOW_MS = 5000;

export default function ScannerScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();

  const addScan = useScanStore((state) => state.addScan);
  const isOnline = useScanStore((state) => state.isOnline);
  const unsyncedCount = useScanStore((state) => selectUnsyncedCount(state.records));

  // The scan currently shown in the bottom sheet (null = scanner is live).
  const [activeScan, setActiveScan] = useState<DetectedScan | null>(null);
  const lastScanRef = useRef<{ value: string; at: number } | null>(null);
  const lastDuplicateToastRef = useRef(0);

  const handleBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      // Ignore additional frames while the sheet is open.
      if (activeScan) return;

      const now = Date.now();
      const value = result.data;
      const last = lastScanRef.current;

      // Duplicate prevention: same value within 5s -> warn, don't reopen.
      if (last && last.value === value && now - last.at < DUPLICATE_WINDOW_MS) {
        last.at = now;
        if (now - lastDuplicateToastRef.current > 1500) {
          lastDuplicateToastRef.current = now;
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          showToast('Duplicate scan ignored', 'warning');
        }
        return;
      }

      lastScanRef.current = { value, at: now };
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setActiveScan({ barcodeValue: value, barcodeType: result.type, scannedAt: now });
    },
    [activeScan]
  );

  const handleConfirm = useCallback(
    (notes: string) => {
      if (!activeScan) return;
      void addScan(activeScan, notes);
      setActiveScan(null);
    },
    [activeScan, addScan]
  );

  const handleRescan = useCallback(() => {
    setActiveScan(null);
  }, []);

  // Permission gates -------------------------------------------------------
  if (!permission) {
    return <Centered>Preparing camera…</Centered>;
  }

  if (!permission.granted) {
    return (
      <Centered>
        <ThemedText type="subtitle" style={styles.permTitle}>
          Camera access needed
        </ThemedText>
        <ThemedText type="small" style={styles.permBody}>
          JetShippers needs the camera to scan package barcodes.
        </ThemedText>
        <Pressable
          style={({ pressed }) => [styles.permButton, pressed && styles.pressed]}
          onPress={requestPermission}>
          <ThemedText type="smallBold" style={styles.permButtonLabel}>
            Grant camera permission
          </ThemedText>
        </Pressable>
      </Centered>
    );
  }

  // Live scanner -----------------------------------------------------------
  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        // Pause detection while the result sheet is open.
        onBarcodeScanned={activeScan ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
      />

      {/* App bar with the unsynced badge + connectivity pill. */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.headerRow}>
          <ThemedText type="smallBold" style={styles.headerTitle}>
            Scanner
          </ThemedText>
          <View style={styles.headerBadges}>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: isOnline ? 'rgba(22,163,74,0.9)' : 'rgba(220,38,38,0.9)' },
              ]}>
              <ThemedText type="smallBold" style={styles.pillLabel}>
                {isOnline ? 'Online' : 'Offline'}
              </ThemedText>
            </View>
            {unsyncedCount > 0 ? (
              <View style={styles.unsyncedBadge}>
                <ThemedText type="smallBold" style={styles.pillLabel}>
                  {unsyncedCount} unsynced
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Centered scan framing guide. */}
      <View style={styles.reticleWrap} pointerEvents="none">
        <View style={styles.reticle} />
        <ThemedText type="small" style={styles.reticleHint}>
          Point at a QR, Code 128 or EAN-13 barcode
        </ThemedText>
      </View>

      <ScanResultSheet scan={activeScan} onConfirm={handleConfirm} onRescan={handleRescan} />
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.centered}>
      {typeof children === 'string' ? <ThemedText type="small">{children}</ThemedText> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  headerBadges: {
    flexDirection: 'row',
    gap: Spacing.one,
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 999,
  },
  unsyncedBadge: {
    backgroundColor: 'rgba(217,119,6,0.95)',
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillLabel: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  reticleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  reticle: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
    borderRadius: Spacing.four,
  },
  reticleHint: {
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
  permTitle: {
    textAlign: 'center',
  },
  permBody: {
    textAlign: 'center',
  },
  permButton: {
    marginTop: Spacing.three,
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  permButtonLabel: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
