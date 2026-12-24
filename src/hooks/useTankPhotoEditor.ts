import React, { useCallback, useRef, useState } from 'react';
import { processTankImageFile } from '../utils/image';

export function useTankPhotoEditor(initialUrl?: string) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(initialUrl);
  const [photoEditorSource, setPhotoEditorSource] = useState<string | undefined>(
    initialUrl
  );
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const resetPhoto = useCallback((nextUrl?: string) => {
    setPhotoPreview(nextUrl);
    setPhotoEditorSource(nextUrl);
    setPhotoEditorOpen(false);
    setIsProcessingPhoto(false);
    setPhotoError('');
  }, []);

  const openFilePicker = useCallback(() => {
    fileRef.current?.click();
  }, []);

  const openPhotoEditor = useCallback(() => {
    setPhotoEditorOpen(true);
  }, []);

  const closePhotoEditor = useCallback(() => {
    setPhotoEditorOpen(false);
  }, []);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingPhoto(true);
    setPhotoError('');
    try {
      const { sourceUrl, previewUrl } = await processTankImageFile(file);
      setPhotoEditorSource(sourceUrl);
      setPhotoPreview(previewUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar a foto selecionada.'
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  }, []);

  const handlePhotoSaved = useCallback((croppedDataUrl: string) => {
    setPhotoPreview(croppedDataUrl);
    setPhotoEditorOpen(false);
    setPhotoError('');
  }, []);

  const handleClearPhoto = useCallback(() => {
    setPhotoPreview(undefined);
    setPhotoEditorSource(undefined);
    setPhotoError('');
  }, []);

  return {
    fileRef,
    photoPreview,
    photoEditorSource,
    photoEditorOpen,
    isProcessingPhoto,
    photoError,
    resetPhoto,
    openFilePicker,
    openPhotoEditor,
    closePhotoEditor,
    handleFileChange,
    handlePhotoSaved,
    handleClearPhoto,
  };
}
