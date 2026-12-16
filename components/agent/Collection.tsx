'use client';
import type { ReactNode } from 'react';

export type HomebrewKind = 'attacks' | 'abilities' | 'rituals' | 'inventory';
export interface Homebrew { id: string; kind: HomebrewKind; data: { id: string; name: string } }

interface CollectionProps<T extends { id: string; name: string }> {
  kind: HomebrewKind;
  items: T[];
  empty: string;
  addLabel: string;
  create: () => Omit<T, 'id' | 'name'>;
  onChange: (items: T[]) => void;
  homebrew: Homebrew[];
  onSaveHomebrew?: (kind: HomebrewKind, item: T) => void;
  summary: (item: T) => ReactNode;
  actions?: (item: T) => ReactNode;
  children: (item: T, patch: (values: Partial<T>) => void) => ReactNode;
}

/** Lista de cartões recolhíveis usada por ataques, habilidades, rituais e inventário. */
export default function Collection<T extends { id: string; name: string }>({ kind, items, empty, addLabel, create, onChange, homebrew, onSaveHomebrew, summary, actions, children }: CollectionProps<T>) {
  const saved = homebrew.filter((entry) => entry.kind === kind);
  const add = (values: object) => onChange([...items, { ...values, id: crypto.randomUUID() } as T]);

  return (
    <div>
      {!items.length && <p className="muted">{empty}</p>}
      {items.map((item) => (
        <article key={item.id} className="entry">
          <div className="entry-head">
            <div>
              <strong>{item.name || 'Sem nome'}</strong>
              <span className="muted">{summary(item)}</span>
            </div>
            <div className="entry-actions">{actions?.(item)}</div>
          </div>
          <details>
            <summary>Editar</summary>
            {children(item, (values) => onChange(items.map((other) => (other.id === item.id ? { ...other, ...values } : other))))}
            <div className="actions">
              {onSaveHomebrew && (
                <button type="button" onClick={() => onSaveHomebrew(kind, item)}>
                  Salvar no meu homebrew
                </button>
              )}
              <button type="button" onClick={() => confirm(`Remover "${item.name}"?`) && onChange(items.filter((other) => other.id !== item.id))}>
                Remover
              </button>
            </div>
          </details>
        </article>
      ))}
      <div className="actions">
        <button type="button" className="primary" onClick={() => add({ ...create(), name: '' })}>
          {addLabel}
        </button>
        {saved.length > 0 && (
          <select
            aria-label="Adicionar do meu homebrew"
            value=""
            onChange={(event) => {
              const entry = saved.find((item) => item.id === event.target.value);
              if (entry) add(entry.data);
            }}
          >
            <option value="">Adicionar do meu homebrew…</option>
            {saved.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.data.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
