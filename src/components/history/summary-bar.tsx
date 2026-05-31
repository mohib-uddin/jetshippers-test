import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import type { ScanSummary } from '@/features/scans/store';

interface SummaryBarProps {
  summary: ScanSummary;
}

/** Top-of-history overview: scans today, pending count, failed count. */
export function SummaryBar({ summary }: SummaryBarProps) {
  return (
    <ThemedView type="backgroundElement" style={styles.container}>
      <Stat label="Today" value={summary.today} color="#2563EB" />
      <Divider />
      <Stat label="Pending" value={summary.pending} color="#D97706" />
      <Divider />
      <Stat label="Failed" value={summary.failed} color="#DC2626" />
    </ThemedView>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="subtitle" style={[styles.value, { color }]}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontSize: 26,
    lineHeight: 30,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: 'rgba(128,128,128,0.3)',
  },
});
