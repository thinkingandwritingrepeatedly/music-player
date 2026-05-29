import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { colors } from '../constants/theme';

export default function PlayingAnimation({ isPlaying }) {
  const bar1 = useRef(new Animated.Value(0.3)).current;
  const bar2 = useRef(new Animated.Value(0.6)).current;
  const bar3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!isPlaying) {
      bar1.setValue(0.3);
      bar2.setValue(0.6);
      bar3.setValue(0.4);
      return;
    }

    const createAnimation = (anim, toValue, duration) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue, duration, useNativeDriver: false }),
          Animated.timing(anim, { toValue: 0.2, duration, useNativeDriver: false }),
        ])
      );

    const a1 = createAnimation(bar1, 1, 400);
    const a2 = createAnimation(bar2, 1, 500);
    const a3 = createAnimation(bar3, 1, 350);

    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [isPlaying]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.bar, { height: bar1.interpolate({ inputRange: [0, 1], outputRange: [4, 16] }) }]} />
      <Animated.View style={[styles.bar, { height: bar2.interpolate({ inputRange: [0, 1], outputRange: [4, 16] }) }]} />
      <Animated.View style={[styles.bar, { height: bar3.interpolate({ inputRange: [0, 1], outputRange: [4, 16] }) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    height: 18,
    width: 20,
  },
  bar: {
    width: 3,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
});
