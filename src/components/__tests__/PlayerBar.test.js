import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import PlayerBar from '../PlayerBar';

const mockAudioContext = {
  currentTrack: null,
  isPlaying: false,
  position: 0,
  duration: 0,
  isLoadingTrack: false,
  togglePlayPause: jest.fn(),
  seekTo: jest.fn(),
};

jest.mock('../../context/AudioContext', () => ({
  useAudio: () => mockAudioContext,
}));

describe('PlayerBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns null when no track is playing', () => {
    const { toJSON } = render(<PlayerBar />);
    expect(toJSON()).toBeNull();
  });

  it('renders track info when a track is loaded', () => {
    mockAudioContext.currentTrack = {
      uri: 'file:///music/song.mp3',
      name: 'song.mp3',
    };
    mockAudioContext.duration = 200;
    mockAudioContext.position = 50;

    const { getByText } = render(<PlayerBar />);
    expect(getByText('song.mp3')).toBeTruthy();
    expect(getByText(/0:50/)).toBeTruthy();
    expect(getByText(/3:20/)).toBeTruthy();
  });

  it('shows play button when paused', () => {
    mockAudioContext.currentTrack = {
      uri: 'file:///music/song.mp3',
      name: 'song.mp3',
    };
    mockAudioContext.isPlaying = false;

    const { getByText } = render(<PlayerBar />);
    expect(getByText('▶')).toBeTruthy();
  });

  it('shows pause button when playing', () => {
    mockAudioContext.currentTrack = {
      uri: 'file:///music/song.mp3',
      name: 'song.mp3',
    };
    mockAudioContext.isPlaying = true;

    const { getByText } = render(<PlayerBar />);
    expect(getByText('❚❚')).toBeTruthy();
  });

  it('shows loading indicator when track is loading', () => {
    mockAudioContext.currentTrack = {
      uri: 'file:///music/song.mp3',
      name: 'song.mp3',
    };
    mockAudioContext.isLoadingTrack = true;

    const { getByText } = render(<PlayerBar />);
    expect(getByText('↻')).toBeTruthy();
  });

  it('calls togglePlayPause on play button press', () => {
    mockAudioContext.currentTrack = {
      uri: 'file:///music/song.mp3',
      name: 'song.mp3',
    };
    mockAudioContext.isPlaying = false;
    mockAudioContext.isLoadingTrack = false;

    const { getByText } = render(<PlayerBar />);
    fireEvent.press(getByText('▶'));
    expect(mockAudioContext.togglePlayPause).toHaveBeenCalledTimes(1);
  });
});
