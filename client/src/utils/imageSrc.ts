import { UploadedImage } from '../types';

/**
 * Sumber gambar yang aman setelah restore dari IndexedDB.
 * previewUrl hasil upload adalah blob: URL yang mati setelah reload,
 * jadi selalu turunkan dari base64 yang memang tersimpan.
 */
export const uploadedImageSrc = (img?: UploadedImage | null): string | undefined => {
  if (!img) return undefined;
  if (img.base64) {
    return img.base64.startsWith('data:')
      ? img.base64
      : `data:${img.mimeType || 'image/jpeg'};base64,${img.base64}`;
  }
  if (img.previewUrl && !img.previewUrl.startsWith('blob:')) return img.previewUrl;
  return undefined;
};

/** Normalisasi gambar restore: previewUrl blob lama diganti data URL dari base64. */
export const restoreUploadedImage = (img?: UploadedImage | null): UploadedImage | null => {
  if (!img) return null;
  const src = uploadedImageSrc(img);
  return src ? { ...img, previewUrl: src } : img;
};
