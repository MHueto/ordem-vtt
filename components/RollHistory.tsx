import { RotateCcw } from 'lucide-react';
import type { RollEntry } from '@/lib/useRolls';
import { panel } from './ui';

interface RollHistoryProps {
  entries: RollEntry[];
  shared: boolean;
  onRoll: (expression: string, label?: string) => void;
  onClear: () => void;
}

export default function RollHistory({ entries, shared, onRoll, onClear }: RollHistoryProps) {
  const title = shared ? 'Rolagens da mesa' : 'Histórico';
  return (
    <section aria-label={title} className={panel}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-extrabold">{title}</h2>
        {!shared && entries.length > 0 && (
          <button type="button" onClick={onClear} className="min-h-11 rounded-md px-2 text-sm text-mist transition-all duration-200 ease-in-out hover:text-bone active:scale-95">
            Limpar
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-mist">Nenhuma rolagem ainda.</p>
      ) : (
        <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-4 py-2">
              <span className="w-12 text-right font-display text-3xl font-black tabular-nums">{entry.total}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{entry.label}</span>
                <span className="block truncate font-mono text-xs text-mist">{entry.expression}</span>
              </span>
              <button
                type="button"
                aria-label={`Rolar ${entry.expression} de novo`}
                title="Rolar de novo"
                onClick={() => onRoll(entry.expression, entry.label)}
                className="grid size-11 shrink-0 place-items-center rounded-md text-mist transition-all duration-200 ease-in-out hover:bg-raised hover:text-bone active:scale-95"
              >
                <RotateCcw size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
