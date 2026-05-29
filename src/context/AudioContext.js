import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AudioContext = createContext(null);
const PLAYLIST_KEY = '@simple_music_playlist';

export function AudioProvider({ children }) {
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoadingTrack, setIsLoadingTrack] = useState(false);

  const soundRef = useRef(null);
  const playlistRef = useRef([]);
  const currentIndexRef = useRef(-1);

  // Keep refs in sync with state
  useEffect(() => {
    playlistRef.current = playlist;
  }, [playlist]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Setup audio mode for background playback
  useEffect(() => {
    async function setup() {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (e) {
        console.warn('Audio mode setup failed:', e);
      }
    }
    setup();

    // Load saved playlist
    loadPlaylist();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, []);

  const loadPlaylist = async () => {
    try {
      const saved = await AsyncStorage.getItem(PLAYLIST_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPlaylist(parsed);
      }
      setIsLoaded(true);
    } catch (e) {
      console.warn('Failed to load playlist:', e);
      setIsLoaded(true);
    }
  };

  const savePlaylist = async (newPlaylist) => {
    try {
      await AsyncStorage.setItem(PLAYLIST_KEY, JSON.stringify(newPlaylist));
    } catch (e) {
      console.warn('Failed to save playlist:', e);
    }
  };

  const addTracks = useCallback(async (newTracks) => {
    setPlaylist(prev => {
      const updated = [...prev, ...newTracks];
      savePlaylist(updated);
      return updated;
    });
  }, []);

  const removeTrack = useCallback(async (index) => {
    // Stop if currently playing this track
    if (index === currentIndexRef.current && soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
      setIsPlaying(false);
      setPosition(0);
      setDuration(0);
    }

    setPlaylist(prev => {
      const updated = prev.filter((_, i) => i !== index);
      savePlaylist(updated);
      return updated;
    });

    // Adjust currentIndex
    setCurrentIndex(prev => {
      if (prev === index) return -1;
      if (prev > index) return prev - 1;
      return prev;
    });
  }, []);

  const onPlaybackStatusUpdate = useCallback((status) => {
    if (status.isLoaded) {
      setPosition(status.positionMillis / 1000);
      setDuration(status.durationMillis / 1000);
      setIsPlaying(status.isPlaying);
      setIsLoadingTrack(false);

      if (status.didJustFinish) {
        // Auto play next
        const nextIdx = currentIndexRef.current + 1;
        if (nextIdx < playlistRef.current.length) {
          loadTrackInternal(nextIdx);
        } else {
          setCurrentIndex(-1);
          setIsPlaying(false);
        }
      }
    } else if (status.error) {
      console.warn('Playback error:', status.error);
      setIsLoadingTrack(false);
    }
  }, []);

  const loadTrackInternal = async (index) => {
    if (index < 0 || index >= playlistRef.current.length) return;

    // Unload current sound
    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
      } catch (e) {
        // ignore
      }
      soundRef.current = null;
    }

    const track = playlistRef.current[index];
    setIsLoadingTrack(true);

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.uri },
        { shouldPlay: true, progressesInterval: 500 },
        onPlaybackStatusUpdate
      );
      soundRef.current = sound;
      setCurrentIndex(index);
    } catch (error) {
      console.warn('Failed to load track:', error);
      setIsLoadingTrack(false);
      // Try next track on failure
      const nextIdx = index + 1;
      if (nextIdx < playlistRef.current.length) {
        loadTrackInternal(nextIdx);
      }
    }
  };

  const playTrack = useCallback((index) => {
    loadTrackInternal(index);
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (soundRef.current) {
      if (isPlaying) {
        await soundRef.current.pauseAsync();
      } else {
        await soundRef.current.playAsync();
      }
    } else if (currentIndex >= 0 && currentIndex < playlist.length) {
      loadTrackInternal(currentIndex);
    } else if (playlist.length > 0) {
      loadTrackInternal(0);
    }
  }, [isPlaying, currentIndex, playlist.length]);

  const playNext = useCallback(() => {
    const nextIdx = currentIndexRef.current + 1;
    if (nextIdx < playlistRef.current.length) {
      loadTrackInternal(nextIdx);
    }
  }, []);

  const playPrevious = useCallback(async () => {
    // If more than 3 seconds in, restart current track
    const pos = position;
    if (pos > 3) {
      if (soundRef.current) {
        await soundRef.current.setPositionAsync(0);
      }
    } else {
      const prevIdx = currentIndexRef.current - 1;
      if (prevIdx >= 0) {
        loadTrackInternal(prevIdx);
      }
    }
  }, [position]);

  const seekTo = useCallback(async (seconds) => {
    if (soundRef.current) {
      await soundRef.current.setPositionAsync(seconds * 1000);
    }
  }, []);

  const value = {
    playlist,
    currentIndex,
    isPlaying,
    position,
    duration,
    isLoaded,
    isLoadingTrack,
    addTracks,
    removeTrack,
    playTrack,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    currentTrack: currentIndex >= 0 && currentIndex < playlist.length
      ? playlist[currentIndex]
      : null,
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
