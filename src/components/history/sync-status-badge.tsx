import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { SyncStatus } from '@/features/scans/types';

const STATUS_CONFIG: Record<
  SyncStatus,
  { label: string; color: string; icon?: keyof typeof Ionicons.glyphMap }
> = {
  pending: { label: 'Pending', color: '#D97706', icon: 'time-outline' },
  syncing: { label: 'Syncing', color: '#2563EB' },
  synced: { label: 'Synced', color: '#16A34A', icon: 'checkmark-circle' },
  failed: { label: 'Failed', color: '#DC2626', icon: 'close-circle' },
};

interface SyncStatusBadgeProps {
  status: SyncStatus;
}

/** Renders the per-record status indicator: clock / spinner / check / X. */
export function SyncStatusBadge({ status }: SyncStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <View style={styles.container}>
      {status === 'syncing' ? (
        <ActivityIndicator size="small" color={config.color} />
      ) : (
        <Ionicons name={config.icon} size={18} color={config.color} />
      )}
      <ThemedText type="smallBold" style={[styles.label, { color: config.color }]}>
        {config.label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minWidth: 84,
    justifyContent: 'flex-end',
  },
  label: {
    fontSize: 13,
  },
});
