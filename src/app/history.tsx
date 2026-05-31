import { useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScanListItem } from '@/components/history/scan-list-item';
import { SummaryBar } from '@/components/history/summary-bar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selectSummary, useScanStore } from '@/features/scans/store';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const records = useScanStore((state) => state.records);
  const isManualSyncing = useScanStore((state) => state.isManualSyncing);
  const isOnline = useScanStore((state) => state.isOnline);
  const syncPending = useScanStore((state) => state.syncPending);
  const retryScan = useScanStore((state) => state.retryScan);

  const summary = useMemo(() => selectSummary(records), [records]);

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ScanListItem record={item} onRetry={retryScan} />}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isManualSyncing}
            onRefresh={syncPending}
            tintColor={theme.text}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <ThemedText type="subtitle">Scan history</ThemedText>
              <View
                style={[
                  styles.connectivity,
                  { backgroundColor: isOnline ? '#16A34A' : '#DC2626' },
                ]}>
                <ThemedText type="smallBold" style={styles.connectivityLabel}>
                  {isOnline ? 'Online' : 'Offline'}
                </ThemedText>
              </View>
            </View>
            <SummaryBar summary={summary} />
            {summary.failed > 0 ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.swipeHint}>
                Swipe left on a failed scan to retry it.
              </ThemedText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
              No scans yet. Head to the Scanner tab to capture your first package.
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  connectivity: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 999,
  },
  connectivityLabel: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  swipeHint: {
    paddingHorizontal: Spacing.one,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.six,
  },
  emptyText: {
    textAlign: 'center',
  },
});
