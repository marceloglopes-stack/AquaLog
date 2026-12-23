export type PhotoRotation = 0 | 90 | 180 | 270;

export interface PhotoTransform {
  zoom: number;
  /** Pan horizontal normalizado em [-1, 1]. */
  panX: number;
  /** Pan vertical normalizado em [-1, 1]. */
  panY: number;
  rotation: PhotoRotation;
}

export const DEFAULT_PHOTO_TRANSFORM: PhotoTransform = {
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
};

const TARGET_WIDTH = 1280;
const TARGET_HEIGHT = 720;
const MAX_EDITOR_SOURCE_DIM = 1600;
const MAX_DATA_URL_LENGTH = 260_000;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        reject(new Error('Imagem inválida ou vazia.'));
      }
    };
    img.onerror = () => {
      reject(
        new Error(
          'Não foi possível abrir esta imagem. Use um arquivo JPG, PNG ou WebP.'
        )
      );
    };
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler a foto selecionada.'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Falha ao ler a foto selecionada.'));
    };
    reader.readAsDataURL(file);
  });
}

export function getMaxPanOffsets(
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  transform: PhotoTransform
): { scale: number; maxOffsetX: number; maxOffsetY: number } {
  const isQuarterTurn = transform.rotation === 90 || transform.rotation === 270;
  const rotW = isQuarterTurn ? img.naturalHeight : img.naturalWidth;
  const rotH = isQuarterTurn ? img.naturalWidth : img.naturalHeight;
  const baseScale = Math.max(canvasWidth / rotW, canvasHeight / rotH);
  const scale = baseScale * clamp(transform.zoom, 1, 3);
  const drawnW = rotW * scale;
  const drawnH = rotH * scale;

  return {
    scale,
    maxOffsetX: Math.max(0, (drawnW - canvasWidth) / 2),
    maxOffsetY: Math.max(0, (drawnH - canvasHeight) / 2),
  };
}

export function drawTransformedTankPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  transform: PhotoTransform
): void {
  const { scale, maxOffsetX, maxOffsetY } = getMaxPanOffsets(
    img,
    canvasWidth,
    canvasHeight,
    transform
  );

  const tx = clamp(transform.panX, -1, 1) * maxOffsetX;
  const ty = clamp(transform.panY, -1, 1) * maxOffsetY;

  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.translate(canvasWidth / 2 + tx, canvasHeight / 2 + ty);
  ctx.rotate((transform.rotation * Math.PI) / 180);
  ctx.drawImage(
    img,
    (-img.naturalWidth * scale) / 2,
    (-img.naturalHeight * scale) / 2,
    img.naturalWidth * scale,
    img.naturalHeight * scale
  );
  ctx.restore();
}

export function renderCompressedTankPhoto(
  img: HTMLImageElement,
  transform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
): string {
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH;
  canvas.height = TARGET_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível processar a imagem neste navegador.');
  }

  drawTransformedTankPhoto(ctx, img, TARGET_WIDTH, TARGET_HEIGHT, transform);

  let output = canvas.toDataURL('image/jpeg', 0.82);
  if (output.length > MAX_DATA_URL_LENGTH) {
    output = canvas.toDataURL('image/jpeg', 0.68);
  }
  return output;
}

export async function renderCompressedTankPhotoFromSrc(
  src: string,
  transform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
): Promise<string> {
  const img = await loadImageElement(src);
  return renderCompressedTankPhoto(img, transform);
}

function downscaleForEditor(img: HTMLImageElement): string {
  const maxDim = Math.max(img.naturalWidth, img.naturalHeight);
  if (maxDim <= MAX_EDITOR_SOURCE_DIM) {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Não foi possível preparar a imagem para edição.');
    }
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  const ratio = MAX_EDITOR_SOURCE_DIM / maxDim;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * ratio);
  canvas.height = Math.round(img.naturalHeight * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível preparar a imagem para edição.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export async function processTankImageFile(
  file: File
): Promise<{ sourceUrl: string; previewUrl: string }> {
  const isImageMime = file.type ? file.type.startsWith('image/') : false;
  const isImageExt = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
  if (!isImageMime && !isImageExt) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);
  const sourceUrl = downscaleForEditor(img);
  const previewUrl = renderCompressedTankPhoto(img, DEFAULT_PHOTO_TRANSFORM);
  return { sourceUrl, previewUrl };
}
