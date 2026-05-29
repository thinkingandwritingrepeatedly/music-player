import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../constants/theme';
import { getFileName, isVideoFile } from '../utils/formatters';
import PlayingAnimation from './PlayingAnimation';

export default function TrackItem({ track, index, isCurrentTrack, isPlaying, onPress, onDelete, batchMode, selected, onSelect }) {
  const fileName = track.name || getFileName(track.uri);
  const isVideo = isVideoFile(fileName);

  const handlePress = () => {
    if (batchMode) {
      onSelect(index);
    } else {
      onPress(index);
    }
  };

  const handleLongPress = () => {
    if (!batchMode) {
      onDelete(index);
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        isCurrentTrack && styles.activeContainer,
        batchMode && selected && styles.selectedContainer,
      ]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      activeOpacity={0.7}
    >
      {/* Batch mode checkbox */}
      {batchMode && (
        <View style={[styles.checkbox, selected && styles.checkboxChecked]}>
          {selected && <Text style={styles.checkmark}>✓</Text>}
        </View>
      )}

      <View style={styles.iconContainer}>
        {isCurrentTrack && isPlaying ? (
          <PlayingAnimation isPlaying={true} />
        ) : (
          <Text style={styles.icon}>🎵</Text>
        )}
        {isVideo && (
          <View style={styles.videoBadge}>
            <Text style={styles.videoBadgeText}>VIDEO</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text style={[styles.title, isCurrentTrack && styles.activeTitle]} numberOfLines={1}>
          {fileName}
        </Text>
        <Text style={styles.subtitle}>
          {isVideo ? '视频文件 · 仅播放音频' : '音频文件'}
          {isCurrentTrack && isPlaying ? ' · 正在播放' : ''}
        </Text>
      </View>

      {isCurrentTrack && isPlaying && !batchMode && (
        <View style={styles.playingIndicator}>
          <PlayingAnimation isPlaying={true} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 12,
    marginVertical: 3,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  activeContainer: {},
  selectedContainer: {
    backgroundColor: colors.surfaceHighlight,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  icon: {
    fontSize: 18,
  },
  videoBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  videoBadgeText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: 'bold',
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  activeTitle: {
    color: colors.primaryLight,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  playingIndicator: {
    marginLeft: 8,
  },
});
