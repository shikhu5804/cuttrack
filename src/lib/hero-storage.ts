import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { isStorageConfigured, storage } from '@/lib/firebase';

export interface UploadedHeroResult {
  imageUrl: string;
  storagePath: string;
}

const LOCAL_HERO_PREVIEW_PREFIX = 'cuttrack_hero_preview_v1_';

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  timeoutMessage: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function saveLocalHeroPreview(uid: string, dataUrl: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LOCAL_HERO_PREVIEW_PREFIX}${uid}`, dataUrl);
  } catch (err) {
    console.warn('Could not cache hero preview locally:', err);
  }
}

export function loadLocalHeroPreview(uid: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage.getItem(`${LOCAL_HERO_PREVIEW_PREFIX}${uid}`) || undefined;
  } catch {
    return undefined;
  }
}

export function clearLocalHeroPreview(uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${LOCAL_HERO_PREVIEW_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

export function formatFirebaseStorageError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const message =
    err instanceof Error ? err.message : 'Unable to upload photo right now.';

  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    code === 'storage/retry-limit-exceeded' ||
    message.includes('404') ||
    message.includes('Not Found') ||
    message.includes('timed out')
  ) {
    return 'Saved your photo locally in this browser and updated your headline and framing.';
  }
  if (code === 'storage/unauthorized') {
    return 'You do not have permission to update this photo.';
  }
  return message;
}

export function isStorageFallbackEligibleError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const message = err instanceof Error ? err.message : '';
  return (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    code === 'storage/retry-limit-exceeded' ||
    code === 'storage/unknown' ||
    message.includes('404') ||
    message.includes('Not Found') ||
    message.includes('timed out') ||
    message.includes('not provisioned') ||
    message.includes('not enabled')
  );
}

export async function uploadHeroImageToStorage(
  uid: string,
  blob: Blob,
  previousStoragePath?: string
): Promise<UploadedHeroResult> {
  if (!isStorageConfigured || !storage) {
    throw new Error('Cloud photo storage is not configured.');
  }

  const storagePath = `users/${uid}/hero/hero-${Date.now()}.jpg`;
  const fileRef = ref(storage, storagePath);

  try {
    await withTimeout(
      uploadBytes(fileRef, blob, {
        contentType: 'image/jpeg',
        cacheControl: 'public,max-age=31536000',
      }),
      8000,
      'Photo upload timed out.'
    );
    const imageUrl = await withTimeout(
      getDownloadURL(fileRef),
      6000,
      'Timed out fetching photo URL.'
    );

    if (previousStoragePath && previousStoragePath !== storagePath) {
      await deleteHeroImageFromStorage(previousStoragePath);
    }

    return { imageUrl, storagePath };
  } catch (err) {
    const wrapped = new Error(formatFirebaseStorageError(err));
    if (typeof err === 'object' && err && 'code' in err) {
      (wrapped as Error & { code?: unknown }).code = (
        err as { code?: unknown }
      ).code;
    }
    throw wrapped;
  }
}

export async function deleteHeroImageFromStorage(
  storagePath?: string
): Promise<void> {
  if (!storagePath || !isStorageConfigured || !storage) return;
  try {
    await withTimeout(
      deleteObject(ref(storage, storagePath)),
      4000,
      'Timed out deleting old hero image.'
    );
  } catch (err) {
    const code =
      typeof err === 'object' && err && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'storage/object-not-found') return;
    console.warn('Could not remove old hero image from Storage:', err);
  }
}
