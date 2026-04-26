type HapticPattern = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'selection';

const patterns: Record<HapticPattern, number | number[]> = {
  light: 10,
  medium: 25,
  heavy: 50,
  success: [10, 50, 20],
  error: [50, 30, 50, 30, 50],
  selection: 15,
};

export function haptic(pattern: HapticPattern = 'medium'): void {
  try { navigator.vibrate?.(patterns[pattern]); } catch {}
}
