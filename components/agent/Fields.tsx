export function TextField({ label, value, onChange, area = false }: { label: string; value: string; onChange: (value: string) => void; area?: boolean }) {
  return (
    <label>
      {label}
      {area ? (
        <textarea rows={4} maxLength={10000} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input maxLength={200} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

export function NumberField({ label, value, onChange, min = -999, max = 9999, step = 1 }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)));
        }}
      />
    </label>
  );
}
