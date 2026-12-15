'use client';
import { useCallback, useState } from 'react';
import { rollDice, type RollOutcome } from './dice';
import { useStoredState } from './useStoredState';

export interface RollEntry {
  id: string;
  label: string;
  expression: string;
  total: number;
  outcome: RollOutcome;
}

const LIMIT = 20;
const EMPTY: RollEntry[] = [];

/** Rolagens guardadas só neste navegador, separadas por `key` (campanha ou avulso). */
export function useRolls(key: string) {
  const [entries, setEntries] = useStoredState<RollEntry[]>(`ordem:rolls:${key}`, EMPTY);
  const [last, setLast] = useState<RollEntry | null>(null);

  /** Devolve a mensagem de erro quando a expressão é inválida. */
  const roll = useCallback(
    (expression: string, label = 'Rolagem livre'): string | null => {
      let outcome: RollOutcome;
      try {
        outcome = rollDice(expression);
      } catch (cause) {
        return cause instanceof Error ? cause.message : 'Rolagem inválida.';
      }
      const entry: RollEntry = { id: `${Date.now()}-${Math.random()}`, label, expression: outcome.expression, total: outcome.total, outcome };
      setLast(entry);
      setEntries((previous) => [entry, ...previous].slice(0, LIMIT));
      return null;
    },
    [setEntries],
  );

  const clear = useCallback(() => {
    setEntries(() => []);
    setLast(null);
  }, [setEntries]);

  return { entries, last, roll, clear };
}
