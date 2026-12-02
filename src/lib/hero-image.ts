const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw upload limit
const MAX_OUTPUT_DIMENSION = 1600;

export interface ProcessedHeroImage {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

export function validateHeroImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const extAllowed = /\.(jpe?g|png|webp)$/.test(lowerName);
  if (!ACCEPTED_MIME_TYPES.has(file.type) && !extAllowed) {
    return 'Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return 'Image file is too large (max 15 MB). Please choose a smaller photograph.';
  }
  return null;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image file.'));
    img.src = src;
  });
}

/**
 * Automatically transforms an uploaded color or monochrome photo into a
 * high-contrast black & white editorial sports campaign image using Canvas.
 * Preserves aspect ratio up to 1600px so object-position adjustments work flexibly.
 */
export async function processHeroImageToEditorialBW(
  file: File
): Promise<ProcessedHeroImage> {
  const validationError = validateHeroImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(
      1,
      MAX_OUTPUT_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas processing is unavailable.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Deterministic high-contrast B&W conversion + subtle monochrome film grain
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Rec.709 perceptual luminance
      let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      // Slight brightness pull-down (-8%) and S-curve contrast for deep blacks + crisp highlights
      const norm = Math.max(0, Math.min(1, (lum / 255) * 0.94));
      const contrasted =
        norm < 0.5
          ? 0.5 * Math.pow(norm * 2, 1.32)
          : 1 - 0.5 * Math.pow((1 - norm) * 2, 1.24);

      // Subtle monochrome grain (+/- 5 levels)
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const grain = ((seed & 0xff) / 255 - 0.5) * 9;

      lum = Math.max(0, Math.min(255, contrasted * 255 + grain));
      data[i] = lum;
      data[i + 1] = lum;
      data[i + 2] = lum;
    }

    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to encode processed B&W image.'));
        },
        'image/jpeg',
        0.9
      );
    });

    const previewUrl = canvas.toDataURL('image/jpeg', 0.9);
    return { blob, previewUrl, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image data URL.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

