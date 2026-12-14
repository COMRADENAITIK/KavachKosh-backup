/**
 * Media helpers used by the exhibition demo path.
 *
 * The recorder page needs *some* real audio Blob even when a visitor does not
 * want to speak in front of a crowd, so we synthesise a short, valid WAV in the
 * browser. It keeps the whole pipeline honest: the Blob is a real Blob, it has
 * a real size, and the SHA-256 proof hash is computed over real bytes.
 */

const SAMPLE_RATE = 8000;

function writeAscii(view, offset, text) {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/**
 * Build a ~1.4s two-tone WAV Blob that stands in for a spoken agreement.
 * @returns {Blob}
 */
export function makeDemoContractAudio() {
  const seconds = 1.4;
  const frames = Math.floor(SAMPLE_RATE * seconds);
  const bytes = new ArrayBuffer(44 + frames * 2);
  const view = new DataView(bytes);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + frames * 2, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, frames * 2, true);

  for (let i = 0; i < frames; i += 1) {
    const t = i / SAMPLE_RATE;
    const envelope = Math.min(1, t * 6) * Math.min(1, (seconds - t) * 4);
    const tone =
      Math.sin(2 * Math.PI * 196 * t) * 0.5 + Math.sin(2 * Math.PI * 294 * t) * 0.25;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, tone * envelope)) * 0x7fff, true);
  }

  return new Blob([bytes], { type: 'audio/wav' });
}

/** Pick the best MediaRecorder mime type this device actually supports. */
export function pickAudioMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => {
    try {
      return window.MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  }) || '';
}

/** Downscale a phone photo before it goes to the vision model (₹0 budget). */
export function compressImage(file, maxEdge = 1400, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || typeof file === 'string' || !file.type?.startsWith('image/')) {
      resolve(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name || 'document.jpg', { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}
