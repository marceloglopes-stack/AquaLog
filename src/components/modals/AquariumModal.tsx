import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Crop, RotateCcw } from 'lucide-react';
import { useAquaLog } from '../../context/AquaLogContext';
import { Aquarium, TankSpec, WaterType } from '../../types/aqualog';
import { TANK_IMAGES } from '../../data/seedData';
import { computeAquariumStatus, formatSetupDateShort } from '../../utils/format';
import { processTankImageFile } from '../../utils/image';
import { BottomSheetModal } from '../BottomSheetModal';
import { TankImage } from '../TankImage';
import { PhotoEditorModal } from './PhotoEditorModal';

interface AquariumModalProps {
  open: boolean;
  aquarium: Aquarium;
  onClose: () => void;
  onDeleted: () => void;
}

export function AquariumModal({
  open,
  aquarium,
  onClose,
  onDeleted,
}: AquariumModalProps) {
  const { state, updateAquarium, deleteAquarium } = useAquaLog();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(aquarium.name);
  const [waterType, setWaterType] = useState<WaterType>(aquarium.waterType);
  const [subtype, setSubtype] = useState(aquarium.subtype);
  const [volume, setVolume] = useState(String(aquarium.volumeLiters));
  const [setupDate, setSetupDate] = useState(aquarium.setupDate);
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(aquarium.imageUrl);
  const [photoEditorSource, setPhotoEditorSource] = useState<string | undefined>(
    aquarium.imageUrl
  );
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [specs, setSpecs] = useState<TankSpec[]>(aquarium.keySpecs);
  const [alertOutOfRange, setAlertOutOfRange] = useState(aquarium.alertOutOfRange);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const wasOpenRef = useRef(false);
  const prevTankIdRef = useRef(aquarium.id);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    const switchedTank = open && prevTankIdRef.current !== aquarium.id;
    wasOpenRef.current = open;
    prevTankIdRef.current = aquarium.id;

    if (!justOpened && !switchedTank) return;

    setName(aquarium.name);
    setWaterType(aquarium.waterType);
    setSubtype(aquarium.subtype);
    setVolume(String(aquarium.volumeLiters));
    setSetupDate(aquarium.setupDate);
    setPhotoPreview(aquarium.imageUrl);
    setPhotoEditorSource(aquarium.imageUrl);
    setPhotoEditorOpen(false);
    setIsProcessingPhoto(false);
    setPhotoError('');
    setSpecs(aquarium.keySpecs);
    setAlertOutOfRange(aquarium.alertOutOfRange);
    setConfirmDelete(false);
    setSubmitted(false);
    setError('');
  }, [open, aquarium]);

  const computedStatus = useMemo(
    () =>
      computeAquariumStatus(
        { ...aquarium, alertOutOfRange },
        state.measurements,
        state.routines
      ),
    [aquarium, alertOutOfRange, state.measurements, state.routines]
  );

  const styleOptions = useMemo(
    () => state.tankStyles.filter((s) => s.waterType === waterType),
    [state.tankStyles, waterType]
  );

  const handleWaterTypeChange = (next: WaterType) => {
    setWaterType(next);
    const matching = state.tankStyles.find((s) => s.waterType === next);
    if (matching) {
      setSubtype(matching.value);
    } else {
      setSubtype(next === 'saltwater' ? 'nano-reef' : 'plantado');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
  };

  const fallbackPhotoForCurrent =
    waterType === 'saltwater'
      ? TANK_IMAGES.reef
      : subtype === 'blackwater'
      ? TANK_IMAGES.blackwater
      : TANK_IMAGES.planted;

  const isCustomPhoto =
    Boolean(photoPreview) &&
    photoPreview !== TANK_IMAGES.planted &&
    photoPreview !== TANK_IMAGES.reef &&
    photoPreview !== TANK_IMAGES.blackwater;

  const handleResetPhoto = () => {
    setPhotoPreview(fallbackPhotoForCurrent);
    setPhotoEditorSource(fallbackPhotoForCurrent);
    setPhotoError('');
  };

  const handleSpecValueChange = (idx: number, nextValue: string) => {
    setSpecs((prev) =>
      prev.map((spec, i) => (i === idx ? { ...spec, value: nextValue } : spec))
    );
  };

  const trimmedName = name.trim();
  const parsedVol = parseInt(volume, 10);
  const nameInvalid = !trimmedName && (submitted || Boolean(error));
  const volumeInvalid = (!volume.trim() || Number.isNaN(parsedVol) || parsedVol < 1) && submitted;
  const dateInvalid = !setupDate.trim() && submitted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!trimmedName || !volume.trim() || Number.isNaN(parsedVol) || parsedVol < 1 || !setupDate.trim()) {
      setError(
        !trimmedName
          ? 'Informe o nome do aquário.'
          : !volume.trim() || Number.isNaN(parsedVol) || parsedVol < 1
          ? 'Informe um volume válido (maior que 0).'
          : 'Informe a data de montagem.'
      );
      return;
    }

    const volNum = Math.max(1, parsedVol);
    const isSalt = waterType === 'saltwater';
    const nextSetupShort = formatSetupDateShort(setupDate);

    const updatedSpecs = specs.map((spec) =>
      spec.label.toLowerCase() === 'montagem'
        ? { ...spec, value: nextSetupShort }
        : { ...spec, value: spec.value.trim() || spec.value }
    );

    const fallbackPhoto = isSalt
      ? TANK_IMAGES.reef
      : subtype === 'blackwater'
      ? TANK_IMAGES.blackwater
      : TANK_IMAGES.planted;

    updateAquarium({
      ...aquarium,
      name: trimmedName,
      shortName: `${trimmedName.slice(0, 14)} ${volNum}L`,
      waterType,
      subtype,
      volumeLiters: volNum,
      setupDate,
      setupDateShort: nextSetupShort,
      imageUrl: photoPreview || fallbackPhoto,
      subtitle: `${isSalt ? 'Água salgada' : 'Água doce'} • ${volNum} L`,
      statusTone: computedStatus.tone,
      statusLabel: computedStatus.label,
      keySpecs: updatedSpecs,
      alertOutOfRange,
    });
    onClose();
  };

  const handleDelete = () => {
    deleteAquarium(aquarium.id);
    onClose();
    onDeleted();
  };

  return (
    <>
      <BottomSheetModal
        open={open}
        title="Editar aquário"
        subtitle={`${aquarium.name} • ${aquarium.volumeLiters} L`}
        onClose={() => {
          if (!photoEditorOpen) onClose();
        }}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
          {/* Photo preview + upload / adjust / restore */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Selecionar nova foto do aquário"
                className="w-28 aspect-video rounded-[12px] overflow-hidden bg-light-surface-container shrink-0 border border-light-outline-variant hover:border-light-primary transition-colors cursor-pointer relative"
              >
                <TankImage
                  src={photoPreview}
                  alt={name || aquarium.name}
                  name={name || aquarium.name}
                  waterType={waterType}
                />
                {isProcessingPhoto && (
                  <div className="absolute inset-0 bg-light-on-surface/50 flex items-center justify-center text-[11px] font-medium text-white">
                    Carregando...
                  </div>
                )}
              </button>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isProcessingPhoto}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{isProcessingPhoto ? 'Processando...' : 'Trocar foto'}</span>
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={() => setPhotoEditorOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-medium hover:bg-light-surface-container-low transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>Ajustar</span>
                    </button>
                  )}
                  {isCustomPhoto && (
                    <button
                      type="button"
                      disabled={isProcessingPhoto}
                      onClick={handleResetPhoto}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-[12px] text-light-on-surface-variant text-[12px] font-medium hover:bg-light-surface-container transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Padrão</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
            {photoError && (
              <p className="text-[12px] font-medium text-light-error">{photoError}</p>
            )}
          </div>

        {/* Water Type */}
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Tipo de água">
          {(['freshwater', 'saltwater'] as const).map((wt) => {
            const active = waterType === wt;
            return (
              <button
                key={wt}
                type="button"
                aria-pressed={active}
                onClick={() => handleWaterTypeChange(wt)}
                className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {wt === 'freshwater' ? 'Água doce' : 'Água salgada'}
              </button>
            );
          })}
        </div>

        {/* Name */}
        <div className="flex flex-col gap-1 min-w-0">
          <label
            htmlFor="edit-tank-name"
            className={`text-[12px] font-medium ${
              nameInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
            }`}
          >
            Nome do aquário <span className="text-light-error">*</span>
          </label>
          <input
            id="edit-tank-name"
            type="text"
            aria-invalid={nameInvalid}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ex: Plantado Amazônico"
            className={`w-full rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
              nameInvalid
                ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
            }`}
          />
          {nameInvalid && (
            <p className="text-[12px] font-medium text-light-error">
              Informe o nome do aquário.
            </p>
          )}
        </div>

        {/* Style / Subtype */}
        <div className="flex flex-col gap-1 min-w-0">
          <label
            htmlFor="edit-tank-style"
            className="text-[12px] font-medium text-light-on-surface-variant"
          >
            Estilo do aquário
          </label>
          <select
            id="edit-tank-style"
            value={subtype}
            onChange={(e) => setSubtype(e.target.value)}
            className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {styleOptions.map((opt) => (
              <option key={opt.id} value={opt.value}>
                {opt.label}
              </option>
            ))}
            {!styleOptions.some((o) => o.value === subtype) && (
              <option value={subtype}>{subtype}</option>
            )}
          </select>
        </div>

        {/* Volume + Setup Date */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="edit-tank-volume"
              className={`text-[12px] font-medium ${
                volumeInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
              }`}
            >
              Volume (L) <span className="text-light-error">*</span>
            </label>
            <input
              id="edit-tank-volume"
              type="number"
              min={1}
              inputMode="numeric"
              aria-invalid={volumeInvalid}
              value={volume}
              onChange={(e) => {
                setVolume(e.target.value);
                if (error) setError('');
              }}
              className={`w-full min-w-0 rounded-[12px] border px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                volumeInvalid
                  ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                  : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
              }`}
            />
            {volumeInvalid && (
              <p className="text-[11px] font-medium text-light-error">
                Informe um volume válido.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="edit-tank-date"
              className={`text-[12px] font-medium ${
                dateInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
              }`}
            >
              Data de montagem <span className="text-light-error">*</span>
            </label>
            <input
              id="edit-tank-date"
              type="date"
              aria-invalid={dateInvalid}
              value={setupDate}
              onChange={(e) => {
                setSetupDate(e.target.value);
                if (error) setError('');
              }}
              className={`w-full min-w-0 rounded-[12px] border px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                dateInvalid
                  ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                  : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
              }`}
            />
            {dateInvalid && (
              <p className="text-[11px] font-medium text-light-error">
                Informe a data.
              </p>
            )}
          </div>
        </div>

        {/* Automatic status preview */}
        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-light-surface-container-low px-3 py-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            Status atual (automático)
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
              computedStatus.tone === 'warning'
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container'
            }`}
          >
            {computedStatus.label}
          </span>
        </div>

        {/* Editable Key Specs (excluding Montagem, which syncs with Setup Date) */}
        {specs.some((s) => s.label.toLowerCase() !== 'montagem') && (
          <div className="grid grid-cols-2 gap-2.5">
            {specs.map((spec, idx) =>
              spec.label.toLowerCase() === 'montagem' ? null : (
                <div key={`${spec.label}-${idx}`} className="flex flex-col gap-1 min-w-0">
                  <label className="text-[12px] font-medium text-light-on-surface-variant truncate">
                    {spec.label}
                  </label>
                  <input
                    type="text"
                    value={spec.value}
                    onChange={(e) => handleSpecValueChange(idx, e.target.value)}
                    className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              )
            )}
          </div>
        )}

        {/* Alert toggle */}
        <label className="flex items-center justify-between gap-3 rounded-[12px] bg-light-surface-container-low px-3 py-2.5 cursor-pointer">
          <span className="text-[12px] font-medium text-light-on-surface">
            Alertar quando parâmetros ficarem fora da faixa
          </span>
          <input
            type="checkbox"
            checked={alertOutOfRange}
            onChange={(e) => setAlertOutOfRange(e.target.checked)}
            className="w-4 h-4 rounded accent-light-primary"
          />
        </label>

        {/* Confirm delete banner (matching InhabitantModal) */}
        {confirmDelete && (
          <div className="rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-light-tertiary leading-[16px]">
              Excluir este aquário e todos os seus registros?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1 rounded-[10px] bg-light-surface-container-lowest text-light-on-surface text-[12px] font-medium cursor-pointer"
              >
                Não
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1 rounded-[10px] bg-light-tertiary text-light-on-tertiary text-[12px] font-medium cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        )}

        {/* Action row (matching InhabitantModal) */}
        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="py-2.5 px-3.5 rounded-[14px] border border-light-tertiary text-light-tertiary text-[13px] font-medium hover:bg-light-error-container/30 transition-colors cursor-pointer"
          >
            Remover
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-surface-container text-light-on-surface text-[14px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isProcessingPhoto}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-50 cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </form>
    </BottomSheetModal>

    <PhotoEditorModal
      open={photoEditorOpen}
      imageSrc={photoEditorSource || photoPreview}
      onClose={() => setPhotoEditorOpen(false)}
      onApply={(croppedDataUrl) => {
        setPhotoPreview(croppedDataUrl);
        setPhotoError('');
      }}
    />
    </>
  );
}
