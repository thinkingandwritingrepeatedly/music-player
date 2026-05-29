import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Slider from './Slider';
import { useAudio } from '../context/AudioContext';
import { colors } from '../constants/theme';
import { formatTime, getFileName } from '../utils/formatters';

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    isLoadingTrack,
    togglePlayPause,
    seekTo,
  } = useAudio();

  if (!currentTrack) return null;

  const fileName = currentTrack.name || getFileName(currentTrack.uri);

  return (
    <View style={styles.container}>
      <View style={styles.sliderContainer}>
        <Slider
          value={duration > 0 ? position / duration : 0}
          onValueChange={(ratio) => seekTo(ratio * duration)}
        />
      </View>
      <View style={styles.row}>
        <View style={styles.trackInfo}>
          <Text style={styles.trackName} numberOfLines={1}>{fileName}</Text>
          <Text style={styles.time}>{formatTime(position)} / {formatTime(duration)}</Text>
        </View>
        <TouchableOpacity onPress={togglePlayPause} style={styles.playBtn} activeOpacity={0.8}>
          <Text style={styles.playIcon}>
            {isLoadingTrack ? '↻' : isPlaying ? '❚❚' : '▶'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 0,
    paddingBottom: 24,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  sliderContainer: {
    marginTop: -10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackInfo: {
    flex: 1,
    marginRight: 16,
  },
  trackName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  time: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  playIcon: {
    color: '#ffffff',
    fontSize: 22,
    marginLeft: 1,
  },
});
