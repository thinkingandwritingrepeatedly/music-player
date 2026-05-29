import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { AudioProvider, useAudio } from '../AudioContext';

// Mock expo-av
jest.mock('expo-av', () => ({
  Audio: {
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    Sound: {
      createAsync: jest.fn().mockResolvedValue({
        sound: {
          playAsync: jest.fn().mockResolvedValue(undefined),
          pauseAsync: jest.fn().mockResolvedValue(undefined),
          unloadAsync: jest.fn().mockResolvedValue(undefined),
          setPositionAsync: jest.fn().mockResolvedValue(undefined),
          setOnPlaybackStatusUpdate: jest.fn(),
        },
      }),
    },
  },
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));

describe('AudioContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('provides default values', () => {
    const { result } = renderHook(() => useAudio(), {
      wrapper: AudioProvider,
    });

    expect(result.current.playlist).toEqual([]);
    expect(result.current.currentIndex).toBe(-1);
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.position).toBe(0);
    expect(result.current.duration).toBe(0);
    expect(result.current.isLoaded).toBe(false);
    expect(result.current.isLoadingTrack).toBe(false);
    expect(result.current.currentTrack).toBeNull();
  });

  it('adds tracks to playlist', () => {
    const { result } = renderHook(() => useAudio(), {
      wrapper: AudioProvider,
    });

    act(() => {
      result.current.addTracks([
        { uri: 'file:///test.mp3', name: 'test.mp3', mimeType: 'audio/mpeg' },
      ]);
    });

    expect(result.current.playlist).toHaveLength(1);
    expect(result.current.playlist[0].name).toBe('test.mp3');
  });

  it('removes a track from playlist', () => {
    const { result } = renderHook(() => useAudio(), {
      wrapper: AudioProvider,
    });

    act(() => {
      result.current.addTracks([
        { uri: 'file:///test1.mp3', name: 'test1.mp3', mimeType: 'audio/mpeg' },
        { uri: 'file:///test2.mp3', name: 'test2.mp3', mimeType: 'audio/mpeg' },
      ]);
    });

    expect(result.current.playlist).toHaveLength(2);

    act(() => {
      result.current.removeTrack(0);
    });

    expect(result.current.playlist).toHaveLength(1);
    expect(result.current.playlist[0].name).toBe('test2.mp3');
  });

  it('updates playlist after adding tracks', () => {
    const { result } = renderHook(() => useAudio(), {
      wrapper: AudioProvider,
    });

    act(() => {
      result.current.addTracks([
        { uri: 'file:///test.mp3', name: 'test.mp3', mimeType: 'audio/mpeg' },
      ]);
    });

    expect(result.current.playlist).toHaveLength(1);
  });

  it('playTrack triggers track loading', () => {
    const { result } = renderHook(() => useAudio(), {
      wrapper: AudioProvider,
    });

    act(() => {
      result.current.addTracks([
        { uri: 'file:///test.mp3', name: 'test.mp3', mimeType: 'audio/mpeg' },
      ]);
    });

    act(() => {
      result.current.playTrack(0);
    });

    // After playTrack is called, isLoadingTrack may become true
    // The actual track loading is async, so we verify the function was called
    expect(result.current.isLoadingTrack).toBe(true);
  });

  it('throws error when useAudio is used outside provider', () => {
    // Suppress console.error for this expected error
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAudio());
    }).toThrow('useAudio must be used within an AudioProvider');

    console.error.mockRestore();
  });
});
