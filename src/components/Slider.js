import React, { useRef, useEffect } from 'react';
import { View, PanResponder, StyleSheet } from 'react-native';
import { colors } from '../constants/theme';

export default function Slider({ value = 0, onValueChange }) {
  const trackRef = useRef(null);
  const trackWidth = useRef(0);
  const onValueChangeRef = useRef(onValueChange);

  // Keep callback ref in sync so PanResponder always has the latest
  useEffect(() => {
    onValueChangeRef.current = onValueChange;
  }, [onValueChange]);

  const getValueFromX = (x) => {
    if (trackWidth.current <= 0) return 0;
    return Math.max(0, Math.min(1, x / trackWidth.current));
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        onValueChangeRef.current?.(getValueFromX(x));
      },
      onPanResponderMove: (evt) => {
        const x = evt.nativeEvent.locationX;
        onValueChangeRef.current?.(getValueFromX(x));
      },
    })
  ).current;

  return (
    <View
      ref={trackRef}
      style={styles.container}
      onLayout={(e) => {
        trackWidth.current = e.nativeEvent.layout.width;
      }}
      {...panResponder.panHandlers}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${value * 100}%` }]} />
      </View>
      <View style={[styles.thumb, { left: `${value * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  track: {
    height: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    marginLeft: -8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
});
