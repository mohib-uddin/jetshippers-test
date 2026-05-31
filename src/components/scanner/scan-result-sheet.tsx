import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { barcodeTypeLabel, formatScanTime } from '@/features/scans/format';
import type { DetectedScan } from '@/features/scans/types';

interface ScanResultSheetProps {
  scan: DetectedScan | null;
  onConfirm: (notes: string) => void;
  onRescan: () => void;
}

export function ScanResultSheet({ scan, onConfirm, onRescan }: ScanResultSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState('');

  // Reset the note input each time a new scan opens the sheet.
  useEffect(() => {
    if (scan) setNotes('');
  }, [scan]);

  const visible = scan !== null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRescan}>
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropTouchable}
          accessibilityLabel="Dismiss and rescan"
          onPress={onRescan}
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {scan ? (
            <Animated.View
              entering={SlideInDown.springify().damping(20)}
              style={[
                styles.sheet,
                { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.four },
              ]}>
              <View style={styles.handle} />

              <ThemedText type="subtitle" style={styles.heading}>
                Scan captured
              </ThemedText>

              <DetailRow theme={theme} label="Barcode value" value={scan.barcodeValue} mono />
              <DetailRow theme={theme} label="Type" value={barcodeTypeLabel(scan.barcodeType)} />
              <DetailRow theme={theme} label="Timestamp" value={formatScanTime(scan.scannedAt)} />

              <View style={styles.field}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  Notes
                </ThemedText>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Add a warehouse note (optional)"
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  style={[
                    styles.input,
                    { backgroundColor: theme.backgroundElement, color: theme.text },
                  ]}
                />
              </View>

              <View style={styles.actions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.button,
                    styles.secondaryButton,
                    { backgroundColor: theme.backgroundElement },
                    pressed && styles.pressed,
                  ]}
                  onPress={onRescan}>
                  <ThemedText type="smallBold">Rescan</ThemedText>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.button,
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => onConfirm(notes)}>
                  <ThemedText type="smallBold" style={styles.primaryLabel}>
                    Confirm
                  </ThemedText>
                </Pressable>
              </View>
            </Animated.View>
          ) : null}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function DetailRow({
  theme,
  label,
  value,
  mono,
}: {
  theme: ReturnType<typeof useTheme>;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.backgroundElement }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type={mono ? 'code' : 'small'} style={styles.detailValue} selectable>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  backdropTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
    marginBottom: Spacing.two,
  },
  heading: {
    fontSize: 24,
    lineHeight: 30,
    marginBottom: Spacing.one,
  },
  detailRow: {
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  detailValue: {
    fontSize: 15,
  },
  field: {
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  input: {
    minHeight: 64,
    borderRadius: Spacing.two,
    padding: Spacing.three,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  button: {
    flex: 1,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {},
  primaryButton: {
    backgroundColor: '#208AEF',
  },
  primaryLabel: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
