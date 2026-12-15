import { RotateCcw } from 'lucide-react';
import type { RollEntry } from '@/lib/useRolls';

interface RollHistoryProps {
  entries: RollEntry[];
  onRoll: (expression: string, label?: string) => void;
  onClear: () => void;
}

export default function RollHistory({ entries, onRoll, onClear }: RollHistoryProps) {
  return (
    <section className="panel" aria-label="Histórico de rolagens">
      <div className="section-heading">
        <h2>Histórico</h2>
        {entries.length > 0 && (
          <button type="button" onClick={onClear}>
            Limpar
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="muted">Nenhuma rolagem ainda. O histórico fica só neste navegador.</p>
      ) : (
        <ul className="roll-history">
          {entries.map((entry) => (
            <li key={entry.id}>
              <strong>{entry.total}</strong>
              <span>
                {entry.label}
                <small>{entry.expression}</small>
              </span>
              <button type="button" aria-label={`Rolar ${entry.expression} de novo`} title="Rolar de novo" onClick={() => onRoll(entry.expression, entry.label)}>
                <RotateCcw size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
