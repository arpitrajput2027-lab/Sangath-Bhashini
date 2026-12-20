import { useMemo, useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';

import { SangathColors } from '@/constants/theme';
import { useSangathLanguage } from '@/contexts/language-context';

const BUTTON_SIZE = 60;
const EDGE_MARGIN = 16;
const BOTTOM_OFFSET = 104;

export function FloatingVoiceButton() {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useSangathLanguage();
  const { width, height } = useWindowDimensions();

  const initialX = Math.max(EDGE_MARGIN, width - BUTTON_SIZE - EDGE_MARGIN);
  const initialY = Math.max(120, height - BUTTON_SIZE - BOTTOM_OFFSET);

  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current;
  const lastPos = useRef({ x: initialX, y: initialY });
  const movedRef = useRef(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6,
        onPanResponderGrant: () => {
          movedRef.current = true;
          pan.setOffset(lastPos.current);
          pan.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_, gesture) => {
          pan.flattenOffset();
          const nextX = Math.min(
            Math.max(EDGE_MARGIN, lastPos.current.x + gesture.dx),
            width - BUTTON_SIZE - EDGE_MARGIN,
          );
          const nextY = Math.min(
            Math.max(64, lastPos.current.y + gesture.dy),
            height - BUTTON_SIZE - 88,
          );
          lastPos.current = { x: nextX, y: nextY };
          Animated.spring(pan, {
            toValue: lastPos.current,
            useNativeDriver: false,
            friction: 7,
          }).start(() => {
            movedRef.current = false;
          });
        },
      }),
    [height, pan, width],
  );

  // Hide on the assistant screen itself so it does not overlap the composer.
  if (pathname?.endsWith('/assistant')) {
    return null;
  }

  return (
    <Animated.View
      style={[styles.container, pan.getLayout()]}
      {...panResponder.panHandlers}
    >
      <Pressable
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel={language === 'hi' ? 'संगत से बात करें' : 'Talk to Sangath'}
        onPress={() => {
          if (movedRef.current) return;
          router.push({ pathname: '/(home)/assistant', params: { autoStart: '1' } });
        }}
      >
        <Text style={styles.icon}>🎙️</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 999,
    elevation: 10,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: SangathColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  icon: {
    fontSize: 26,
  },
});
