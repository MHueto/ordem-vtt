import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

const control =
  'grid size-11 shrink-0 place-items-center rounded-md text-mist transition-all duration-200 ease-in-out hover:bg-raised hover:text-bone active:scale-95 disabled:pointer-events-none disabled:opacity-30';

export default function Stepper({ label, value, min, max, step = 1, format = String, onChange }: StepperProps) {
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-1 rounded-lg border border-line bg-ink p-0.5">
      <button type="button" className={control} aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Minus size={16} aria-hidden />
      </button>
      <output className="min-w-8 text-center font-mono text-base">{format(value)}</output>
      <button type="button" className={control} aria-label={`Aumentar ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Plus size={16} aria-hidden />
      </button>
    </div>
  );
}
