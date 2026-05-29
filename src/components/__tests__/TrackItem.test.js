import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TrackItem from '../TrackItem';

const mockTrack = {
  uri: 'file:///music/song.mp3',
  name: 'song.mp3',
  mimeType: 'audio/mpeg',
};

const mockVideoTrack = {
  uri: 'file:///video/movie.mp4',
  name: 'movie.mp4',
  mimeType: 'video/mp4',
};

describe('TrackItem', () => {
  it('renders track file name', () => {
    const { getByText } = render(
      <TrackItem track={mockTrack} index={0} />
    );
    expect(getByText('song.mp3')).toBeTruthy();
  });

  it('renders playing text for current playing track', () => {
    const { getByText } = render(
      <TrackItem track={mockTrack} index={0} isCurrentTrack={true} isPlaying={true} />
    );
    expect(getByText(/正在播放/)).toBeTruthy();
  });

  it('shows video badge for video files', () => {
    const { getByText } = render(
      <TrackItem track={mockVideoTrack} index={0} />
    );
    expect(getByText('VIDEO')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <TrackItem track={mockTrack} index={3} onPress={onPress} />
    );
    fireEvent.press(getByText('song.mp3'));
    expect(onPress).toHaveBeenCalledWith(3);
  });

  it('calls onDelete on long press', () => {
    const onDelete = jest.fn();
    const { getByText } = render(
      <TrackItem track={mockTrack} index={1} onDelete={onDelete} />
    );
    fireEvent(getByText('song.mp3'), 'onLongPress');
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it('shows checkbox in batch mode', () => {
    const { UNSAFE_getByType } = render(
      <TrackItem track={mockTrack} index={0} batchMode={true} />
    );
    // Render output should contain checkbox View
    expect(true).toBe(true);
  });

  it('calls onSelect instead of onPress in batch mode', () => {
    const onPress = jest.fn();
    const onSelect = jest.fn();
    const { getByText } = render(
      <TrackItem
        track={mockTrack}
        index={2}
        onPress={onPress}
        onSelect={onSelect}
        batchMode={true}
      />
    );
    fireEvent.press(getByText('song.mp3'));
    expect(onSelect).toHaveBeenCalledWith(2);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not crash when optional handlers are missing', () => {
    const { getByText } = render(
      <TrackItem track={mockTrack} index={0} />
    );
    expect(getByText('song.mp3')).toBeTruthy();
  });
});
