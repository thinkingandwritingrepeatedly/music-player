export function formatTime(seconds) {
  if (!seconds && seconds !== 0) return '0:00';
  if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getFileName(uri) {
  if (!uri || typeof uri !== 'string') return 'Unknown';
  try {
    let decoded = uri;
    // Attempt to decode up to twice (for double-encoded URIs)
    for (let i = 0; i < 2; i++) {
      const prev = decoded;
      try {
        decoded = decodeURIComponent(prev);
      } catch {
        break;
      }
      if (decoded === prev) break;
    }
    const parts = decoded.replace(/\\/g, '/').split('/');
    const filename = parts[parts.length - 1];
    if (filename && filename.trim() !== '') return filename;
    return 'Unknown';
  } catch {
    return 'Unknown';
  }
}

export function getFileExtension(filename) {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
}

export function isVideoFile(filename) {
  const videoExts = ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'flv', 'webm', 'm4v', '3gp'];
  const ext = filename.split('.').pop()?.toLowerCase();
  return videoExts.includes(ext);
}
