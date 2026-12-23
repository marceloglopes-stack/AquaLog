import React, { useEffect, useState } from 'react';
import { useAquaLog } from '../../context/AquaLogContext';
import { Aquarium, InhabitantKind, InhabitantRecord } from '../../types/aqualog';
import { BottomSheetModal } from '../BottomSheetModal';

interface InhabitantModalProps {
  open: boolean;
  aquarium: Aquarium;
  editingItem?: InhabitantRecord | null;
  onClose: () => void;
}

export function InhabitantModal({
  open,
  aquarium,
  editingItem = null,
  onClose,
}: InhabitantModalProps) {
  const { addInhabitant, updateInhabitant, deleteInhabitant } = useAquaLog();
  const isMarine = aquarium.waterType === 'saltwater';
  const isEditing = Boolean(editingItem);

  const kindOptions: { id: InhabitantKind; label: string }[] = isMarine
    ? [
        { id: 'coral', label: 'Coral' },
        { id: 'fish', label: 'Peixe' },
        { id: 'cleanup', label: 'Limpeza' },
      ]
    : [
        { id: 'fish', label: 'Peixe' },
        { id: 'inverts', label: 'Invertebrado' },
        { id: 'flora', label: 'Planta' },
      ];

  const [kind, setKind] = useState<InhabitantKind>(kindOptions[0].id);
  const [name, setName] = useState('');
  const [qtyOrTag, setQtyOrTag] = useState('');
  const [scientific, setScientific] = useState('');
  const [zone, setZone] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setSubmitted(false);
    if (editingItem) {
      setKind(editingItem.kind);
      setName(editingItem.name);
      setQtyOrTag(editingItem.qtyOrTag);
      setScientific(editingItem.scientificOrPosition);
      setZone(editingItem.badgeText);
      setNotes(editingItem.specsText);
    } else {
      setKind(isMarine ? 'coral' : 'fish');
      setName('');
      setQtyOrTag(isMarine ? 'LPS' : '6x');
      setScientific('');
      setZone('');
      setNotes('');
    }
  }, [open, editingItem, isMarine]);

  const nameInvalid = !name.trim() && submitted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const trimmedName = name.trim();
    if (!trimmedName) {
      document.getElementById('inhabitant-name-input')?.focus();
      return;
    }

    const numericMatch = qtyOrTag.match(/\d+/);
    const countNumeric =
      kind === 'fish' || kind === 'inverts' || kind === 'cleanup'
        ? numericMatch
          ? parseInt(numericMatch[0], 10)
          : 1
        : undefined;

    const badgeTone: InhabitantRecord['badgeTone'] =
      kind === 'coral'
        ? 'success'
        : kind === 'flora'
        ? qtyOrTag.toLowerCase().includes('alta')
          ? 'warning'
          : 'success'
        : 'neutral';

    const iconTone: InhabitantRecord['iconTone'] =
      kind === 'inverts' || kind === 'cleanup'
        ? 'tertiary'
        : kind === 'flora' || (kind === 'coral' && qtyOrTag.toLowerCase().includes('mole'))
        ? 'success'
        : 'secondary';

    if (isEditing && editingItem) {
      updateInhabitant({
        ...editingItem,
        kind,
        name: trimmedName,
        qtyOrTag: qtyOrTag.trim() || (isMarine ? 'LPS' : '1x'),
        scientificOrPosition: scientific.trim() || 'Não informado',
        badgeText: zone.trim() || (isMarine ? 'Saudável' : 'Estável'),
        specsText: notes.trim() || 'Parâmetros ideais',
        countNumeric,
      });
    } else {
      addInhabitant({
        tankId: aquarium.id,
        kind,
        name: trimmedName,
        qtyOrTag: qtyOrTag.trim() || (isMarine ? 'LPS' : '1x'),
        scientificOrPosition: scientific.trim() || (isMarine ? 'Meia altura' : 'Espécie'),
        badgeText: zone.trim() || (isMarine ? 'Saudável' : 'Estável'),
        badgeTone,
        specsText: notes.trim() || (isMarine ? 'Fluxo moderado' : 'pH equilibrado'),
        statusOrDate: 'Hoje',
        statusTone: 'success',
        iconTone,
        countNumeric,
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (editingItem) deleteInhabitant(editingItem.id);
    onClose();
  };

  return (
    <BottomSheetModal
      open={open}
      title={isEditing ? 'Editar habitante' : 'Novo habitante'}
      subtitle={`${aquarium.name} • ${aquarium.volumeLiters} L`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Categoria do habitante">
          {kindOptions.map((opt) => {
            const active = kind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setKind(opt.id)}
                className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2 flex flex-col gap-1 min-w-0">
            <label
              htmlFor="inhabitant-name-input"
              className={`text-[12px] font-medium ${
                nameInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
              }`}
            >
              Nome popular <span className="text-light-error">*</span>
            </label>
            <input
              id="inhabitant-name-input"
              type="text"
              required
              aria-invalid={nameInvalid}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isMarine ? 'Ex: Duncanopsammia' : 'Ex: Rodóstomo'}
              className={`w-full min-w-0 rounded-[12px] border px-3 py-2 text-[13px] text-light-on-surface focus:ring-1 ${
                nameInvalid
                  ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                  : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
              }`}
            />
            {nameInvalid && (
              <p className="text-[11px] font-medium text-light-error">
                Informe o nome popular.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <label className="text-[12px] font-medium text-light-on-surface-variant truncate">
              {isMarine ? 'Qtd. / Tipo' : 'Qtd. / Demanda'}
            </label>
            <input
              type="text"
              value={qtyOrTag}
              onChange={(e) => setQtyOrTag(e.target.value)}
              className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            {isMarine ? 'Espécie ou posição' : 'Nome científico'}
          </label>
          <input
            type="text"
            value={scientific}
            onChange={(e) => setScientific(e.target.value)}
            placeholder={
              isMarine ? 'Ex: Meia altura • Fluxo moderado' : 'Ex: Hemigrammus rhodostomus'
            }
            className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium text-light-on-surface-variant">
              {isMarine ? 'Status / Zona' : 'Zona / Comportamento'}
            </label>
            <input
              type="text"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder={isMarine ? 'Ex: Saudável' : 'Ex: Meio • Cardume'}
              className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium text-light-on-surface-variant">
              {isMarine ? 'PAR / Cuidados' : 'Parâmetros / Luz'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isMarine ? 'Ex: PAR 140 • 2 cabeças' : 'Ex: pH 6,2–7,0 • 25°C'}
              className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
        </div>

        {confirmDelete && isEditing && (
          <div className="rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-light-tertiary">
              Remover este item?
            </span>
            <div className="flex items-center gap-1.5">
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

        <div className="flex items-center gap-2 pt-2">
          {isEditing && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="py-2.5 px-3.5 rounded-[14px] border border-light-tertiary text-light-tertiary text-[13px] font-medium hover:bg-light-error-container/30 transition-colors cursor-pointer"
            >
              Remover
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-surface-container text-light-on-surface text-[14px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            {isEditing ? 'Salvar' : 'Adicionar'}
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
}
