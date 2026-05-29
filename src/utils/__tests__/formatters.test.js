import { formatTime, getFileName, getFileExtension, isVideoFile } from '../formatters';

describe('formatTime', () => {
  it('formats zero seconds as 0:00', () => {
    expect(formatTime(0)).toBe('0:00');
  });

  it('formats seconds without minutes', () => {
    expect(formatTime(45)).toBe('0:45');
  });

  it('formats minutes and seconds', () => {
    expect(formatTime(125)).toBe('2:05');
  });

  it('pads seconds with leading zero', () => {
    expect(formatTime(63)).toBe('1:03');
  });

  it('handles large durations', () => {
    expect(formatTime(3661)).toBe('61:01');
  });

  it('returns 0:00 for null', () => {
    expect(formatTime(null)).toBe('0:00');
  });

  it('returns 0:00 for undefined', () => {
    expect(formatTime(undefined)).toBe('0:00');
  });

  it('returns 0:00 for NaN', () => {
    expect(formatTime(NaN)).toBe('0:00');
  });

  it('returns 0:00 for Infinity', () => {
    expect(formatTime(Infinity)).toBe('0:00');
  });
});

describe('getFileName', () => {
  it('extracts filename from file:// URI', () => {
    expect(getFileName('file:///storage/emulated/0/Music/song.mp3')).toBe('song.mp3');
  });

  it('extracts filename from content:// URI', () => {
    expect(getFileName('content://media/external/audio/song.mp3')).toBe('song.mp3');
  });

  it('handles Windows-style paths', () => {
    expect(getFileName('C:\\Users\\test\\music\\song.mp3')).toBe('song.mp3');
  });

  it('returns Unknown for empty string', () => {
    expect(getFileName('')).toBe('Unknown');
  });

  it('decodes URI-encoded characters', () => {
    expect(getFileName('file:///music/%E6%AD%8C%E6%9B%B2.mp3')).toBe('歌曲.mp3');
  });
});

describe('getFileExtension', () => {
  it('returns uppercase extension', () => {
    expect(getFileExtension('song.mp3')).toBe('MP3');
  });

  it('returns extension for multi-dot filename', () => {
    expect(getFileExtension('song.final.mp3')).toBe('MP3');
  });

  it('returns empty string for no extension', () => {
    expect(getFileExtension('song')).toBe('');
  });

  it('returns the part after dot for dotfiles', () => {
    expect(getFileExtension('.hidden')).toBe('HIDDEN');
  });
});

describe('isVideoFile', () => {
  it('detects mp4 as video', () => {
    expect(isVideoFile('video.mp4')).toBe(true);
  });

  it('detects mkv as video', () => {
    expect(isVideoFile('video.mkv')).toBe(true);
  });

  it('returns false for audio files', () => {
    expect(isVideoFile('song.mp3')).toBe(false);
  });

  it('returns false for flac files', () => {
    expect(isVideoFile('song.flac')).toBe(false);
  });

  it('is case insensitive', () => {
    expect(isVideoFile('video.MP4')).toBe(true);
    expect(isVideoFile('video.Mkv')).toBe(true);
  });
});
