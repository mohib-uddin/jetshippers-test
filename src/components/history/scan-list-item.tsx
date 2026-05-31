import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { SyncStatusBadge } from '@/components/history/sync-status-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { barcodeTypeLabel, formatScanTime } from '@/features/scans/format';
import type { ScanRecord } from '@/features/scans/types';

interface ScanListItemProps {
  record: ScanRecord;
  onRetry: (id: string) => void;
}

function ScanListItemComponent({ record, onRetry }: ScanListItemProps) {
  const theme = useTheme();
  const canRetry = record.syncStatus === 'failed';

  const renderRightActions = useCallback(
    (
      _progress: unknown,
      _translation: unknown,
      swipeable: SwipeableMethods
    ) => (
      <Pressable
        style={({ pressed }) => [styles.retryAction, pressed && styles.pressed]}
        onPress={() => {
          swipeable.close();
          onRetry(record.id);
        }}>
        <Ionicons name="refresh" size={20} color="#FFFFFF" />
        <ThemedText type="smallBold" style={styles.retryLabel}>
          Retry
        </ThemedText>
      </Pressable>
    ),
    [onRetry, record.id]
  );

  const row = (
    <ThemedView style={styles.row}>
      <View style={styles.info}>
        <ThemedText type="code" style={styles.value} numberOfLines={1}>
          {record.barcodeValue}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {barcodeTypeLabel(record.barcodeType)} · {formatScanTime(record.scannedAt)}
        </ThemedText>
        {record.notes ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            “{record.notes}”
          </ThemedText>
        ) : null}
      </View>
      <SyncStatusBadge status={record.syncStatus} />
    </ThemedView>
  );

  if (!canRetry) {
    return <View style={[styles.itemWrap, { borderBottomColor: theme.backgroundElement }]}>{row}</View>;
  }

  return (
    <View style={[styles.itemWrap, { borderBottomColor: theme.backgroundElement }]}>
      <ReanimatedSwipeable
        friction={2}
        rightThreshold={40}
        overshootRight={false}
        renderRightActions={renderRightActions}>
        {row}
      </ReanimatedSwipeable>
    </View>
  );
}

export const ScanListItem = memo(ScanListItemComponent);

const styles = StyleSheet.create({
  itemWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  value: {
    fontSize: 14,
  },
  retryAction: {
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
    gap: 2,
  },
  retryLabel: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  pressed: {
    opacity: 0.8,
  },
});
