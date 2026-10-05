import { useColorScheme } from 'nativewind';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type GestureResponderEvent, type NativeSyntheticEvent, Pressable as NativePressable, type PressableProps, type StyleProp, type TargetedEvent, type ViewStyle } from 'react-native';

/** The accent ring for keyboard focus, from global.css (--color-accent), light and dark. */
const FOCUS_RING = { light: 'rgb(151, 78, 44)', dark: 'rgb(225, 139, 91)' } as const;

/** Whether the person has asked their device to reduce motion. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => active && setReduced(value)).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

type Props = PressableProps & { className?: string; style?: StyleProp<ViewStyle> };

/**
 * Wearence's Pressable: a drop-in for React Native's, with the same subtle feedback on every
 * button and link (docs/quality-safety-accessibility.md):
 * - pressed: dimmed slightly, and a touch smaller unless reduced motion is on;
 * - hovered (web and pointer devices): dimmed a little less;
 * - keyboard focus: a copper ring outside the control. Taps and clicks do not show it.
 * Opacity and the ring leave the control's own colours, and so their contrast, unchanged.
 */
export function Pressable({ style, disabled, onPressIn, onPressOut, onHoverIn, onHoverOut, onFocus, onBlur, ...props }: Props) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const pointer = useRef(false);
  const reducedMotion = useReducedMotion();
  const { colorScheme } = useColorScheme();
  const isDisabled = Boolean(disabled);

  const feedback: ViewStyle = {};
  if (!isDisabled && pressed) {
    feedback.opacity = 0.72;
    if (!reducedMotion) feedback.transform = [{ scale: 0.98 }];
  } else if (!isDisabled && hovered) {
    feedback.opacity = 0.86;
  }
  if (focused) {
    Object.assign(feedback, { outlineStyle: 'solid', outlineWidth: 3, outlineOffset: 2, outlineColor: FOCUS_RING[colorScheme === 'dark' ? 'dark' : 'light'] });
  }

  return (
    <NativePressable
      {...props}
      disabled={disabled}
      style={[style, feedback]}
      onPressIn={(event: GestureResponderEvent) => {
        pointer.current = true;
        setPressed(true);
        setFocused(false);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      onHoverIn={(event) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      onFocus={(event: NativeSyntheticEvent<TargetedEvent>) => {
        // Only keyboard (and switch) focus shows the ring; focus that follows a tap does not.
        setFocused(!pointer.current);
        onFocus?.(event);
      }}
      onBlur={(event: NativeSyntheticEvent<TargetedEvent>) => {
        pointer.current = false;
        setFocused(false);
        onBlur?.(event);
      }}
    />
  );
}
