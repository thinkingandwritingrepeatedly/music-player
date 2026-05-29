import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import HomeScreen from '../HomeScreen';

const mockAudioContext = {
  playlist: [],
  currentIndex: -1,
  isLoaded: true,
  isPlaying: false,
  addTracks: jest.fn(),
  removeTrack: jest.fn(),
  playTrack: jest.fn(),
};

jest.mock('../../context/AudioContext', () => ({
  useAudio: () => mockAudioContext,
}));

// Mock expo-document-picker
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the app title', () => {
    const { getByText } = render(<HomeScreen />);
    expect(getByText('简音播放器')).toBeTruthy();
  });

  it('shows empty state when playlist is empty', () => {
    const { getByText } = render(<HomeScreen />);
    expect(getByText('还没有添加歌曲')).toBeTruthy();
  });

  it('shows track count when playlist has items', () => {
    mockAudioContext.playlist = [
      { uri: 'file:///song1.mp3', name: 'song1.mp3', mimeType: 'audio/mpeg' },
      { uri: 'file:///song2.mp3', name: 'song2.mp3', mimeType: 'audio/mpeg' },
    ];

    const { getByText } = render(<HomeScreen />);
    expect(getByText('共 2 首曲目')).toBeTruthy();
  });

  it('renders loading state', () => {
    mockAudioContext.playlist = [];
    mockAudioContext.isLoaded = false;

    const { getByText } = render(<HomeScreen />);
    expect(getByText('加载中...')).toBeTruthy();
  });

  it('renders FAB add button', () => {
    mockAudioContext.isLoaded = true;

    const { getByText } = render(<HomeScreen />);
    expect(getByText('+')).toBeTruthy();
  });
});
