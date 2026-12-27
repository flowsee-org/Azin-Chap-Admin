'use client';

import { useCallback, useRef, useState } from 'react';
import { errorMessage, uploadMedia, type UploadStage, type UploadedMedia } from '@/lib/media-client';

/**
 * Shared upload state for all media pickers: preparation/compression stage,
 * upload percentage and a friendly Persian error message.
 */
export function useMediaUpload() {
  const [stage, setStage] = useState<UploadStage | null>(null);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState('');
  const busyRef = useRef(false);

  const upload = useCallback(async (file: File): Promise<UploadedMedia | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setError('');
    setPercent(0);
    try {
      const media = await uploadMedia(file, {
        onStage: setStage,
        onProgress: setPercent,
      });
      return media;
    } catch (uploadError) {
      setError(errorMessage(uploadError));
      return null;
    } finally {
      busyRef.current = false;
      setStage(null);
      setPercent(0);
    }
  }, []);

  return {
    upload,
    stage,
    percent,
    busy: stage !== null,
    error,
    setError,
  };
}
