import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bell, Camera, Crop, Leaf, SlidersHorizontal, Trash2, Waves } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { TANK_IMAGES } from '../data/seedData';
import { Aquarium, ParameterConfig, WaterType } from '../types/aqualog';
import { formatSetupDateShort, parseRangeBounds, TODAY_KEY } from '../utils/format';
import { processTankImageFile } from '../utils/image';
import { PhotoEditorModal } from '../components/modals/PhotoEditorModal';

interface NewAquariumScreenProps {
  onBack: () => void;
  onCreated: (tankId: string) => void;
}

export function NewAquariumScreen({ onBack, onCreated }: NewAquariumScreenProps) {
  const { state, addAquarium } = useAquaLog();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [photoEditorSource, setPhotoEditorSource] = useState<string | undefined>(undefined);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [name, setName] = useState('');
  const [waterType, setWaterType] = useState<WaterType>('freshwater');

  const styleOptions = useMemo(
    () => state.tankStyles.filter((s) => s.waterType === waterType),
    [state.tankStyles, waterType]
  );

  const [subtype, setSubtype] = useState<string>(
    () =>
      state.tankStyles.find((s) => s.waterType === 'freshwater')?.value || 'plantado'
  );
  const [volume, setVolume] = useState('120');
  const [setupDate, setSetupDate] = useState(TODAY_KEY);
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [alertOutOfRange, setAlertOutOfRange] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const activeTemplates = useMemo(
    () =>
      state.parameterTemplates.filter(
        (p) => p.waterType === waterType || p.waterType === 'both'
      ),
    [state.parameterTemplates, waterType]
  );

  const [targetOverrides, setTargetOverrides] = useState<Record<string, string>>({});

  const getTargetValue = (templateId: string, fallback: string) =>
    targetOverrides[templateId] !== undefined ? targetOverrides[templateId] : fallback;

  const primaryTemplates = activeTemplates.filter((p) => p.isPrimary);
  const secondaryTemplates = activeTemplates.filter((p) => !p.isPrimary);

  const handleWaterTypeChange = (next: WaterType) => {
    setWaterType(next);
    const firstStyle = state.tankStyles.find((s) => s.waterType === next);
    setSubtype(firstStyle?.value || (next === 'saltwater' ? 'nano-reef' : 'plantado'));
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

  const handleRemovePhoto = () => {
    setPhotoPreview(undefined);
    setPhotoEditorSource(undefined);
    setPhotoError('');
  };

  const handleResetParams = () => {
    setTargetOverrides((prev) => {
      const next = { ...prev };
      activeTemplates.forEach((tpl) => {
        delete next[tpl.id];
      });
      return next;
    });
  };

  const trimmedName = name.trim();
  const parsedVol = parseInt(volume, 10);
  const nameInvalid = !trimmedName && (submitted || Boolean(error));
  const volumeInvalid = (!volume.trim() || Number.isNaN(parsedVol) || parsedVol < 1) && submitted;
  const dateInvalid = !setupDate.trim() && submitted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!trimmedName) {
      setError('Informe o nome do aquário.');
      const el = document.getElementById('tank-name');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }
    if (!volume.trim() || Number.isNaN(parsedVol) || parsedVol < 1) {
      setError('Informe um volume válido.');
      const el = document.getElementById('tank-volume');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }
    if (!setupDate.trim()) {
      setError('Informe a data de montagem.');
      const el = document.getElementById('tank-date');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
      return;
    }
    setError('');
    const volNum = Math.max(1, parsedVol);
    const id = `tank_${Date.now()}`;
    const isSalt = waterType === 'saltwater';

    const params: ParameterConfig[] = activeTemplates.map((tpl) => {
      const target = getTargetValue(tpl.id, tpl.target).trim() || tpl.target;
      return {
        name: tpl.name,
        label: tpl.label,
        unit: tpl.unit,
        target,
        ...parseRangeBounds(target),
        isPrimary: tpl.isPrimary,
      };
    });

    const fallbackPhoto = isSalt
      ? TANK_IMAGES.reef
      : subtype === 'blackwater'
      ? TANK_IMAGES.blackwater
      : TANK_IMAGES.planted;

    const salTpl = activeTemplates.find((p) => p.name.toLowerCase() === 'salinidade');
    const co2Tpl = activeTemplates.find((p) => p.name.toLowerCase() === 'co2');
    const salValue = salTpl
      ? getTargetValue(salTpl.id, salTpl.target).split('–')[0].trim()
      : '1.025';
    const co2Value = co2Tpl
      ? getTargetValue(co2Tpl.id, co2Tpl.target).split('–')[0].trim()
      : '25';

    const primaryMetricNames = (
      primaryTemplates.length > 0 ? primaryTemplates : activeTemplates
    )
      .slice(0, 3)
      .map((p) => p.name);

    const newTank: Aquarium = {
      id,
      name: trimmedName,
      shortName: `${trimmedName.slice(0, 14)} ${volNum}L`,
      waterType,
      subtype,
      volumeLiters: volNum,
      setupDate,
      setupDateShort: formatSetupDateShort(setupDate),
      imageUrl: photoPreview || fallbackPhoto,
      subtitle: `${isSalt ? 'Água salgada' : 'Água doce'} • ${volNum} L`,
      nextRoutineHint: 'Próxima rotina: Configurar manutenção',
      statusLabel: 'Estável',
      statusTone: 'success',
      keySpecs: isSalt
        ? [
            { label: 'Montagem', value: formatSetupDateShort(setupDate) },
            { label: 'Salinidade', value: `${salValue} sg` },
            { label: 'LED Reef', value: '10h / dia' },
          ]
        : [
            { label: 'Montagem', value: formatSetupDateShort(setupDate) },
            { label: 'Fotoperíodo', value: '8h / dia' },
            { label: 'CO2', value: `${co2Value} ppm` },
          ],
      primaryMetricNames:
        primaryMetricNames.length > 0
          ? primaryMetricNames
          : isSalt
          ? ['KH', 'Salinidade', 'Cálcio']
          : ['pH', 'NO3', 'Temp.'],
      parametersDesc: isSalt ? 'Parâmetros de água salgada' : 'Parâmetros de água doce plantado',
      alertOutOfRange,
      bioloadLabel: isSalt ? 'Saúde' : 'Biocarga',
      bioloadValue: isSalt ? '100%' : '0%',
      bioloadStatus: 'Novo aquário',
      parameters: params,
    };

    addAquarium(newTank);
    onCreated(id);
  };

  return (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
        {/* Contextual Header */}
        <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-surface-container-high pt-[env(safe-area-inset-top)]">
          <div className="px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar para galeria"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface">
                Novo aquário
              </h1>
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                Cadastre os dados e metas iniciais
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full px-4 pt-5 pb-[calc(104px+env(safe-area-inset-bottom))]">
          <form id="new-aquarium-form" onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
          {/* Cover Photo Picker */}
          <section className="flex flex-col gap-2">
            <span className="text-[14px] font-medium text-light-on-surface">Foto de capa</span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full aspect-video rounded-[20px] border border-dashed border-light-outline-variant bg-light-surface-container-lowest flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors hover:border-light-primary hover:bg-light-surface-container-low overflow-hidden relative"
            >
              {photoPreview ? (
                <img
                  key={photoPreview}
                  src={photoPreview}
                  alt="Prévia da foto do aquário"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                  <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </div>
                  <span className="text-[14px] font-medium text-light-on-surface">
                    Adicionar foto do aquário
                  </span>
                  <span className="text-[13px] text-light-on-surface-variant">
                    Opcional • Você pode alterar depois
                  </span>
                </div>
              )}
              {isProcessingPhoto && (
                <div className="absolute inset-0 bg-light-on-surface/50 flex items-center justify-center text-[13px] font-medium text-white">
                  Processando imagem...
                </div>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {photoPreview && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={isProcessingPhoto}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Trocar foto</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessingPhoto}
                  onClick={() => setPhotoEditorOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface text-[12px] font-medium hover:bg-light-surface-container-low transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Ajustar</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessingPhoto}
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[12px] text-light-tertiary text-[12px] font-medium hover:bg-light-error-container/30 transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remover</span>
                </button>
              </div>
            )}
            {photoError && (
              <p className="text-[12px] font-medium text-light-error">{photoError}</p>
            )}
          </section>

          {/* Identity */}
          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
              Identificação
            </h2>

            <div className="flex flex-col gap-1.5 min-w-0">
              <label
                htmlFor="tank-name"
                className={`text-[14px] font-medium ${
                  nameInvalid ? 'text-light-error' : 'text-light-on-surface'
                }`}
              >
                Nome do aquário <span className="text-light-error">*</span>
              </label>
              <input
                id="tank-name"
                type="text"
                required
                aria-invalid={nameInvalid}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ex: Plantado Sala 120L"
                className={`w-full rounded-[14px] border px-4 py-3 text-[15px] text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-1 ${
                  nameInvalid
                    ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                    : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                }`}
              />
              {nameInvalid && (
                <p className="text-[12px] font-medium text-light-error">
                  Informe o nome do aquário.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[14px] font-medium text-light-on-surface">Tipo de água</span>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Tipo de água">
                <button
                  type="button"
                  role="radio"
                  aria-checked={waterType === 'freshwater'}
                  onClick={() => handleWaterTypeChange('freshwater')}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] text-[14px] font-medium transition-colors cursor-pointer ${
                    waterType === 'freshwater'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Leaf className="w-[18px] h-[18px]" />
                  <span>Água doce</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={waterType === 'saltwater'}
                  onClick={() => handleWaterTypeChange('saltwater')}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] text-[14px] font-medium transition-colors cursor-pointer ${
                    waterType === 'saltwater'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Waves className="w-[18px] h-[18px]" />
                  <span>Água salgada</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="tank-subtype" className="text-[14px] font-medium text-light-on-surface">
                Estilo do aquário
              </label>
              <select
                id="tank-subtype"
                value={subtype}
                onChange={(e) => setSubtype(e.target.value)}
                className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-4 py-3 text-[15px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {styleOptions.map((opt) => (
                  <option key={opt.id} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5 min-w-0">
                <label
                  htmlFor="tank-volume"
                  className={`text-[14px] font-medium ${
                    volumeInvalid ? 'text-light-error' : 'text-light-on-surface'
                  }`}
                >
                  Volume (L) <span className="text-light-error">*</span>
                </label>
                <input
                  id="tank-volume"
                  type="number"
                  min={1}
                  aria-invalid={volumeInvalid}
                  value={volume}
                  onChange={(e) => {
                    setVolume(e.target.value);
                    if (error) setError('');
                  }}
                  className={`w-full min-w-0 rounded-[14px] border px-4 py-3 font-mono text-[15px] font-semibold text-light-on-surface tabular-nums focus:ring-1 ${
                    volumeInvalid
                      ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                      : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                  }`}
                />
                {volumeInvalid && (
                  <p className="text-[12px] font-medium text-light-error">
                    Informe um volume válido.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <label
                  htmlFor="tank-date"
                  className={`text-[14px] font-medium ${
                    dateInvalid ? 'text-light-error' : 'text-light-on-surface'
                  }`}
                >
                  Montagem <span className="text-light-error">*</span>
                </label>
                <input
                  id="tank-date"
                  type="date"
                  aria-invalid={dateInvalid}
                  value={setupDate}
                  onChange={(e) => {
                    setSetupDate(e.target.value);
                    if (error) setError('');
                  }}
                  className={`w-full min-w-0 rounded-[14px] border px-3 py-3 text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                    dateInvalid
                      ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                      : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                  }`}
                />
                {dateInvalid && (
                  <p className="text-[12px] font-medium text-light-error">
                    Informe a data.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Target Parameters */}
          <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 md:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                  Parâmetros-alvo
                </h2>
                <p className="text-[13px] text-light-on-surface-variant">
                  {waterType === 'freshwater'
                    ? 'Sugestão para água doce plantada'
                    : 'Sugestão para aquário marinho / reef'}
                </p>
              </div>
              <button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Ocultar' : 'Personalizar'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {primaryTemplates.map((tpl) => (
                <TargetInput
                  key={tpl.id}
                  label={tpl.unit ? `${tpl.label} (${tpl.unit})` : tpl.label}
                  value={getTargetValue(tpl.id, tpl.target)}
                  onChange={(v) =>
                    setTargetOverrides((prev) => ({ ...prev, [tpl.id]: v }))
                  }
                />
              ))}
            </div>

            {showAdvanced && (
              <div className="pt-3 border-t border-light-surface-container flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-light-on-surface-variant">
                    Avançados e alertas
                  </span>
                  <button
                    type="button"
                    onClick={handleResetParams}
                    className="text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                  >
                    Restaurar
                  </button>
                </div>

                {secondaryTemplates.length > 0 && (
                  <div className="grid grid-cols-2 gap-2">
                    {secondaryTemplates.map((tpl) => (
                      <TargetInput
                        key={tpl.id}
                        label={tpl.unit ? `${tpl.label} (${tpl.unit})` : tpl.label}
                        value={getTargetValue(tpl.id, tpl.target)}
                        onChange={(v) =>
                          setTargetOverrides((prev) => ({ ...prev, [tpl.id]: v }))
                        }
                      />
                    ))}
                  </div>
                )}

                <label className="flex items-center justify-between gap-3 rounded-[12px] bg-light-surface-container-low px-3.5 py-2.5 cursor-pointer">
                  <span className="flex items-center gap-2 text-[13px] text-light-on-surface">
                    <Bell className="w-[18px] h-[18px] text-light-primary shrink-0" />
                    Alertar fora da faixa ideal
                  </span>
                  <input
                    type="checkbox"
                    checked={alertOutOfRange}
                    onChange={(e) => setAlertOutOfRange(e.target.checked)}
                    className="w-4 h-4 rounded accent-light-primary"
                  />
                </label>
              </div>
            )}
          </section>
        </form>
      </main>

        {/* Fixed Bottom Submit Bar */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-light-surface-container-lowest border-t border-light-outline-variant pb-[env(safe-area-inset-bottom)]">
          <div className="px-4 py-3">
            <button
              type="submit"
              form="new-aquarium-form"
              disabled={isProcessingPhoto}
              className="w-full inline-flex items-center justify-center px-5 py-3 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-50 cursor-pointer"
            >
              Adicionar aquário
            </button>
          </div>
        </div>
      </div>

      <PhotoEditorModal
        open={photoEditorOpen}
        imageSrc={photoEditorSource || photoPreview}
        onClose={() => setPhotoEditorOpen(false)}
        onApply={(croppedDataUrl) => {
          setPhotoPreview(croppedDataUrl);
          setPhotoError('');
        }}
      />
    </div>
  );
}

function TargetInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-[12px] bg-light-surface-container-low p-2.5">
      <label className="text-[12px] font-medium text-light-on-surface-variant truncate">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[8px] bg-light-surface-container-lowest border border-light-outline-variant px-2 py-1.5 font-mono text-[13px] font-semibold text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
      />
    </div>
  );
}
