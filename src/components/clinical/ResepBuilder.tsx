'use client';

import { Plus, Trash2 } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import type { ResepItemInput } from '@/lib/validators/pemeriksaan';

interface ResepBuilderProps {
  items: ResepItemInput[];
  onChange: (next: ResepItemInput[]) => void;
  disabled?: boolean;
}

export function ResepBuilder({ items, onChange, disabled = false }: ResepBuilderProps) {
  const handleAddRow = () => {
    onChange([...items, { nm_obt: '', dss: '', ket: '' }]);
  };

  const handleRemoveRow = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  const handleFieldChange = (
    index: number,
    field: keyof ResepItemInput,
    value: string
  ) => {
    const updated = items.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    onChange(updated);
  };

  const fieldClass =
    'w-full h-11 px-3 text-[15px] text-ink bg-surface rounded-xl border border-hairline focus:border-clinical/40 focus:ring-2 focus:ring-clinical/15 placeholder:text-ink-muted focus:outline-none transition-colors duration-150';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">
          Resep Obat (<span className="tabular-nums">{items.length}</span>)
        </h3>
        <GlassButton
          variant="secondary"
          size="sm"
          onClick={handleAddRow}
          disabled={disabled}
        >
          <Plus className="w-3.5 h-3.5" />
          Obat
        </GlassButton>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline bg-recessed/60 p-4 text-center text-xs text-ink-muted">
          Belum ada item resep.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-3 rounded-2xl border border-hairline bg-recessed/70"
            >
              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor={`obat-${index}`}
                  className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Nama Obat *
                </label>
                <input
                  id={`obat-${index}`}
                  type="text"
                  required
                  maxLength={100}
                  disabled={disabled}
                  value={item.nm_obt}
                  onChange={(e) => handleFieldChange(index, 'nm_obt', e.target.value)}
                  placeholder="Sertraline 50 mg"
                  className={fieldClass}
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label
                  htmlFor={`dosis-${index}`}
                  className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Dosis
                </label>
                <input
                  id={`dosis-${index}`}
                  type="text"
                  maxLength={50}
                  disabled={disabled}
                  value={item.dss ?? ''}
                  onChange={(e) => handleFieldChange(index, 'dss', e.target.value)}
                  placeholder="1 x 1 tablet"
                  className={fieldClass}
                />
              </div>

              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor={`ket-${index}`}
                  className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                >
                  Keterangan
                </label>
                <input
                  id={`ket-${index}`}
                  type="text"
                  maxLength={100}
                  disabled={disabled}
                  value={item.ket ?? ''}
                  onChange={(e) => handleFieldChange(index, 'ket', e.target.value)}
                  placeholder="Sesudah makan"
                  className={fieldClass}
                />
              </div>

              <div className="md:col-span-1 flex items-end justify-end">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemoveRow(index)}
                  aria-label={`Hapus obat ${index + 1}`}
                  className="whitespace-nowrap shrink-0 inline-flex items-center justify-center h-11 w-full md:w-10 rounded-xl border border-red-200/80 dark:border-red-800/60 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950 transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
