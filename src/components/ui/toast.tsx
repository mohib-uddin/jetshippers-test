import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';

type ToastVariant = 'info' | 'warning' | 'error' | 'success';

interface ToastState {
  message: string | null;
  variant: ToastVariant;
  /** Bumped on every show() so re-showing the same message restarts the timer. */
  token: number;
  show: (message: string, variant?: ToastVariant) => void;
  hide: () => void;
}

const useToastStore = create<ToastState>((set) => ({
  message: null,
  variant: 'info',
  token: 0,
  show: (message, variant = 'info') =>
    set((state) => ({ message, variant, token: state.token + 1 })),
  hide: () => set({ message: null }),
}));

/** Imperative helper usable from anywhere (no hook required). */
export function showToast(message: string, variant?: ToastVariant): void {
  useToastStore.getState().show(message, variant);
}

const VARIANT_COLORS: Record<ToastVariant, string> = {
  info: '#2563EB',
  warning: '#D97706',
  error: '#DC2626',
  success: '#16A34A',
};

const AUTO_DISMISS_MS = 2500;

/** Mount once near the root. Renders the active toast above all content. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const { message, variant, token, hide } = useToastStore();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [message, token, hide]);

  if (!message) return null;

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(18)}
      exiting={FadeOutUp}
      pointerEvents="none"
      style={[styles.container, { top: insets.top + Spacing.two }]}>
      <Animated.View style={[styles.toast, { backgroundColor: VARIANT_COLORS[variant] }]}>
        <ThemedText type="smallBold" style={styles.text} numberOfLines={2}>
          {message}
        </ThemedText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    zIndex: 1000,
  },
  toast: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Spacing.three,
    maxWidth: 480,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: {
    color: '#FFFFFF',
    textAlign: 'center',
  },
});
