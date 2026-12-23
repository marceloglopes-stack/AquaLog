import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DEFAULT_PHOTO_TRANSFORM,
  PhotoRotation,
  PhotoTransform,
  clamp,
  drawTransformedTankPhoto,
  getMaxPanOffsets,
  loadImageElement,
  renderCompressedTankPhoto,
} from '../../utils/image';
import { BottomSheetModal } from '../BottomSheetModal';

interface PhotoEditorModalProps {
  open: boolean;
  imageSrc?: string;
  onClose: () => void;
  onApply: (croppedDataUrl: string) => void;
}

const PREVIEW_WIDTH = 640;
const PREVIEW_HEIGHT = 360;

export function PhotoEditorModal({
  open,
  imageSrc,
  onClose,
  onApply,
}: PhotoEditorModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [transform, setTransform] = useState<PhotoTransform>(DEFAULT_PHOTO_TRANSFORM);
  const [loaded, setLoaded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !imageSrc) return;
    let cancelled = false;
    setLoaded(false);
    setError('');
    setTransform(DEFAULT_PHOTO_TRANSFORM);
    imgRef.current = null;

    loadImageElement(imageSrc)
      .then((img) => {
        if (cancelled) return;
        imgRef.current = img;
        setLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar esta imagem para edição.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [open, imageSrc]);

  useEffect(() => {
    if (!open || !loaded || !canvasRef.current || !imgRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    drawTransformedTankPhoto(ctx, imgRef.current, PREVIEW_WIDTH, PREVIEW_HEIGHT, transform);
  }, [open, loaded, transform]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loaded || !canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: transform.panX,
      startPanY: transform.panY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !canvas || !img) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const { maxOffsetX, maxOffsetY } = getMaxPanOffsets(
      img,
      PREVIEW_WIDTH,
      PREVIEW_HEIGHT,
      transform
    );

    const deltaX = ((e.clientX - drag.startX) * PREVIEW_WIDTH) / rect.width;
    const deltaY = ((e.clientY - drag.startY) * PREVIEW_HEIGHT) / rect.height;

    const nextPanX = maxOffsetX > 0 ? clamp(drag.startPanX + deltaX / maxOffsetX, -1, 1) : 0;
    const nextPanY = maxOffsetY > 0 ? clamp(drag.startPanY + deltaY / maxOffsetY, -1, 1) : 0;

    setTransform((prev) => ({
      ...prev,
      panX: nextPanX,
      panY: nextPanY,
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  const handleRotate = () => {
    setTransform((prev) => ({
      ...prev,
      rotation: (((prev.rotation + 90) % 360) as PhotoRotation),
      panX: 0,
      panY: 0,
    }));
  };

  const handleZoomChange = (nextZoom: number) => {
    setTransform((prev) => ({
      ...prev,
      zoom: clamp(Number(nextZoom.toFixed(2)), 1, 3),
    }));
  };

  const handleReset = () => {
    setTransform(DEFAULT_PHOTO_TRANSFORM);
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img) return;
    try {
      const output = renderCompressedTankPhoto(img, transform);
      onApply(output);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível aplicar o recorte.'
      );
    }
  };

  return (
    <BottomSheetModal
      open={open}
      title="Ajustar foto"
      subtitle="Arraste para enquadrar no formato 16:9"
      onClose={onClose}
      zIndexClass="z-[60]"
    >
      <div className="flex flex-col gap-4">
        {error ? (
          <div className="rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3.5 py-3 text-[13px] text-light-tertiary">
            {error}
          </div>
        ) : (
          <>
            <div className="relative w-full aspect-video rounded-[16px] overflow-hidden bg-light-surface-container border border-light-outline-variant select-none">
              <canvas
                ref={canvasRef}
                width={PREVIEW_WIDTH}
                height={PREVIEW_HEIGHT}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`w-full h-full block touch-none ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              />
              {/* Subtle rule-of-thirds overlay */}
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="border border-white/20"
                    />
                  ))}
                </div>
              </div>
              {!loaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-light-surface-container text-[13px] text-light-on-surface-variant">
                  Carregando imagem...
                </div>
              )}
            </div>

            {/* Zoom slider */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[12px] font-medium text-light-on-surface-variant">
                <span>Zoom</span>
                <span className="font-mono tabular-nums text-light-on-surface">
                  {transform.zoom.toFixed(1)}x
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleZoomChange(transform.zoom - 0.2)}
                  aria-label="Diminuir zoom"
                  className="w-9 h-9 rounded-[10px] bg-light-surface-container text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-high transition-colors shrink-0 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={transform.zoom}
                  onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                  aria-label="Nível de zoom"
                  className="flex-1 accent-light-primary cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(transform.zoom + 0.2)}
                  aria-label="Aumentar zoom"
                  className="w-9 h-9 rounded-[10px] bg-light-surface-container text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-high transition-colors shrink-0 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Rotate & Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[13px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Girar 90°</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="py-2.5 px-3.5 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[13px] font-medium hover:bg-light-surface-container-low transition-colors cursor-pointer"
              >
                Redefinir
              </button>
            </div>
          </>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-surface-container text-light-on-surface text-[14px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!loaded || Boolean(error)}
            onClick={handleApply}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Aplicar foto
          </button>
        </div>
      </div>
    </BottomSheetModal>
  );
}
