// Client-side image compression for Eqovely listing uploads.
// Reduces 3-5 MB phone photos down to ~100-180 KB crisp WebP/JPEG images
// so storage and bandwidth scale cleanly for thousands of active users.

const SKIP_UNDER_BYTES = 120 * 1024; // Already lightweight (< 120 KB)

export function computeResizedDimensions(width, height, maxDimension = 1280) {
  if (!width || !height || width <= 0 || height <= 0) {
    return { width: 0, height: 0 };
  }
  const scale = Math.min(maxDimension / width, maxDimension / height, 1);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob || null), type, quality);
    } catch {
      resolve(null);
    }
  });
}

export async function compressListingImage(file, { maxDimension = 1280, quality = 0.82 } = {}) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    return file;
  }
  // Keep animated GIFs and already-small photos untouched
  if (file.type === 'image/gif' || file.size <= SKIP_UNDER_BYTES) {
    return file;
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Image === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const { width, height } = computeResizedDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDimension);
    if (!width || !height) return file;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer modern WebP; fall back cleanly to JPEG if unsupported
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let outExt = 'webp';
    let outType = 'image/webp';

    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      outExt = 'jpg';
      outType = 'image/jpeg';
    }

    // Only swap in the compressed file when it genuinely saves bytes
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.${outExt}`, {
      type: outType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
