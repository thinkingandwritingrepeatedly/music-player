import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useAudio } from '../context/AudioContext';
import TrackItem from '../components/TrackItem';
import PlayerBar from '../components/PlayerBar';
import { colors } from '../constants/theme';
import { getFileName } from '../utils/formatters';

export default function HomeScreen() {
  const {
    playlist,
    currentIndex,
    isLoaded,
    isPlaying,
    addTracks,
    removeTrack,
    playTrack,
  } = useAudio();

  const [batchMode, setBatchMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const handleAddFiles = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'audio/*',
          'video/*',
          'application/ogg',
          'application/x-flac',
        ],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const newTracks = result.assets.map((asset) => ({
          uri: asset.uri,
          name: asset.name || getFileName(asset.uri),
          mimeType: asset.mimeType || 'audio/*',
        }));
        addTracks(newTracks);
      }
    } catch (error) {
      Alert.alert('添加失败', '无法读取文件，请重试');
    }
  }, [addTracks]);

  const handleDeleteTrack = useCallback((index) => {
    const trackName = getFileName(playlist[index]?.uri || '');
    Alert.alert(
      '删除曲目',
      `确定要从列表中移除「${trackName}」吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => removeTrack(index),
        },
      ]
    );
  }, [playlist, removeTrack]);

  const handleBatchDelete = useCallback(() => {
    if (selectedItems.size === 0) return;
    Alert.alert(
      '批量删除',
      `确定要删除选中的 ${selectedItems.size} 首曲目吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            const sorted = [...selectedItems].sort((a, b) => b - a);
            sorted.forEach((index) => removeTrack(index));
            setSelectedItems(new Set());
            setBatchMode(false);
          },
        },
      ]
    );
  }, [selectedItems, removeTrack]);

  const toggleSelect = useCallback((index) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    const all = new Set(playlist.map((_, i) => i));
    setSelectedItems(all);
  }, [playlist]);

  const exitBatchMode = useCallback(() => {
    setBatchMode(false);
    setSelectedItems(new Set());
  }, []);

  const handleTrackLongPress = useCallback((index) => {
    if (!batchMode) {
      setBatchMode(true);
      setSelectedItems(new Set([index]));
    }
  }, [batchMode]);

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>🎵</Text>
      <Text style={styles.emptyTitle}>还没有添加歌曲</Text>
      <Text style={styles.emptySubtitle}>
        点击右上角的 + 按钮添加音频或视频文件{'\n'}支持 mp3 / flac / wav / mp4 / mkv 等格式
      </Text>
    </View>
  );

  const renderItem = ({ item, index }) => (
    <TrackItem
      track={item}
      index={index}
      isCurrentTrack={index === currentIndex}
      isPlaying={isPlaying}
      onPress={playTrack}
      onDelete={handleTrackLongPress}
      batchMode={batchMode}
      selected={selectedItems.has(index)}
      onSelect={toggleSelect}
    />
  );

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        {batchMode ? (
          <>
            <TouchableOpacity onPress={exitBatchMode}>
              <Text style={styles.headerAction}>取消</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              已选 {selectedItems.size} 首
            </Text>
            <TouchableOpacity onPress={selectAll}>
              <Text style={styles.headerAction}>全选</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>简音播放器</Text>
              <Text style={styles.headerSubtitle}>
                {playlist.length > 0
                  ? `共 ${playlist.length} 首曲目`
                  : '简约 · 无广告 · 后台播放'}
              </Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={handleAddFiles} activeOpacity={0.7}>
              <Text style={styles.addBtnIcon}>+</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Track List */}
      <FlatList
        data={playlist}
        keyExtractor={(item, index) => `${item.uri}-${index}`}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          playlist.length === 0 ? styles.emptyList : styles.list,
          batchMode && styles.listBatchPadding,
        ]}
        showsVerticalScrollIndicator={false}
        extraData={{ batchMode, selectedItems, currentIndex, isPlaying }}
      />

      {/* Batch delete bar */}
      {batchMode && (
        <View style={styles.batchBar}>
          <TouchableOpacity
            style={[styles.batchDeleteBtn, selectedItems.size === 0 && styles.batchDeleteBtnDisabled]}
            onPress={handleBatchDelete}
            disabled={selectedItems.size === 0}
          >
            <Text style={styles.batchDeleteText}>
              删除 ({selectedItems.size})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Player Bar */}
      {!batchMode && <PlayerBar />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  headerAction: {
    color: colors.primaryLight,
    fontSize: 16,
    fontWeight: '500',
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnIcon: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '300',
    marginTop: -1,
  },
  list: {
    paddingBottom: 8,
  },
  listBatchPadding: {
    paddingBottom: 80,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  batchBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 12,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceLight,
  },
  batchDeleteBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  batchDeleteBtnDisabled: {
    opacity: 0.4,
  },
  batchDeleteText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
